// -----------------------------------------------------------------------------
// NexaCopierCTraderBot.cs — Official cTrader Automate Cloud Bridge (Master & Slave)
// Connects ANY cTrader Broker or Prop Firm (FTMO, IC Markets, Pepperstone, FundedNext)
// directly to https://nexacopier.com for cross-platform copying:
//   • cTrader Master -> MT4, MT5, cTrader, DXtrade, TradeLocker, Tradovate, NinjaTrader, Fortex
//   • MT4 / MT5 / TradingView / DXtrade Master -> cTrader Slave
//
// Setup in cTrader Desktop (30 seconds):
//   1. Open cTrader -> Automate tab -> Click "+ New" cBot -> Paste this file & click Build.
//   2. Paste your AccountToken from NexaCopier Cockpit -> Grant Full Access -> Start cBot!
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using cAlgo.API;

namespace cAlgo.Robots
{
    [Robot(TimeZone = TimeZones.UTC, AccessRights = AccessRights.FullAccess)]
    public class NexaCopierCTraderBot : Robot
    {
        [Parameter("NexaCopier API URL", DefaultValue = "https://nexacopier.com")]
        public string ApiBaseUrl { get; set; }

        [Parameter("Account Token (from Cockpit)", DefaultValue = "")]
        public string AccountToken { get; set; }

        [Parameter("Sync Interval (ms)", DefaultValue = 500, MinValue = 250, MaxValue = 5000)]
        public int SyncIntervalMs { get; set; }

        private HttpClient _http;
        private bool _syncBusy;
        private readonly HashSet<string> _processedCmds = new HashSet<string>();

        protected override void OnStart()
        {
            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(8) };
            Positions.Opened += _ => TriggerHeartbeat();
            Positions.Closed += _ => TriggerHeartbeat();
            Positions.Modified += _ => TriggerHeartbeat();
            Timer.Start(TimeSpan.FromMilliseconds(Math.Max(250, SyncIntervalMs)));
            Print("NexaCopier cTrader Bridge started for token: {0}", AccountToken);
            TriggerHeartbeat();
        }

        protected override void OnTimer()
        {
            TriggerHeartbeat();
        }

        private void TriggerHeartbeat()
        {
            if (_syncBusy || string.IsNullOrWhiteSpace(AccountToken)) return;
            _syncBusy = true;
            try
            {
                var sb = new StringBuilder();
                sb.Append("{");
                sb.AppendFormat(CultureInfo.InvariantCulture,
                    "\"eaToken\":\"{0}\",\"platform\":\"cTrader\",\"loginId\":\"{1}\",\"server\":\"{2}\",\"currency\":\"{3}\",\"balance\":{4:F2},\"equity\":{5:F2},\"freeMargin\":{6:F2},\"openTrades\":{7},\"positions\":[",
                    EscapeJson(AccountToken.Trim()),
                    Account.Number,
                    EscapeJson(Account.BrokerName),
                    EscapeJson(Account.Asset.Name),
                    Account.Balance,
                    Account.Equity,
                    Account.FreeMargin,
                    Positions.Count);

                for (int i = 0; i < Positions.Count; i++)
                {
                    var p = Positions[i];
                    if (i > 0) sb.Append(",");
                    string side = p.TradeType == TradeType.Sell ? "SELL" : "BUY";
                    double sl = p.StopLoss ?? 0.0;
                    double tp = p.TakeProfit ?? 0.0;
                    sb.AppendFormat(CultureInfo.InvariantCulture,
                        "{{\"ticket\":\"{0}\",\"symbol\":\"{1}\",\"side\":\"{2}\",\"lots\":{3:F2},\"openPrice\":{4:F5},\"currentPrice\":{5:F5},\"sl\":{6:F5},\"tp\":{7:F5},\"profit\":{8:F2}}}",
                        p.Id,
                        EscapeJson(p.SymbolName),
                        side,
                        p.Quantity,
                        p.EntryPrice,
                        p.CurrentPrice,
                        sl,
                        tp,
                        p.NetProfit);
                }
                sb.Append("]}");

                var content = new StringContent(sb.ToString(), Encoding.UTF8, "application/json");
                var url = ApiBaseUrl.TrimEnd('/') + "/api/ea/heartbeat";
                var resp = _http.PostAsync(url, content).GetAwaiter().GetResult();
                var body = resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();

                if (resp.IsSuccessStatusCode && body.Contains("\"commands\":["))
                {
                    ExecuteIncomingCommands(body);
                }
            }
            catch (Exception ex)
            {
                Print("NexaCopier heartbeat warning: {0}", ex.Message);
            }
            finally
            {
                _syncBusy = false;
            }
        }

        private void ExecuteIncomingCommands(string json)
        {
            var matches = Regex.Matches(json, "\\{[^{}]*\"id\":\"(?<id>[^\"]+)\"[^{}]*\\}");
            foreach (Match m in matches)
            {
                string block = m.Value;
                string cmdId = ExtractStr(block, "id");
                if (string.IsNullOrEmpty(cmdId) || _processedCmds.Contains(cmdId)) continue;

                string cmdType = ExtractStr(block, "type");
                string reqSym = ExtractStr(block, "symbol");
                string side = ExtractStr(block, "side");
                double lots = ExtractNum(block, "lots");
                string masterTicket = ExtractStr(block, "masterTicket");

                _processedCmds.Add(cmdId);
                bool ok = false;
                string msg = "";

                try
                {
                    string symName = ResolveSymbolName(reqSym);
                    var symbol = Symbols.GetSymbol(symName);
                    if (cmdType == "OPEN" && symbol != null)
                    {
                        var tradeType = side == "SELL" ? TradeType.Sell : TradeType.Buy;
                        double volUnits = symbol.QuantityToVolumeInUnits(Math.Max(0.01, lots));
                        volUnits = symbol.NormalizeVolumeInUnits(volUnits, RoundingMode.ToNearest);
                        string label = string.IsNullOrEmpty(masterTicket) ? "NexaCopier" : "Nexa#" + masterTicket;
                        var res = ExecuteMarketOrder(tradeType, symbol.Name, volUnits, label);
                        ok = res.IsSuccessful;
                        msg = ok ? "Filled #" + res.Position.Id : res.Error.ToString();
                    }
                    else if (cmdType == "CLOSE")
                    {
                        int closed = 0;
                        foreach (var p in Positions)
                        {
                            bool matchTicket = !string.IsNullOrEmpty(masterTicket) &&
                                               (p.Label == "Nexa#" + masterTicket || (p.Comment != null && p.Comment.Contains("#" + masterTicket)));
                            bool matchSym = string.IsNullOrEmpty(masterTicket) &&
                                            StripSuffix(p.SymbolName).Equals(StripSuffix(reqSym), StringComparison.OrdinalIgnoreCase);
                            if (matchTicket || matchSym)
                            {
                                var cr = ClosePosition(p);
                                if (cr.IsSuccessful) closed++;
                                if (matchTicket) break;
                            }
                        }
                        if (closed == 0 && !string.IsNullOrEmpty(masterTicket))
                        {
                            foreach (var p in Positions)
                            {
                                if (StripSuffix(p.SymbolName).Equals(StripSuffix(reqSym), StringComparison.OrdinalIgnoreCase))
                                {
                                    if (ClosePosition(p).IsSuccessful) closed++;
                                    break;
                                }
                            }
                        }
                        ok = true;
                        msg = "Closed " + closed;
                    }
                }
                catch (Exception ex)
                {
                    ok = false;
                    msg = ex.Message;
                }

                AckCommand(cmdId, ok, msg);
            }
        }

        private void AckCommand(string cmdId, bool ok, string message)
        {
            try
            {
                string payload = string.Format(CultureInfo.InvariantCulture,
                    "{{\"eaToken\":\"{0}\",\"commandId\":\"{1}\",\"ok\":{2},\"message\":\"{3}\"}}",
                    EscapeJson(AccountToken.Trim()),
                    EscapeJson(cmdId),
                    ok ? "true" : "false",
                    EscapeJson(message));
                var content = new StringContent(payload, Encoding.UTF8, "application/json");
                _http.PostAsync(ApiBaseUrl.TrimEnd('/') + "/api/ea/ack", content).GetAwaiter().GetResult();
            }
            catch { }
        }

        private string ResolveSymbolName(string req)
        {
            if (Symbols.Exists(req)) return req;
            string baseSym = StripSuffix(req);
            foreach (string s in new[] { baseSym, baseSym + ".raw", baseSym + ".pro", baseSym + "m", baseSym + "+" })
            {
                if (Symbols.Exists(s)) return s;
            }
            foreach (string name in Symbols)
            {
                if (StripSuffix(name).Equals(baseSym, StringComparison.OrdinalIgnoreCase)) return name;
            }
            return req;
        }

        private static string StripSuffix(string s)
        {
            if (string.IsNullOrEmpty(s)) return "";
            int dot = s.IndexOf('.');
            if (dot >= 6) return s.Substring(0, dot);
            if (s.Length == 7 && char.IsLower(s[6])) return s.Substring(0, 6);
            return s.TrimEnd('+', '#', '_', '-');
        }

        private static string ExtractStr(string json, string key)
        {
            var m = Regex.Match(json, "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"");
            return m.Success ? m.Groups[1].Value : "";
        }

        private static double ExtractNum(string json, string key)
        {
            var m = Regex.Match(json, "\"" + key + "\"\\s*:\\s*([-0-9.]+)");
            return m.Success && double.TryParse(m.Groups[1].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out double v) ? v : 0.0;
        }

        private static string EscapeJson(string s)
        {
            return (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"");
        }

        protected override void OnStop()
        {
            _http?.Dispose();
        }
    }
}

// -----------------------------------------------------------------------------
// NexaCopierNinjaBridge.cs — Official NinjaTrader 8 Bridge Strategy (Master & Slave)
// Connects NinjaTrader 8 (Rithmic, CQG, Continuum, Apex, Topstep, FundedFutures)
// directly to https://nexacopier.com to copy between MT4, MT5, cTrader, DXtrade & NT8!
//
// Setup in NinjaTrader 8:
//   1. Control Center -> New -> NinjaScript Editor -> Strategies -> + New Strategy
//   2. Paste this code -> Press F5 (Compile) -> Enable on any chart with your AccountToken.
// -----------------------------------------------------------------------------
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using System.Timers;
using NinjaTrader.Cbi;
using NinjaTrader.NinjaScript;
using NinjaTrader.NinjaScript.Strategies;

namespace NinjaTrader.NinjaScript.Strategies
{
    public class NexaCopierNinjaBridge : Strategy
    {
        private HttpClient _http;
        private Timer _timer;
        private bool _busy;
        private readonly HashSet<string> _seen = new HashSet<string>();

        [NinjaScriptProperty]
        [Display(Name = "ApiBaseUrl", Order = 1, GroupName = "NexaCopier")]
        public string ApiBaseUrl { get; set; }

        [NinjaScriptProperty]
        [Display(Name = "AccountToken", Order = 2, GroupName = "NexaCopier")]
        public string AccountToken { get; set; }

        protected override void OnStateChange()
        {
            if (State == State.SetDefaults)
            {
                Description = "NexaCopier.com Real-Time Cloud Trade Copier Bridge for NinjaTrader 8";
                Name = "NexaCopierNinjaBridge";
                ApiBaseUrl = "https://nexacopier.com";
                AccountToken = "";
                IsInstantiatedOnEachOptimizationIteration = false;
            }
            else if (State == State.DataLoaded)
            {
                _http = new HttpClient { Timeout = TimeSpan.FromSeconds(8) };
                _timer = new Timer(500);
                _timer.Elapsed += OnPollTick;
                _timer.AutoReset = true;
                _timer.Start();
            }
            else if (State == State.Terminated)
            {
                if (_timer != null) { _timer.Stop(); _timer.Dispose(); }
                if (_http != null) { _http.Dispose(); }
            }
        }

        private void OnPollTick(object sender, ElapsedEventArgs e)
        {
            if (_busy || Account == null || string.IsNullOrWhiteSpace(AccountToken)) return;
            _busy = true;
            try
            {
                double cash = Account.Get(AccountItem.CashValue, Currency.UsDollar);
                double realized = Account.Get(AccountItem.RealizedProfitLoss, Currency.UsDollar);
                double unrealized = Account.Get(AccountItem.UnrealizedProfitLoss, Currency.UsDollar);
                double equity = cash + unrealized;

                var openList = new List<string>();
                foreach (Position pos in Account.Positions)
                {
                    if (pos.MarketPosition == MarketPosition.Flat || pos.Quantity <= 0) continue;
                    string side = pos.MarketPosition == MarketPosition.Short ? "SELL" : "BUY";
                    double pnl = pos.GetUnrealizedProfitLoss(PerformanceUnit.Currency);
                    openList.Add(string.Format(CultureInfo.InvariantCulture,
                        "{{\"ticket\":\"{0}\",\"symbol\":\"{1}\",\"side\":\"{2}\",\"lots\":{3},\"openPrice\":{4:F5},\"currentPrice\":{4:F5},\"sl\":0,\"tp\":0,\"profit\":{5:F2}}}",
                        pos.Instrument.FullName.Replace(" ", "_"),
                        pos.Instrument.MasterInstrument.Name,
                        side,
                        pos.Quantity,
                        pos.AveragePrice,
                        pnl));
                }

                string json = string.Format(CultureInfo.InvariantCulture,
                    "{{\"eaToken\":\"{0}\",\"platform\":\"NinjaTrader\",\"loginId\":\"{1}\",\"server\":\"NinjaTrader-8\",\"currency\":\"USD\",\"balance\":{2:F2},\"equity\":{3:F2},\"freeMargin\":{3:F2},\"openTrades\":{4},\"positions\":[{5}]}}",
                    AccountToken.Trim(),
                    Account.Name,
                    cash,
                    equity,
                    openList.Count,
                    string.Join(",", openList));

                var resp = _http.PostAsync(
                    ApiBaseUrl.TrimEnd('/') + "/api/ea/heartbeat",
                    new StringContent(json, Encoding.UTF8, "application/json")
                ).GetAwaiter().GetResult();

                string body = resp.Content.ReadAsStringAsync().GetAwaiter().GetResult();
                if (resp.IsSuccessStatusCode && body.Contains("\"commands\":["))
                {
                    ProcessCommands(body);
                }
            }
            catch { }
            finally { _busy = false; }
        }

        private void ProcessCommands(string body)
        {
            var matches = Regex.Matches(body, "\\{[^{}]*\"id\":\"(?<id>[^\"]+)\"[^{}]*\\}");
            foreach (Match m in matches)
            {
                string b = m.Value;
                string id = ReadStr(b, "id");
                if (string.IsNullOrEmpty(id) || _seen.Contains(id)) continue;
                _seen.Add(id);

                string type = ReadStr(b, "type");
                string side = ReadStr(b, "side");
                int qty = Math.Max(1, (int)Math.Round(ReadNum(b, "lots")));
                bool ok = false;

                try
                {
                    if (type == "OPEN")
                    {
                        var action = side == "SELL" ? OrderAction.SellShort : OrderAction.Buy;
                        var ord = Account.CreateOrder(Instrument, action, OrderType.Market, TimeInForce.Day, qty, 0, 0, "", "NexaCopier", null);
                        Account.Submit(new[] { ord });
                        ok = true;
                    }
                    else if (type == "CLOSE")
                    {
                        Account.Flatten(new[] { Instrument });
                        ok = true;
                    }
                }
                catch { ok = false; }

                string ack = string.Format("{{\"eaToken\":\"{0}\",\"commandId\":\"{1}\",\"ok\":{2}}}",
                    AccountToken.Trim(), id, ok ? "true" : "false");
                _http.PostAsync(ApiBaseUrl.TrimEnd('/') + "/api/ea/ack",
                    new StringContent(ack, Encoding.UTF8, "application/json")).GetAwaiter().GetResult();
            }
        }

        private static string ReadStr(string j, string k)
        {
            var m = Regex.Match(j, "\"" + k + "\"\\s*:\\s*\"([^\"]*)\"");
            return m.Success ? m.Groups[1].Value : "";
        }

        private static double ReadNum(string j, string k)
        {
            var m = Regex.Match(j, "\"" + k + "\"\\s*:\\s*([-0-9.]+)");
            return m.Success && double.TryParse(m.Groups[1].Value, NumberStyles.Any, CultureInfo.InvariantCulture, out double v) ? v : 1.0;
        }
    }
}

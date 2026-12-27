//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq5  |
//|          NexaCopier.com — Ultra-Low-CPU Event-Driven Bridge v3.0 |
//|   • Zero OnTick disk spin (uses OnTradeTransaction + dirty hash) |
//|   • Prunes unused MarketWatch tick streams & hides chart GDI     |
//|   • Sub-300ms File-IPC command execution for Slave accounts      |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "3.00"
#property strict

#include <Trade\Trade.mqh>

input string ApiBaseUrl       = "http://127.0.0.1:4000";
input string AccountToken     = "";
input int    SyncIntervalMs   = 300;
input ulong  MagicNumber      = 202600;
input int    MaxDeviationPts  = 30;

CTrade trade;

// Dirty-tracking state to avoid redundant disk writes when idle
string g_lastPosSig      = "";
double g_lastBalance     = -1.0;
bool   g_lastConnected   = false;
uint   g_lastWriteTicks  = 0;
bool   g_symbolsPruned   = false;

string JsonEscape(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
}

void OptimizeHeadlessTerminal()
{
   // Turn off chart candlestick GDI rendering & grid/volume calculations
   ChartSetInteger(0, CHART_SHOW, false);
   ChartSetInteger(0, CHART_SHOW_GRID, false);
   ChartSetInteger(0, CHART_SHOW_VOLUMES, CHART_VOLUME_HIDE);
   ChartSetInteger(0, CHART_SHOW_OHLC, false);
   ChartSetInteger(0, CHART_SHOW_BID_LINE, false);
   ChartSetInteger(0, CHART_SHOW_ASK_LINE, false);
   ChartSetInteger(0, CHART_AUTOSCROLL, false);
}

void PruneUnusedMarketWatchSymbols()
{
   if(!TerminalInfoInteger(TERMINAL_CONNECTED)) return;

   string hostSym = Symbol();
   int totalSelected = SymbolsTotal(true);

   // Keep active position symbols selected for live bid/ask pricing
   string activeSyms[];
   int posCount = PositionsTotal();
   ArrayResize(activeSyms, posCount);
   for(int p = 0; p < posCount; p++)
   {
      ulong t = PositionGetTicket(p);
      if(t > 0 && PositionSelectByTicket(t))
         activeSyms[p] = PositionGetString(POSITION_SYMBOL);
   }

   for(int i = totalSelected - 1; i >= 0; i--)
   {
      string sym = SymbolName(i, true);
      if(sym == "" || sym == hostSym) continue;

      bool inUse = false;
      for(int k = 0; k < posCount; k++)
      {
         if(activeSyms[k] == sym) { inUse = true; break; }
      }
      if(!inUse)
      {
         SymbolSelect(sym, false);
      }
   }
   g_symbolsPruned = true;
}

string BuildPositionsSignature()
{
   int total = PositionsTotal();
   string sig = IntegerToString(total) + ":";
   for(int i = 0; i < total; i++)
   {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0 || !PositionSelectByTicket(ticket)) continue;
      sig += StringFormat("%I64u,%.2f,%.5f,%.5f;",
         ticket,
         PositionGetDouble(POSITION_VOLUME),
         PositionGetDouble(POSITION_SL),
         PositionGetDouble(POSITION_TP)
      );
   }
   return sig;
}

string BuildPositionsJson()
{
   int total = PositionsTotal();
   string arr = "[";
   bool first = true;

   for(int i = 0; i < total; i++)
   {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0 || !PositionSelectByTicket(ticket)) continue;

      string sym     = PositionGetString(POSITION_SYMBOL);
      long   ptype   = PositionGetInteger(POSITION_TYPE);
      string side    = (ptype == POSITION_TYPE_SELL) ? "SELL" : "BUY";
      double lots    = PositionGetDouble(POSITION_VOLUME);
      double openPx  = PositionGetDouble(POSITION_PRICE_OPEN);
      double currPx  = PositionGetDouble(POSITION_PRICE_CURRENT);
      double sl      = PositionGetDouble(POSITION_SL);
      double tp      = PositionGetDouble(POSITION_TP);
      double profit  = PositionGetDouble(POSITION_PROFIT);

      if(!first) arr += ",";
      first = false;

      arr += StringFormat(
         "{\"ticket\":\"%I64u\",\"symbol\":\"%s\",\"side\":\"%s\",\"lots\":%.2f,\"openPrice\":%.5f,\"currentPrice\":%.5f,\"sl\":%.5f,\"tp\":%.5f,\"profit\":%.2f}",
         ticket, JsonEscape(sym), side, lots, openPx, currPx, sl, tp, profit
      );
   }

   arr += "]";
   return arr;
}

void WriteStateFile(bool force = false)
{
   bool   connected  = (bool)TerminalInfoInteger(TERMINAL_CONNECTED);
   long   login      = AccountInfoInteger(ACCOUNT_LOGIN);
   double balance    = AccountInfoDouble(ACCOUNT_BALANCE);
   int    openTrades = PositionsTotal();
   string posSig     = BuildPositionsSignature();
   uint   nowTicks   = GetTickCount();

   bool structChanged = (posSig != g_lastPosSig) ||
                        (MathAbs(balance - g_lastBalance) > 0.005) ||
                        (connected != g_lastConnected);

   // Throttle disk writes:
   // - Immediate (<1ms) whenever any trade opens/closes/modifies or balance/connection changes
   // - Every 5s when floating trades are open (live PnL refresh)
   // - Every 15s heartbeat when account is completely idle (0 open trades)
   uint minIntervalMs = (openTrades > 0) ? 5000 : 15000;
   if(!force && !structChanged && (nowTicks - g_lastWriteTicks) < minIntervalMs)
   {
      return;
   }

   double equity     = AccountInfoDouble(ACCOUNT_EQUITY);
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   string currency   = AccountInfoString(ACCOUNT_CURRENCY);
   string broker     = AccountInfoString(ACCOUNT_COMPANY);
   string server     = AccountInfoString(ACCOUNT_SERVER);

   string json = StringFormat(
      "{\"connected\":%s,\"platform\":\"MetaTrader 5\",\"loginId\":\"%I64d\",\"broker\":\"%s\",\"server\":\"%s\",\"currency\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"freeMargin\":%.2f,\"openTrades\":%d,\"updatedAt\":%I64d,\"positions\":%s}",
      connected ? "true" : "false",
      login,
      JsonEscape(broker),
      JsonEscape(server),
      JsonEscape(currency),
      balance,
      equity,
      freeMargin,
      openTrades,
      (long)TimeCurrent(),
      BuildPositionsJson()
   );

   int fh = FileOpen("nexa_state.json", FILE_WRITE | FILE_TXT | FILE_ANSI);
   if(fh != INVALID_HANDLE)
   {
      FileWriteString(fh, json);
      FileClose(fh);
      g_lastPosSig     = posSig;
      g_lastBalance    = balance;
      g_lastConnected  = connected;
      g_lastWriteTicks = nowTicks;
   }
}

void ProcessLocalCommands()
{
   if(!FileIsExist("nexa_commands.txt")) return;

   int fh = FileOpen("nexa_commands.txt", FILE_READ | FILE_TXT | FILE_ANSI);
   if(fh == INVALID_HANDLE) return;

   string lines[];
   int count = 0;
   while(!FileIsEnding(fh))
   {
      string line = FileReadString(fh);
      StringTrimLeft(line);
      StringTrimRight(line);
      if(StringLen(line) > 3)
      {
         ArrayResize(lines, count + 1);
         lines[count] = line;
         count++;
      }
   }
   FileClose(fh);
   FileDelete("nexa_commands.txt");

   bool executed = false;
   for(int i = 0; i < count; i++)
   {
      string parts[];
      int n = StringSplit(lines[i], '|', parts);
      if(n < 4) continue;
      // Format: CMD_ID|TYPE|SYMBOL|SIDE|LOTS|SL|TP
      string cmdType = parts[1];
      string symbol  = parts[2];
      string side    = parts[3];
      double lots    = (n >= 5) ? StringToDouble(parts[4]) : 0.01;
      double sl      = (n >= 6) ? StringToDouble(parts[5]) : 0.0;
      double tp      = (n >= 7) ? StringToDouble(parts[6]) : 0.0;

      SymbolSelect(symbol, true);
      if(cmdType == "OPEN")
      {
         if(side == "BUY") trade.Buy(lots, symbol, 0.0, sl, tp, "NexaCopier");
         else trade.Sell(lots, symbol, 0.0, sl, tp, "NexaCopier");
         executed = true;
      }
      else if(cmdType == "CLOSE")
      {
         for(int j = PositionsTotal() - 1; j >= 0; j--)
         {
            ulong t = PositionGetTicket(j);
            if(t > 0 && PositionSelectByTicket(t))
            {
               if(PositionGetString(POSITION_SYMBOL) == symbol)
               {
                  trade.PositionClose(t);
                  executed = true;
               }
            }
         }
      }
   }

   if(executed)
   {
      WriteStateFile(true);
   }
}

int OnInit()
{
   trade.SetExpertMagicNumber(MagicNumber);
   trade.SetDeviationInPoints(MaxDeviationPts);
   OptimizeHeadlessTerminal();
   PruneUnusedMarketWatchSymbols();
   EventSetMillisecondTimer(MathMax(250, SyncIntervalMs));
   Print("[NexaCopier] Bridge v3.0 initialized (Event-Driven Low-CPU Mode).");
   WriteStateFile(true);
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   if(!g_symbolsPruned && TerminalInfoInteger(TERMINAL_CONNECTED))
   {
      PruneUnusedMarketWatchSymbols();
   }
   ProcessLocalCommands();
   WriteStateFile(false);
}

// Instant (<1ms) zero-CPU event trigger whenever any trade opens, modifies, or closes!
void OnTradeTransaction(const MqlTradeTransaction& trans,
                        const MqlTradeRequest& request,
                        const MqlTradeResult& result)
{
   if(trans.type == TRADE_TRANSACTION_DEAL_ADD ||
      trans.type == TRADE_TRANSACTION_POSITION ||
      trans.type == TRADE_TRANSACTION_ORDER_DELETE)
   {
      if(trans.symbol != "") SymbolSelect(trans.symbol, true);
      WriteStateFile(true);
   }
}
//+------------------------------------------------------------------+

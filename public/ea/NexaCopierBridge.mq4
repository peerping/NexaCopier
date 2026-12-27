//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq4  |
//|          NexaCopier.com — Ultra-Low-CPU Event-Driven Bridge v3.0 |
//|   • Zero OnTick disk spin (dirty-hash state diffing)             |
//|   • Prunes unused MarketWatch tick streams & hides chart GDI     |
//|   • Sub-300ms File-IPC command execution for Slave accounts      |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "3.00"
#property strict

input string ApiBaseUrl       = "http://127.0.0.1:4000";
input string AccountToken     = "";
input int    SyncIntervalMs   = 300;
input int    MagicNumber      = 202600;
input int    MaxDeviationPts  = 30;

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
   ChartSetInteger(0, CHART_SHOW_GRID, false);
   ChartSetInteger(0, CHART_SHOW_VOLUMES, CHART_VOLUME_HIDE);
   ChartSetInteger(0, CHART_SHOW_OHLC, false);
   ChartSetInteger(0, CHART_SHOW_BID_LINE, false);
   ChartSetInteger(0, CHART_SHOW_ASK_LINE, false);
   ChartSetInteger(0, CHART_AUTOSCROLL, false);
   ChartSetInteger(0, CHART_MODE, CHART_LINE);
   ChartSetInteger(0, CHART_COLOR_CHART_LINE, clrNONE);
}

void PruneUnusedMarketWatchSymbols()
{
   if(!IsConnected()) return;

   string hostSym = Symbol();
   int totalSelected = SymbolsTotal(true);

   string activeSyms[];
   int ordTotal = OrdersTotal();
   int activeCount = 0;
   for(int p = 0; p < ordTotal; p++)
   {
      if(!OrderSelect(p, SELECT_BY_POS, MODE_TRADES)) continue;
      ArrayResize(activeSyms, activeCount + 1);
      activeSyms[activeCount] = OrderSymbol();
      activeCount++;
   }

   for(int i = totalSelected - 1; i >= 0; i--)
   {
      string sym = SymbolName(i, true);
      if(sym == "" || sym == hostSym) continue;

      bool inUse = false;
      for(int k = 0; k < activeCount; k++)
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

string BuildPositionsSignature(int &openCountOut)
{
   int total = OrdersTotal();
   openCountOut = 0;
   string sig = "";
   for(int i = 0; i < total; i++)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_TRADES)) continue;
      int otype = OrderType();
      if(otype != OP_BUY && otype != OP_SELL) continue;
      openCountOut++;
      sig += StringFormat("%d,%.2f,%.5f,%.5f;",
         OrderTicket(),
         OrderLots(),
         OrderStopLoss(),
         OrderTakeProfit()
      );
   }
   return IntegerToString(openCountOut) + ":" + sig;
}

string BuildPositionsJson()
{
   int total = OrdersTotal();
   string arr = "[";
   bool first = true;

   for(int i = 0; i < total; i++)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_TRADES)) continue;
      int otype = OrderType();
      if(otype != OP_BUY && otype != OP_SELL) continue;

      string sym     = OrderSymbol();
      SymbolSelect(sym, true);
      string side    = (otype == OP_SELL) ? "SELL" : "BUY";
      double lots    = OrderLots();
      double openPx  = OrderOpenPrice();
      double currPx  = (otype == OP_BUY) ? MarketInfo(sym, MODE_BID) : MarketInfo(sym, MODE_ASK);
      double sl      = OrderStopLoss();
      double tp      = OrderTakeProfit();
      double profit  = OrderProfit() + OrderSwap() + OrderCommission();

      if(!first) arr += ",";
      first = false;

      arr += StringFormat(
         "{\"ticket\":\"%d\",\"symbol\":\"%s\",\"side\":\"%s\",\"lots\":%.2f,\"openPrice\":%.5f,\"currentPrice\":%.5f,\"sl\":%.5f,\"tp\":%.5f,\"profit\":%.2f}",
         OrderTicket(), JsonEscape(sym), side, lots, openPx, currPx, sl, tp, profit
      );
   }

   arr += "]";
   return arr;
}

void WriteStateFile(bool force = false)
{
   bool   connected  = IsConnected();
   int    login      = AccountNumber();
   double balance    = AccountBalance();
   int    openTrades = 0;
   string posSig     = BuildPositionsSignature(openTrades);
   uint   nowTicks   = GetTickCount();

   bool structChanged = (posSig != g_lastPosSig) ||
                        (MathAbs(balance - g_lastBalance) > 0.005) ||
                        (connected != g_lastConnected);

   uint minIntervalMs = (openTrades > 0) ? 5000 : 15000;
   if(!force && !structChanged && (nowTicks - g_lastWriteTicks) < minIntervalMs)
   {
      return;
   }

   double equity     = AccountEquity();
   double freeMargin = AccountFreeMargin();
   string currency   = AccountCurrency();
   string broker     = AccountCompany();
   string server     = AccountServer();

   string json = StringFormat(
      "{\"connected\":%s,\"platform\":\"MetaTrader 4\",\"loginId\":\"%d\",\"broker\":\"%s\",\"server\":\"%s\",\"currency\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"freeMargin\":%.2f,\"openTrades\":%d,\"updatedAt\":%d,\"positions\":%s}",
      connected ? "true" : "false",
      login,
      JsonEscape(broker),
      JsonEscape(server),
      JsonEscape(currency),
      balance,
      equity,
      freeMargin,
      openTrades,
      (int)TimeCurrent(),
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
      if(StringLen(line) > 0)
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
      if(n < 5) continue;

      string cmdType = parts[1];
      string symbol  = parts[2];
      string side    = parts[3];
      double lots    = StrToDouble(parts[4]);
      double sl      = (n > 5) ? StrToDouble(parts[5]) : 0.0;
      double tp      = (n > 6) ? StrToDouble(parts[6]) : 0.0;

      SymbolSelect(symbol, true);
      if(cmdType == "OPEN")
      {
         RefreshRates();
         int orderType = (side == "SELL") ? OP_SELL : OP_BUY;
         double price  = (orderType == OP_SELL) ? MarketInfo(symbol, MODE_BID) : MarketInfo(symbol, MODE_ASK);
         if(price > 0)
         {
            int ticket = OrderSend(symbol, orderType, lots, price, MaxDeviationPts, sl, tp, "NexaCopier", MagicNumber, 0, clrNONE);
            if(ticket < 0)
               Print("NexaCopier MT4 OrderSend failed err=", GetLastError(), " sym=", symbol);
            else
               executed = true;
         }
      }
      else if(cmdType == "CLOSE")
      {
         for(int p = OrdersTotal() - 1; p >= 0; p--)
         {
            if(!OrderSelect(p, SELECT_BY_POS, MODE_TRADES)) continue;
            if(OrderSymbol() != symbol) continue;
            int otype = OrderType();
            if(otype != OP_BUY && otype != OP_SELL) continue;
            RefreshRates();
            double closePx = (otype == OP_BUY) ? MarketInfo(symbol, MODE_BID) : MarketInfo(symbol, MODE_ASK);
            if(!OrderClose(OrderTicket(), OrderLots(), closePx, MaxDeviationPts, clrNONE))
               Print("NexaCopier MT4 OrderClose failed err=", GetLastError());
            else
               executed = true;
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
   OptimizeHeadlessTerminal();
   PruneUnusedMarketWatchSymbols();
   EventSetMillisecondTimer(MathMax(250, SyncIntervalMs));
   WriteStateFile(true);
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   if(!g_symbolsPruned && IsConnected())
   {
      PruneUnusedMarketWatchSymbols();
   }
   ProcessLocalCommands();
   WriteStateFile(false);
}
//+------------------------------------------------------------------+

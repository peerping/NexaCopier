//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq4  |
//|                    NexaCopier.com — Zero-Latency Cloud Bridge    |
//|        Writes live equity & positions to MQL4/Files/nexa_state   |
//|        and executes Slave copy commands from nexa_commands.txt   |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "2.00"
#property strict

input string ApiBaseUrl       = "http://127.0.0.1:4000";
input string AccountToken     = "";
input int    SyncIntervalMs   = 1500;
input int    MagicNumber      = 202600;
input int    MaxDeviationPts  = 30;

string JsonEscape(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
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

int CountOpenTrades()
{
   int count = 0;
   for(int i = 0; i < OrdersTotal(); i++)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_TRADES)) continue;
      int otype = OrderType();
      if(otype == OP_BUY || otype == OP_SELL) count++;
   }
   return count;
}

void WriteStateFile()
{
   double balance    = AccountBalance();
   double equity     = AccountEquity();
   double freeMargin = AccountFreeMargin();
   string currency   = AccountCurrency();
   string broker     = AccountCompany();
   string server     = AccountServer();
   int    login      = AccountNumber();
   int    openTrades = CountOpenTrades();
   bool   connected  = IsConnected();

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
         }
      }
   }
}

int OnInit()
{
   EventSetMillisecondTimer(MathMax(500, SyncIntervalMs));
   WriteStateFile();
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
}

void OnTimer()
{
   WriteStateFile();
   ProcessLocalCommands();
}

void OnTick()
{
   WriteStateFile();
}
//+------------------------------------------------------------------+

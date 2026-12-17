//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq5  |
//|                    NexaCopier.com — Zero-Latency Cloud Bridge    |
//|        Writes live equity & positions to MQL5/Files/nexa_state   |
//|        and executes Slave copy commands from nexa_commands.txt   |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "2.00"
#property strict

#include <Trade\Trade.mqh>

input string ApiBaseUrl       = "http://127.0.0.1:4000";
input string AccountToken     = "";
input int    SyncIntervalMs   = 1000;
input ulong  MagicNumber      = 202600;
input int    MaxDeviationPts  = 30;

CTrade trade;

string JsonEscape(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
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

void WriteStateFile()
{
   double balance    = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity     = AccountInfoDouble(ACCOUNT_EQUITY);
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   string currency   = AccountInfoString(ACCOUNT_CURRENCY);
   string broker     = AccountInfoString(ACCOUNT_COMPANY);
   string server     = AccountInfoString(ACCOUNT_SERVER);
   long   login      = AccountInfoInteger(ACCOUNT_LOGIN);
   int    openTrades = PositionsTotal();
   bool   connected  = (bool)TerminalInfoInteger(TERMINAL_CONNECTED);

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
      }
      else if(cmdType == "CLOSE")
      {
         for(int j = PositionsTotal() - 1; j >= 0; j--)
         {
            ulong t = PositionGetTicket(j);
            if(t > 0 && PositionSelectByTicket(t))
            {
               if(PositionGetString(POSITION_SYMBOL) == symbol &&
                  PositionGetInteger(POSITION_MAGIC) == (long)MagicNumber)
               {
                  trade.PositionClose(t);
               }
            }
         }
      }
   }
}

int OnInit()
{
   trade.SetExpertMagicNumber(MagicNumber);
   trade.SetDeviationInPoints(MaxDeviationPts);
   EventSetMillisecondTimer(MathMax(500, SyncIntervalMs));
   Print("[NexaCopier] Bridge v2.0 initialized (File-IPC live).");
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

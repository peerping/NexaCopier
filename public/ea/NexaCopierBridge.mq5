//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq5  |
//|                          NexaCopier.com — Free Cloud EA Bridge   |
//|                       Supports MT5 -> MT5 and MT5 <-> MT4 Copy   |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "1.00"
#property strict

#include <Trade\Trade.mqh>

input string ApiBaseUrl       = "https://nexacopier.com";   // NexaCopier API URL
input string AccountToken     = "PASTE_YOUR_EA_TOKEN_HERE"; // Copy from NexaCopier Cockpit
input int    SyncIntervalMs   = 1000;                       // Sync interval in ms (1000 = 1 sec)
input ulong  MagicNumber      = 202600;                     // Magic number for copied trades
input int    MaxDeviationPts  = 30;                         // Max slippage in points

CTrade trade;
string g_lastStatus = "Initializing...";

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   if(StringLen(AccountToken) < 8 || AccountToken == "PASTE_YOUR_EA_TOKEN_HERE")
   {
      Comment("NexaCopier Bridge: Please paste your AccountToken from https://nexacopier.com/cockpit");
      Print("[NexaCopier] ERROR: AccountToken not set.");
      return(INIT_PARAMETERS_INCORRECT);
   }

   trade.SetExpertMagicNumber(MagicNumber);
   trade.SetDeviationInPoints(MaxDeviationPts);
   EventSetMillisecondTimer(MathMax(500, SyncIntervalMs));
   Print("[NexaCopier] MT5 Bridge started. Endpoint: ", ApiBaseUrl);
   SyncWithCloud();
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   Comment("");
}

//+------------------------------------------------------------------+
//| Timer event                                                      |
//+------------------------------------------------------------------+
void OnTimer()
{
   SyncWithCloud();
}

//+------------------------------------------------------------------+
//| Escape JSON string helper                                        |
//+------------------------------------------------------------------+
string JsonEscape(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
}

//+------------------------------------------------------------------+
//| Extract string field from simple flat JSON object                |
//+------------------------------------------------------------------+
string ExtractJsonString(string json, string key)
{
   string pattern = "\"" + key + "\":\"";
   int pos = StringFind(json, pattern);
   if(pos < 0) return "";
   int start = pos + StringLen(pattern);
   int end = StringFind(json, "\"", start);
   if(end < 0) return "";
   return StringSubstr(json, start, end - start);
}

double ExtractJsonDouble(string json, string key)
{
   string pattern = "\"" + key + "\":";
   int pos = StringFind(json, pattern);
   if(pos < 0) return 0.0;
   int start = pos + StringLen(pattern);
   string sub = StringSubstr(json, start, 24);
   return StringToDouble(sub);
}

//+------------------------------------------------------------------+
//| Build live positions JSON array                                  |
//+------------------------------------------------------------------+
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

//+------------------------------------------------------------------+
//| Execute queued Slave commands returned by NexaCopier Cloud       |
//+------------------------------------------------------------------+
void ProcessCommands(string response)
{
   int cmdStart = StringFind(response, "\"commands\":[");
   if(cmdStart < 0) return;

   int searchPos = cmdStart;
   while(true)
   {
      int objStart = StringFind(response, "{\"id\":", searchPos);
      if(objStart < 0) break;
      int objEnd = StringFind(response, "}", objStart);
      if(objEnd < 0) break;

      string obj = StringSubstr(response, objStart, objEnd - objStart + 1);
      searchPos = objEnd + 1;

      string cmdId  = ExtractJsonString(obj, "id");
      string type   = ExtractJsonString(obj, "type");
      string symbol = ExtractJsonString(obj, "symbol");
      string side   = ExtractJsonString(obj, "side");
      double lots   = ExtractJsonDouble(obj, "lots");
      double sl     = ExtractJsonDouble(obj, "sl");
      double tp     = ExtractJsonDouble(obj, "tp");

      if(cmdId == "" || symbol == "") continue;

      bool ok = false;
      string msg = "";
      SymbolSelect(symbol, true);

      if(type == "OPEN")
      {
         if(side == "BUY")
            ok = trade.Buy(lots, symbol, 0.0, sl, tp, "NexaCopier");
         else
            ok = trade.Sell(lots, symbol, 0.0, sl, tp, "NexaCopier");
         msg = ok ? "Filled" : ("MT5 Error " + IntegerToString((int)trade.ResultRetcode()));
      }
      else if(type == "CLOSE")
      {
         int total = PositionsTotal();
         for(int i = total - 1; i >= 0; i--)
         {
            ulong t = PositionGetTicket(i);
            if(t > 0 && PositionSelectByTicket(t))
            {
               if(PositionGetString(POSITION_SYMBOL) == symbol &&
                  PositionGetInteger(POSITION_MAGIC) == (long)MagicNumber)
               {
                  if(trade.PositionClose(t)) ok = true;
               }
            }
         }
         msg = ok ? "Closed" : "No matching open position";
      }

      // Send execution acknowledgment back to NexaCopier Cloud
      string ackBody = StringFormat(
         "{\"eaToken\":\"%s\",\"commandId\":\"%s\",\"ok\":%s,\"message\":\"%s\"}",
         JsonEscape(AccountToken), JsonEscape(cmdId), ok ? "true" : "false", JsonEscape(msg)
      );
      char postData[], resultData[];
      string resultHeaders;
      StringToCharArray(ackBody, postData, 0, WHOLE_ARRAY, CP_UTF8);
      if(ArraySize(postData) > 0) ArrayResize(postData, ArraySize(postData) - 1);
      WebRequest("POST", ApiBaseUrl + "/api/ea/ack", "Content-Type: application/json\r\n", 3000, postData, resultData, resultHeaders);
   }
}

//+------------------------------------------------------------------+
//| Main Heartbeat Sync with NexaCopier Cloud                        |
//+------------------------------------------------------------------+
void SyncWithCloud()
{
   double balance    = AccountInfoDouble(ACCOUNT_BALANCE);
   double equity     = AccountInfoDouble(ACCOUNT_EQUITY);
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   string currency   = AccountInfoString(ACCOUNT_CURRENCY);
   string broker     = AccountInfoString(ACCOUNT_COMPANY);
   string server     = AccountInfoString(ACCOUNT_SERVER);
   long   login      = AccountInfoInteger(ACCOUNT_LOGIN);
   int    openTrades = PositionsTotal();

   string body = StringFormat(
      "{\"eaToken\":\"%s\",\"platform\":\"MetaTrader 5\",\"loginId\":\"%I64d\",\"broker\":\"%s\",\"server\":\"%s\",\"currency\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"freeMargin\":%.2f,\"openTrades\":%d,\"positions\":%s}",
      JsonEscape(AccountToken),
      login,
      JsonEscape(broker),
      JsonEscape(server),
      JsonEscape(currency),
      balance,
      equity,
      freeMargin,
      openTrades,
      BuildPositionsJson()
   );

   char postData[], resultData[];
   string resultHeaders;
   StringToCharArray(body, postData, 0, WHOLE_ARRAY, CP_UTF8);
   if(ArraySize(postData) > 0) ArrayResize(postData, ArraySize(postData) - 1);

   ResetLastError();
   int httpCode = WebRequest(
      "POST",
      ApiBaseUrl + "/api/ea/heartbeat",
      "Content-Type: application/json\r\n",
      3000,
      postData,
      resultData,
      resultHeaders
   );

   if(httpCode == -1)
   {
      int err = GetLastError();
      g_lastStatus = "WebRequest blocked (Error " + IntegerToString(err) + ") — Add " + ApiBaseUrl + " in Tools -> Options -> Expert Advisors";
   }
   else if(httpCode >= 200 && httpCode < 300)
   {
      string resp = CharArrayToString(resultData, 0, WHOLE_ARRAY, CP_UTF8);
      string role = ExtractJsonString(resp, "role");
      g_lastStatus = "CONNECTED (" + (role == "" ? "Cloud" : role) + ")";
      ProcessCommands(resp);
   }
   else
   {
      g_lastStatus = "HTTP " + IntegerToString(httpCode) + " — Check AccountToken";
   }

   Comment(
      "NexaCopier.com Cloud EA Bridge (MT5)\n" +
      "Status: " + g_lastStatus + "\n" +
      "Account: " + IntegerToString((int)login) + " (" + server + ")\n" +
      "Balance: " + DoubleToString(balance, 2) + " " + currency + " | Equity: " + DoubleToString(equity, 2) + " " + currency + "\n" +
      "Open Trades: " + IntegerToString(openTrades)
   );
}
//+------------------------------------------------------------------+

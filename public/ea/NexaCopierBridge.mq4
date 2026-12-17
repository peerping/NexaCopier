//+------------------------------------------------------------------+
//|                                            NexaCopierBridge.mq4  |
//|                          NexaCopier.com — Free Cloud EA Bridge   |
//|                       Supports MT4 -> MT4 and MT4 <-> MT5 Copy   |
//+------------------------------------------------------------------+
#property copyright "NexaCopier.com"
#property link      "https://nexacopier.com"
#property version   "1.00"
#property strict

input string ApiBaseUrl       = "https://nexacopier.com";   // NexaCopier API URL
input string AccountToken     = "PASTE_YOUR_EA_TOKEN_HERE"; // Copy from NexaCopier Cockpit
input int    SyncIntervalSec  = 1;                          // Sync interval in seconds
input int    MagicNumber      = 202600;                     // Magic number for copied trades
input int    MaxSlippage      = 30;                         // Max slippage in points

string g_lastStatus = "Initializing...";

int OnInit()
{
   if(StringLen(AccountToken) < 8 || AccountToken == "PASTE_YOUR_EA_TOKEN_HERE")
   {
      Comment("NexaCopier Bridge: Please paste your AccountToken from https://nexacopier.com/cockpit");
      return(INIT_PARAMETERS_INCORRECT);
   }
   EventSetTimer(MathMax(1, SyncIntervalSec));
   SyncWithCloud();
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
   Comment("");
}

void OnTimer()
{
   SyncWithCloud();
}

string JsonEscape(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
}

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
   return StrToDouble(StringSubstr(json, start, 24));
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

      string side = (otype == OP_SELL) ? "SELL" : "BUY";
      if(!first) arr += ",";
      first = false;

      arr += StringFormat(
         "{\"ticket\":\"%d\",\"symbol\":\"%s\",\"side\":\"%s\",\"lots\":%.2f,\"openPrice\":%.5f,\"currentPrice\":%.5f,\"sl\":%.5f,\"tp\":%.5f,\"profit\":%.2f}",
         OrderTicket(), JsonEscape(OrderSymbol()), side, OrderLots(), OrderOpenPrice(),
         (otype == OP_BUY ? MarketInfo(OrderSymbol(), MODE_BID) : MarketInfo(OrderSymbol(), MODE_ASK)),
         OrderStopLoss(), OrderTakeProfit(), OrderProfit()
      );
   }

   arr += "]";
   return arr;
}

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

      if(type == "OPEN")
      {
         int cmd = (side == "BUY") ? OP_BUY : OP_SELL;
         double px = (side == "BUY") ? MarketInfo(symbol, MODE_ASK) : MarketInfo(symbol, MODE_BID);
         int ticket = OrderSend(symbol, cmd, lots, px, MaxSlippage, sl, tp, "NexaCopier", MagicNumber, 0, clrGreen);
         ok = (ticket > 0);
         msg = ok ? "Filled" : ("MT4 Error " + IntegerToString(GetLastError()));
      }
      else if(type == "CLOSE")
      {
         for(int i = OrdersTotal() - 1; i >= 0; i--)
         {
            if(OrderSelect(i, SELECT_BY_POS, MODE_TRADES))
            {
               if(OrderSymbol() == symbol && OrderMagicNumber() == MagicNumber)
               {
                  double closePx = (OrderType() == OP_BUY) ? MarketInfo(symbol, MODE_BID) : MarketInfo(symbol, MODE_ASK);
                  if(OrderClose(OrderTicket(), OrderLots(), closePx, MaxSlippage, clrRed)) ok = true;
               }
            }
         }
         msg = ok ? "Closed" : "No matching open order";
      }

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

void SyncWithCloud()
{
   double balance    = AccountBalance();
   double equity     = AccountEquity();
   double freeMargin = AccountFreeMargin();
   string currency   = AccountCurrency();
   string broker     = AccountCompany();
   string server     = AccountServer();
   int    login      = AccountNumber();
   int    openTrades = OrdersTotal();

   string body = StringFormat(
      "{\"eaToken\":\"%s\",\"platform\":\"MetaTrader 4\",\"loginId\":\"%d\",\"broker\":\"%s\",\"server\":\"%s\",\"currency\":\"%s\",\"balance\":%.2f,\"equity\":%.2f,\"freeMargin\":%.2f,\"openTrades\":%d,\"positions\":%s}",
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
      g_lastStatus = "WebRequest blocked — Add " + ApiBaseUrl + " in Tools -> Options -> Expert Advisors";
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
      "NexaCopier.com Cloud EA Bridge (MT4)\n" +
      "Status: " + g_lastStatus + "\n" +
      "Account: " + IntegerToString(login) + " (" + server + ")\n" +
      "Balance: " + DoubleToString(balance, 2) + " " + currency + " | Equity: " + DoubleToString(equity, 2) + " " + currency + "\n" +
      "Open Trades: " + IntegerToString(openTrades)
   );
}
//+------------------------------------------------------------------+

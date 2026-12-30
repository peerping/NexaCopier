package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"math"
	"net/http"
	"os"
	"os/signal"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/voorz/mtapi"
)

const (
	defaultListenAddr = "127.0.0.1:4010"
	defaultServersDat = "/opt/nexacopier-mt5/Config/servers.dat"
)

var directHostOverrides = map[string]string{
	"roboforex-pro":  "mt5-pro.roboforex.com:443",
	"roboforex-demo": "mt5-pro.roboforex.com:443",
	"mt5 demo pro":   "mt5-pro.roboforex.com:443",
	"roboforex-ecn":  "mt5-ecn.roboforex.com:443",
}

type PositionDTO struct {
	Ticket       string  `json:"ticket"`
	Symbol       string  `json:"symbol"`
	Side         string  `json:"side"`
	Lots         float64 `json:"lots"`
	OpenPrice    float64 `json:"openPrice"`
	CurrentPrice float64 `json:"currentPrice"`
	SL           float64 `json:"sl"`
	TP           float64 `json:"tp"`
	Profit       float64 `json:"profit"`
}

type AccountStateDTO struct {
	AccountID  string        `json:"accountId"`
	Connected  bool          `json:"connected"`
	Engine     string        `json:"engine"`
	Platform   string        `json:"platform"`
	LoginID    string        `json:"loginId"`
	Broker     string        `json:"broker"`
	Server     string        `json:"server"`
	Currency   string        `json:"currency"`
	Balance    float64       `json:"balance"`
	Credit     float64       `json:"credit"`
	Equity     float64       `json:"equity"`
	FreeMargin float64       `json:"freeMargin"`
	OpenTrades int           `json:"openTrades"`
	UpdatedAt  int64         `json:"updatedAt"`
	Positions  []PositionDTO `json:"positions"`
}

type ManagedSession struct {
	accountID    string
	loginID      string
	brokerName   string
	serverName   string
	client       *mtapi.Client
	cancel       context.CancelFunc
	refreshCh    chan struct{}
	subscribedMu sync.Mutex
	subscribed   map[string]bool

	ticketMu  sync.RWMutex
	ticketMap map[string]int64 // masterTicket -> slaveOrderTicket

	stateMu sync.RWMutex
	state   AccountStateDTO
}

func (s *ManagedSession) bindTicket(masterTicket string, slaveTicket int64) {
	if masterTicket == "" || slaveTicket == 0 {
		return
	}
	s.ticketMu.Lock()
	s.ticketMap[masterTicket] = slaveTicket
	s.ticketMu.Unlock()
}

func (s *ManagedSession) lookupTicket(masterTicket string) (int64, bool) {
	if masterTicket == "" {
		return 0, false
	}
	s.ticketMu.RLock()
	t, ok := s.ticketMap[masterTicket]
	s.ticketMu.RUnlock()
	return t, ok
}

func (s *ManagedSession) deleteTicket(masterTicket string) {
	if masterTicket == "" {
		return
	}
	s.ticketMu.Lock()
	delete(s.ticketMap, masterTicket)
	s.ticketMu.Unlock()
}

func (s *ManagedSession) triggerRefresh() {
	select {
	case s.refreshCh <- struct{}{}:
	default:
	}
}

func (s *ManagedSession) getState() AccountStateDTO {
	s.stateMu.RLock()
	defer s.stateMu.RUnlock()
	return s.state
}

func (s *ManagedSession) ensureSubscribed(ctx context.Context, sym string) {
	if sym == "" {
		return
	}
	s.subscribedMu.Lock()
	already := s.subscribed[sym]
	if !already {
		s.subscribed[sym] = true
	}
	s.subscribedMu.Unlock()

	if !already {
		_ = s.client.Subscribe(ctx, sym)
	}
}

func roundPrice5(v float64) float64 {
	return math.Round(v*100000) / 100000
}

func (s *ManagedSession) refreshSnapshot(parentCtx context.Context) error {
	ctx, cancel := context.WithTimeout(parentCtx, 8*time.Second)
	defer cancel()

	acct, err := s.client.Account(ctx)
	if err != nil {
		return err
	}
	positions, err := s.client.Positions(ctx)
	if err != nil {
		return err
	}

	posDTOs := make([]PositionDTO, 0, len(positions))
	totalFloating := 0.0
	for _, p := range positions {
		if p.Type != mtapi.TypeBuy && p.Type != mtapi.TypeSell {
			continue
		}
		s.ensureSubscribed(ctx, p.Symbol)
		side := "BUY"
		if p.Type == mtapi.TypeSell {
			side = "SELL"
		}
		currPx := p.Price
		if q, ok := s.client.Quote(p.Symbol); ok {
			if side == "BUY" && q.Bid > 0 {
				currPx = q.Bid
			} else if side == "SELL" && q.Ask > 0 {
				currPx = q.Ask
			}
		}
		netProfit := math.Round((p.Profit+p.Swap+p.Commission)*100) / 100
		totalFloating += netProfit
		posDTOs = append(posDTOs, PositionDTO{
			Ticket:       strconv.FormatInt(p.Ticket, 10),
			Symbol:       p.Symbol,
			Side:         side,
			Lots:         p.Volume,
			OpenPrice:    roundPrice5(p.Price),
			CurrentPrice: roundPrice5(currPx),
			SL:           roundPrice5(p.SL),
			TP:           roundPrice5(p.TP),
			Profit:       netProfit,
		})
	}

	equity := acct.Equity
	if len(posDTOs) > 0 && math.Abs(equity-(acct.Balance+acct.Credit)) < 0.005 && math.Abs(totalFloating) >= 0.01 {
		equity = acct.Balance + acct.Credit + totalFloating
	}

	freeMargin := acct.FreeMargin
	if freeMargin == 0 && (equity != 0 || acct.Balance != 0) {
		freeMargin = equity - acct.Margin
	}
	currency := acct.Currency
	if currency == "" {
		currency = "USD"
	}
	srv := acct.Server
	if srv == "" {
		srv = s.serverName
	}

	snap := AccountStateDTO{
		AccountID:  s.accountID,
		Connected:  true,
		Engine:     "direct-go-socket",
		Platform:   "MetaTrader 5",
		LoginID:    s.loginID,
		Broker:     s.brokerName,
		Server:     srv,
		Currency:   currency,
		Balance:    math.Round(acct.Balance*100) / 100,
		Credit:     math.Round(acct.Credit*100) / 100,
		Equity:     math.Round(equity*100) / 100,
		FreeMargin: math.Round(freeMargin*100) / 100,
		OpenTrades: len(posDTOs),
		UpdatedAt:  time.Now().Unix(),
		Positions:  posDTOs,
	}

	s.stateMu.Lock()
	s.state = snap
	s.stateMu.Unlock()
	return nil
}

func (s *ManagedSession) runLoop(ctx context.Context) {
	// Adaptive low-CPU interval: 5s when trades are open, 15s when idle, PLUS <1ms instant OnTrade push!
	timer := time.NewTimer(10 * time.Second)
	defer timer.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-s.refreshCh:
			// Brief 80ms coalesce so server deal + position update settle cleanly
			select {
			case <-time.After(80 * time.Millisecond):
			case <-ctx.Done():
				return
			}
			_ = s.refreshSnapshot(ctx)
		case <-timer.C:
			_ = s.refreshSnapshot(ctx)
		}

		openCount := s.getState().OpenTrades
		nextWait := 15 * time.Second
		if openCount > 0 {
			nextWait = 5 * time.Second
		}
		if !timer.Stop() {
			select {
			case <-timer.C:
			default:
			}
		}
		timer.Reset(nextWait)
	}
}

type EngineServer struct {
	mu          sync.RWMutex
	sessions    map[string]*ManagedSession
	dirCache    *mtapi.DirectoryCache
	serversPath string
}

func NewEngineServer() *EngineServer {
	sp := os.Getenv("NEXA_SERVERS_DAT")
	if sp == "" {
		sp = defaultServersDat
	}
	return &EngineServer{
		sessions:    make(map[string]*ManagedSession),
		dirCache:    mtapi.NewDirectoryCache(24 * time.Hour),
		serversPath: sp,
	}
}

func stripBrokerSuffix(sym string) string {
	s := strings.TrimSpace(sym)
	// Strip trailing non-alphanumeric markers like +, #
	for len(s) > 3 {
		last := s[len(s)-1]
		if last == '+' || last == '#' || last == '_' || last == '-' {
			s = s[:len(s)-1]
		} else {
			break
		}
	}
	// Strip dot suffixes on 6+ char base symbols (e.g., GBPUSD.raw, GBPUSD.a, XAUUSD.pro)
	if dot := strings.IndexByte(s, '.'); dot >= 6 {
		return s[:dot]
	}
	lower := strings.ToLower(s)
	for _, suf := range []string{".raw", ".pro", ".ecn", ".std", ".sml", ".i", ".m", ".c", ".a", ".r", ".s"} {
		if strings.HasSuffix(lower, suf) && len(s) > len(suf)+2 {
			return s[:len(s)-len(suf)]
		}
	}
	// Single-letter trailing suffix on standard 6-char FX/metal symbol (e.g., EURUSDm, GBPUSDc, XAUUSDr)
	if len(s) == 7 {
		last := s[6]
		if (last >= 'a' && last <= 'z') || last == 'M' || last == 'C' {
			return s[:6]
		}
	}
	return s
}

func symbolAliases(base string) []string {
	switch strings.ToUpper(base) {
	case "XAUUSD":
		return []string{"XAUUSD", "GOLD"}
	case "GOLD":
		return []string{"GOLD", "XAUUSD"}
	case "XAGUSD":
		return []string{"XAGUSD", "SILVER"}
	case "SILVER":
		return []string{"SILVER", "XAGUSD"}
	default:
		return []string{base}
	}
}

func resolveBrokerSymbol(ctx context.Context, c *mtapi.Client, requested string) string {
	req := strings.TrimSpace(requested)
	if req == "" {
		return req
	}
	if _, ok := c.Symbol(req); ok {
		return req
	}

	base := stripBrokerSuffix(req)
	for _, alias := range symbolAliases(base) {
		candidates := []string{
			alias,
			strings.ToUpper(alias),
			alias + "m",
			alias + "c",
			alias + "i",
			alias + "r",
			alias + ".raw",
			alias + ".pro",
			alias + ".ecn",
			alias + ".a",
			alias + ".s",
			alias + "+",
			alias + "#",
			alias + ".i",
		}
		for _, cand := range candidates {
			if _, ok := c.Symbol(cand); ok {
				return cand
			}
		}
	}

	// Case-insensitive scan across cached broker symbols
	if syms, err := c.Symbols(ctx); err == nil {
		aliases := symbolAliases(base)
		for name := range syms {
			if strings.EqualFold(name, req) {
				return name
			}
			stripped := stripBrokerSuffix(name)
			for _, alias := range aliases {
				if strings.EqualFold(stripped, alias) {
					return name
				}
			}
		}
	}
	return req
}

func (e *EngineServer) dialWithFallbacks(ctx context.Context, login uint64, password, brokerServer string) (*mtapi.Client, string, error) {
	srv := strings.TrimSpace(brokerServer)
	key := strings.ToLower(srv)
	brokerCompany := srv

	if info, err := e.dirCache.FindServer(ctx, srv, nil); err == nil && info != nil && info.Company != "" {
		brokerCompany = info.Company
	}

	baseCfg := mtapi.Config{
		Login:         login,
		Password:      password,
		Server:        srv,
		Timeout:       12 * time.Second,
		Execution:     mtapi.ExecutionAuto,
		AutoReconnect: true,
		Directory:     e.dirCache,
	}

	if hostOverride, ok := directHostOverrides[key]; ok {
		baseCfg.Host = hostOverride
		c, err := mtapi.Dial(ctx, baseCfg)
		return c, brokerCompany, err
	}

	// Attempt 1: Direct directory resolution (SearchMQ -> mt5.mtapi.io -> mirror)
	c, err := mtapi.Dial(ctx, baseCfg)
	if err == nil {
		return c, brokerCompany, nil
	}
	if errors.Is(err, mtapi.ErrAuth) {
		return nil, brokerCompany, err
	}

	// Attempt 2: Offline /opt/nexacopier-mt5/Config/servers.dat access points fallback
	if entries, loadErr := mtapi.LoadServersDat(e.serversPath); loadErr == nil {
		if found, ok := mtapi.FindServersDatServer(entries, srv); ok {
			if found.Company != "" {
				brokerCompany = found.Company
			}
			aps := found.AccessPoints()
			for i, ap := range aps {
				if i >= 4 {
					break
				}
				tryCfg := baseCfg
				tryCfg.Host = ap
				c2, err2 := mtapi.Dial(ctx, tryCfg)
				if err2 == nil {
					return c2, brokerCompany, nil
				}
				if errors.Is(err2, mtapi.ErrAuth) {
					return nil, brokerCompany, err2
				}
			}
		}
	}

	// Attempt 3: Direct host:port if user typed custom IP:port as server name
	if strings.Contains(srv, ".") {
		tryCfg := baseCfg
		tryCfg.Host = srv
		c3, err3 := mtapi.Dial(ctx, tryCfg)
		if err3 == nil {
			return c3, brokerCompany, nil
		}
		return nil, brokerCompany, err3
	}

	return nil, brokerCompany, err
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func (e *EngineServer) handleHealth(w http.ResponseWriter, _ *http.Request) {
	e.mu.RLock()
	count := len(e.sessions)
	e.mu.RUnlock()

	var ms runtime.MemStats
	runtime.ReadMemStats(&ms)

	writeJSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"engine":         "nexacopier-mt5-direct-go",
		"activeSessions": count,
		"goroutines":     runtime.NumGoroutine(),
		"memAllocMb":     math.Round((float64(ms.Alloc)/1024/1024)*100) / 100,
		"memSysMb":       math.Round((float64(ms.Sys)/1024/1024)*100) / 100,
	})
}

func (e *EngineServer) handleStates(w http.ResponseWriter, _ *http.Request) {
	e.mu.RLock()
	states := make(map[string]AccountStateDTO, len(e.sessions))
	for id, sess := range e.sessions {
		states[id] = sess.getState()
	}
	e.mu.RUnlock()

	writeJSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"states": states,
	})
}

type ConnectRequest struct {
	AccountID    string `json:"accountId"`
	LoginID      string `json:"loginId"`
	Password     string `json:"password"`
	BrokerServer string `json:"brokerServer"`
}

func (e *EngineServer) removeSession(accountID string) {
	e.mu.Lock()
	old, exists := e.sessions[accountID]
	if exists {
		delete(e.sessions, accountID)
	}
	e.mu.Unlock()

	if exists && old != nil {
		old.cancel()
		_ = old.client.Close()
	}
}

func (e *EngineServer) handleConnect(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]any{"ok": false, "error": "POST required"})
		return
	}
	var req ConnectRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Invalid JSON"})
		return
	}
	req.AccountID = strings.TrimSpace(req.AccountID)
	req.LoginID = strings.TrimSpace(req.LoginID)
	req.BrokerServer = strings.TrimSpace(req.BrokerServer)

	if req.AccountID == "" || req.LoginID == "" || req.Password == "" || req.BrokerServer == "" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Missing required fields"})
		return
	}

	loginNum, err := strconv.ParseUint(req.LoginID, 10, 64)
	if err != nil || loginNum == 0 {
		writeJSON(w, http.StatusBadRequest, map[string]any{
			"ok":        false,
			"authError": true,
			"error":     "MT5 Login ID must be a valid numeric account number.",
		})
		return
	}

	// Cleanly replace any existing session for this accountId
	e.removeSession(req.AccountID)

	start := time.Now()
	dialCtx, dialCancel := context.WithTimeout(r.Context(), 18*time.Second)
	defer dialCancel()

	client, brokerCompany, err := e.dialWithFallbacks(dialCtx, loginNum, req.Password, req.BrokerServer)
	if err != nil {
		isAuth := errors.Is(err, mtapi.ErrAuth)
		status := http.StatusBadGateway
		if isAuth {
			status = http.StatusUnauthorized
		}
		writeJSON(w, status, map[string]any{
			"ok":        false,
			"authError": isAuth,
			"error":     err.Error(),
		})
		return
	}

	sessCtx, sessCancel := context.WithCancel(context.Background())
	sess := &ManagedSession{
		accountID:  req.AccountID,
		loginID:    req.LoginID,
		brokerName: brokerCompany,
		serverName: req.BrokerServer,
		client:     client,
		cancel:     sessCancel,
		refreshCh:  make(chan struct{}, 1),
		subscribed: make(map[string]bool),
		ticketMap:  make(map[string]int64),
	}

	client.OnTrade(func(_ mtapi.TradeEvent) {
		sess.triggerRefresh()
	})
	client.OnReconnect(func() {
		sess.subscribedMu.Lock()
		sess.subscribed = make(map[string]bool)
		sess.subscribedMu.Unlock()
		sess.triggerRefresh()
	})

	if err := sess.refreshSnapshot(dialCtx); err != nil {
		sessCancel()
		_ = client.Close()
		writeJSON(w, http.StatusBadGateway, map[string]any{
			"ok":        false,
			"authError": false,
			"error":     fmt.Sprintf("Connected but failed initial account sync: %v", err),
		})
		return
	}

	e.mu.Lock()
	e.sessions[req.AccountID] = sess
	e.mu.Unlock()

	go sess.runLoop(sessCtx)

	writeJSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"latencyMs": time.Since(start).Milliseconds(),
		"state":     sess.getState(),
	})
}

type DisconnectRequest struct {
	AccountID string `json:"accountId"`
}

func (e *EngineServer) handleDisconnect(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]any{"ok": false, "error": "POST required"})
		return
	}
	var req DisconnectRequest
	_ = json.NewDecoder(r.Body).Decode(&req)
	if req.AccountID != "" {
		e.removeSession(strings.TrimSpace(req.AccountID))
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

type TradeCommandRequest struct {
	AccountID    string  `json:"accountId"`
	Type         string  `json:"type"` // "OPEN" or "CLOSE"
	Symbol       string  `json:"symbol"`
	Side         string  `json:"side"` // "BUY" or "SELL"
	Lots         float64 `json:"lots"`
	SL           float64 `json:"sl"`
	TP           float64 `json:"tp"`
	MasterTicket string  `json:"masterTicket"`
}

func isTradeSuccess(retcode int) bool {
	return retcode == mtapi.RetcodeDone || retcode == mtapi.RetcodeDonePartial || retcode == 10008
}

func describeRetcode(code int) string {
	switch code {
	case 10004:
		return "Requote"
	case 10006:
		return "Request rejected"
	case 10008:
		return "Order placed"
	case 10009:
		return "Done"
	case 10010:
		return "Done partial"
	case 10011:
		return "Request processing error"
	case 10012:
		return "Request timed out"
	case 10013:
		return "Invalid trade request"
	case 10014:
		return "Invalid lot volume"
	case 10015:
		return "Invalid price"
	case 10016:
		return "Invalid SL/TP stops"
	case 10017:
		return "Trading disabled for symbol"
	case 10018:
		return "Market closed"
	case 10019:
		return "Insufficient free margin"
	case 10020:
		return "Prices changed"
	case 10021:
		return "No quotes available"
	case 10026:
		return "AutoTrading disabled by server"
	case 10027:
		return "AutoTrading disabled by client"
	case 10030:
		return "Unsupported filling mode"
	case 10031:
		return "No broker connection"
	case 10033:
		return "Max orders limit reached"
	case 10044:
		return "Close-only mode enabled"
	default:
		return fmt.Sprintf("Retcode %d", code)
	}
}

func normalizeSymbolLots(c *mtapi.Client, symName string, requested float64) float64 {
	const rawLotUnit = 100_000_000.0
	minLots := 0.01
	maxLots := 1000.0
	stepLots := 0.01

	if sym, ok := c.Symbol(symName); ok {
		if sym.MinVolume > 0 {
			if v := float64(sym.MinVolume) / rawLotUnit; v > 0 && v <= 100 {
				minLots = v
			}
		}
		if sym.MaxVolume > 0 {
			if v := float64(sym.MaxVolume) / rawLotUnit; v >= minLots {
				maxLots = v
			}
		}
		if sym.VolumeStep > 0 {
			if v := float64(sym.VolumeStep) / rawLotUnit; v > 0 && v <= 100 {
				stepLots = v
			}
		}
	}

	lots := requested
	if lots < minLots {
		lots = minLots
	}
	if lots > maxLots {
		lots = maxLots
	}
	if stepLots > 0 {
		steps := math.Round(lots / stepLots)
		lots = steps * stepLots
		if lots < minLots {
			lots = minLots
		}
	}
	return math.Round(lots*1000) / 1000
}

func ensureLiveQuoteForSide(ctx context.Context, sess *ManagedSession, sym string, wantSell bool) {
	sess.ensureSubscribed(ctx, sym)
	hasDesiredSide := func() bool {
		q, ok := sess.client.Quote(sym)
		if !ok {
			return false
		}
		if wantSell {
			return q.Bid > 0
		}
		return q.Ask > 0
	}
	if hasDesiredSide() {
		return
	}

	_ = sess.client.Subscribe(ctx, sym)
	waitDeadline := time.Now().Add(1800 * time.Millisecond)
	ticker := time.NewTicker(40 * time.Millisecond)
	defer ticker.Stop()

	for time.Now().Before(waitDeadline) {
		if hasDesiredSide() {
			return
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}

	// Quiet market fallback: if neither side arrived within 1.8s, seed from latest M1 candle close
	if q, ok := sess.client.Quote(sym); !ok || (q.Bid <= 0 && q.Ask <= 0) {
		cctx, ccancel := context.WithTimeout(ctx, 1500*time.Millisecond)
		candles, err := sess.client.Candles(cctx, sym, mtapi.TFM1, 3)
		ccancel()
		if err == nil && len(candles) > 0 {
			lastClose := candles[len(candles)-1].Close
			if lastClose > 0 {
				sess.client.SeedQuote(sym, lastClose, lastClose)
			}
		}
	}
}

func (e *EngineServer) handleTrade(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]any{"ok": false, "error": "POST required"})
		return
	}
	var req TradeCommandRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Invalid JSON"})
		return
	}

	e.mu.RLock()
	sess, ok := e.sessions[strings.TrimSpace(req.AccountID)]
	e.mu.RUnlock()
	if !ok || sess == nil {
		writeJSON(w, http.StatusNotFound, map[string]any{"ok": false, "error": "Session not active"})
		return
	}

	start := time.Now()
	ctx, cancel := context.WithTimeout(r.Context(), 12*time.Second)
	defer cancel()

	resolvedSym := resolveBrokerSymbol(ctx, sess.client, req.Symbol)
	cmdType := strings.ToUpper(strings.TrimSpace(req.Type))
	masterTicket := strings.TrimSpace(req.MasterTicket)

	if cmdType == "OPEN" {
		isSell := strings.EqualFold(strings.TrimSpace(req.Side), "SELL")
		lots := normalizeSymbolLots(sess.client, resolvedSym, req.Lots)
		ensureLiveQuoteForSide(ctx, sess, resolvedSym, isSell)

		comment := "NexaCopier"
		if masterTicket != "" {
			comment = "Nexa#" + masterTicket
			if len(comment) > 31 {
				comment = comment[:31]
			}
		}

		opts := mtapi.TradeOptions{
			SL:        req.SL,
			TP:        req.TP,
			Comment:   comment,
			Deviation: 50,
		}

		execOpen := func(o mtapi.TradeOptions) (mtapi.TradeResult, error) {
			if isSell {
				return sess.client.Sell(ctx, resolvedSym, lots, o)
			}
			return sess.client.Buy(ctx, resolvedSym, lots, o)
		}

		res, err := execOpen(opts)

		// Auto-recover 10016 (Invalid stops due to Slave broker freeze/stop-level distance):
		// open immediately without SL/TP so the Slave never misses the entry, then apply SL/TP post-fill.
		if err == nil && res.Retcode == 10016 && (opts.SL > 0 || opts.TP > 0) {
			log.Printf("[NexaDirect-Go] Retcode 10016 (Invalid stops) on %s %s; retrying market entry without initial SL/TP\n", sess.accountID, resolvedSym)
			noStopOpts := opts
			noStopOpts.SL = 0
			noStopOpts.TP = 0
			res, err = execOpen(noStopOpts)
			if err == nil && isTradeSuccess(res.Retcode) && res.Order != 0 {
				var slPtr, tpPtr *float64
				if req.SL > 0 {
					slVal := req.SL
					slPtr = &slVal
				}
				if req.TP > 0 {
					tpVal := req.TP
					tpPtr = &tpVal
				}
				posType := mtapi.TypeBuy
				if isSell {
					posType = mtapi.TypeSell
				}
				_, _ = sess.client.ModifyPosition(ctx, res.Order, slPtr, tpPtr, &mtapi.PositionRef{
					Symbol: resolvedSym,
					Type:   posType,
					Volume: lots,
				})
			}
		}

		sess.triggerRefresh()

		if err != nil || !isTradeSuccess(res.Retcode) {
			errMsg := ""
			if err != nil {
				errMsg = err.Error()
			} else {
				errMsg = fmt.Sprintf("Broker rejected order: %s (MT5 retcode %d)", describeRetcode(res.Retcode), res.Retcode)
			}
			log.Printf("[NexaDirect-Go] OPEN FAILED account=%s login=%s server=%s sym=%s side=%s lots=%.2f retcode=%d err=%s\n",
				sess.accountID, sess.loginID, sess.serverName, resolvedSym, req.Side, lots, res.Retcode, errMsg)
			writeJSON(w, http.StatusBadGateway, map[string]any{
				"ok":      false,
				"symbol":  resolvedSym,
				"retcode": res.Retcode,
				"error":   errMsg,
			})
			return
		}

		if masterTicket != "" && res.Order != 0 {
			sess.bindTicket(masterTicket, res.Order)
		}

		latency := time.Since(start).Milliseconds()
		log.Printf("[NexaDirect-Go] OPEN FILLED account=%s login=%s server=%s sym=%s side=%s lots=%.2f order=%d deal=%d price=%.5f (%dms)\n",
			sess.accountID, sess.loginID, sess.serverName, resolvedSym, req.Side, lots, res.Order, res.Deal, res.Price, latency)

		writeJSON(w, http.StatusOK, map[string]any{
			"ok":        true,
			"symbol":    resolvedSym,
			"order":     res.Order,
			"deal":      res.Deal,
			"price":     roundPrice5(res.Price),
			"retcode":   res.Retcode,
			"latencyMs": latency,
		})
		return
	}

	if cmdType == "CLOSE" {
		positions, err := sess.client.Positions(ctx)
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]any{"ok": false, "error": err.Error()})
			return
		}

		baseTarget := strings.ToUpper(stripBrokerSuffix(resolvedSym))
		reqSide := strings.ToUpper(strings.TrimSpace(req.Side))
		targets := make([]mtapi.Position, 0, len(positions))

		if masterTicket != "" {
			mappedTicket, hasMapped := sess.lookupTicket(masterTicket)
			commentTag := "#" + masterTicket
			for _, p := range positions {
				if p.Type != mtapi.TypeBuy && p.Type != mtapi.TypeSell {
					continue
				}
				if (hasMapped && p.Ticket == mappedTicket) || strings.Contains(p.Comment, commentTag) {
					targets = append(targets, p)
					break
				}
			}

			// Fallback when broker stripped comment or engine restarted: match 1 position by symbol (+ side/volume)
			if len(targets) == 0 {
				var best *mtapi.Position
				bestVolDiff := math.MaxFloat64
				for i := range positions {
					p := &positions[i]
					if p.Type != mtapi.TypeBuy && p.Type != mtapi.TypeSell {
						continue
					}
					if !strings.EqualFold(p.Symbol, resolvedSym) &&
						!strings.EqualFold(stripBrokerSuffix(p.Symbol), baseTarget) {
						continue
					}
					if reqSide == "SELL" && p.Type != mtapi.TypeSell {
						continue
					}
					if reqSide == "BUY" && p.Type != mtapi.TypeBuy {
						continue
					}
					volDiff := 0.0
					if req.Lots > 0 {
						volDiff = math.Abs(p.Volume - req.Lots)
					}
					if best == nil || volDiff < bestVolDiff {
						best = p
						bestVolDiff = volDiff
					}
				}
				if best != nil {
					targets = append(targets, *best)
				}
			}
		} else {
			for _, p := range positions {
				if p.Type != mtapi.TypeBuy && p.Type != mtapi.TypeSell {
					continue
				}
				if !strings.EqualFold(p.Symbol, resolvedSym) &&
					!strings.EqualFold(stripBrokerSuffix(p.Symbol), baseTarget) {
					continue
				}
				if reqSide == "SELL" && p.Type != mtapi.TypeSell {
					continue
				}
				if reqSide == "BUY" && p.Type != mtapi.TypeBuy {
					continue
				}
				targets = append(targets, p)
			}
		}

		closed := 0
		lastClosePrice := 0.0
		lastCloseErr := ""
		for _, p := range targets {
			// Closing a BUY sells at Bid (wantSell=true); closing a SELL buys at Ask (wantSell=false)
			ensureLiveQuoteForSide(ctx, sess, p.Symbol, p.Type == mtapi.TypeBuy)
			ref := &mtapi.PositionRef{
				Symbol: p.Symbol,
				Type:   p.Type,
				Volume: p.Volume,
			}
			closeRes, closeErr := sess.client.ClosePosition(ctx, p.Ticket, ref, mtapi.TradeOptions{Deviation: 50})
			if closeErr == nil && isTradeSuccess(closeRes.Retcode) {
				closed++
				if closeRes.Price > 0 {
					lastClosePrice = closeRes.Price
				}
				log.Printf("[NexaDirect-Go] CLOSE FILLED account=%s login=%s sym=%s ticket=%d price=%.5f\n",
					sess.accountID, sess.loginID, p.Symbol, p.Ticket, closeRes.Price)
			} else {
				if closeErr != nil {
					lastCloseErr = closeErr.Error()
				} else {
					lastCloseErr = fmt.Sprintf("Close rejected: %s (MT5 retcode %d)", describeRetcode(closeRes.Retcode), closeRes.Retcode)
				}
				log.Printf("[NexaDirect-Go] CLOSE FAILED account=%s login=%s sym=%s ticket=%d err=%s\n",
					sess.accountID, sess.loginID, p.Symbol, p.Ticket, lastCloseErr)
			}
		}

		if masterTicket != "" && closed > 0 {
			sess.deleteTicket(masterTicket)
		}
		sess.triggerRefresh()

		if len(targets) > 0 && closed == 0 {
			writeJSON(w, http.StatusBadGateway, map[string]any{
				"ok":    false,
				"error": lastCloseErr,
			})
			return
		}

		writeJSON(w, http.StatusOK, map[string]any{
			"ok":           true,
			"closedCount":  closed,
			"matchedCount": len(targets),
			"price":        roundPrice5(lastClosePrice),
			"latencyMs":    time.Since(start).Milliseconds(),
		})
		return
	}

	writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "Unsupported trade command type"})
}

func (e *EngineServer) shutdownAll() {
	e.mu.Lock()
	all := make([]*ManagedSession, 0, len(e.sessions))
	for _, s := range e.sessions {
		all = append(all, s)
	}
	e.sessions = make(map[string]*ManagedSession)
	e.mu.Unlock()

	for _, s := range all {
		s.cancel()
		_ = s.client.Close()
	}
}

func main() {
	addr := os.Getenv("NEXA_DIRECT_ADDR")
	if addr == "" {
		addr = defaultListenAddr
	}

	engine := NewEngineServer()
	mux := http.NewServeMux()
	mux.HandleFunc("/health", engine.handleHealth)
	mux.HandleFunc("/accounts/states", engine.handleStates)
	mux.HandleFunc("/accounts/connect", engine.handleConnect)
	mux.HandleFunc("/accounts/disconnect", engine.handleDisconnect)
	mux.HandleFunc("/accounts/trade", engine.handleTrade)

	srv := &http.Server{
		Addr:         addr,
		Handler:      mux,
		ReadTimeout:  25 * time.Second,
		WriteTimeout: 25 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		sigCh := make(chan os.Signal, 1)
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		<-sigCh
		log.Println("[NexaDirect-Go] Shutting down direct MT5 socket sessions...")
		engine.shutdownAll()
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(ctx)
	}()

	log.Printf("[NexaDirect-Go] Direct MT5 Socket Engine listening on http://%s\n", addr)
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatalf("[NexaDirect-Go] Server fatal: %v\n", err)
	}
}

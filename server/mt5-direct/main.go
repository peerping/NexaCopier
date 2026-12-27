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

	stateMu sync.RWMutex
	state   AccountStateDTO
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
		posDTOs = append(posDTOs, PositionDTO{
			Ticket:       strconv.FormatInt(p.Ticket, 10),
			Symbol:       p.Symbol,
			Side:         side,
			Lots:         p.Volume,
			OpenPrice:    p.Price,
			CurrentPrice: currPx,
			SL:           p.SL,
			TP:           p.TP,
			Profit:       netProfit,
		})
	}

	freeMargin := acct.FreeMargin
	if freeMargin == 0 && (acct.Equity != 0 || acct.Balance != 0) {
		freeMargin = acct.Equity - acct.Margin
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
		Equity:     math.Round(acct.Equity*100) / 100,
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
	lower := strings.ToLower(s)
	for _, suf := range []string{".raw", ".pro", ".ecn", ".std", ".i", ".m", ".c", "+", "#"} {
		if strings.HasSuffix(lower, suf) && len(s) > len(suf)+2 {
			return s[:len(s)-len(suf)]
		}
	}
	// Single-letter trailing suffix on standard 6-char FX/metal symbol (e.g., EURUSDm, XAUUSDc)
	if len(s) == 7 && (s[6] == 'm' || s[6] == 'c' || s[6] == 'i' || s[6] == 'M' || s[6] == 'C') {
		return s[:6]
	}
	return s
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
	candidates := []string{
		base,
		base + "m",
		base + "c",
		base + ".raw",
		base + ".pro",
		base + "+",
		base + "#",
		base + ".i",
		strings.ToUpper(base),
	}
	for _, cand := range candidates {
		if _, ok := c.Symbol(cand); ok {
			return cand
		}
	}

	// Case-insensitive scan across cached broker symbols
	if syms, err := c.Symbols(ctx); err == nil {
		baseUpper := strings.ToUpper(base)
		for name := range syms {
			if strings.EqualFold(name, req) || strings.EqualFold(stripBrokerSuffix(name), baseUpper) {
				return name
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
	AccountID string  `json:"accountId"`
	Type      string  `json:"type"` // "OPEN" or "CLOSE"
	Symbol    string  `json:"symbol"`
	Side      string  `json:"side"` // "BUY" or "SELL"
	Lots      float64 `json:"lots"`
	SL        float64 `json:"sl"`
	TP        float64 `json:"tp"`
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
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()

	resolvedSym := resolveBrokerSymbol(ctx, sess.client, req.Symbol)
	cmdType := strings.ToUpper(strings.TrimSpace(req.Type))

	if cmdType == "OPEN" {
		lots := math.Max(0.01, math.Round(req.Lots*100)/100)
		// Ensure symbol has a live quote before placing market/instant order
		if _, hasQ := sess.client.Quote(resolvedSym); !hasQ {
			_, _ = sess.client.SubscribeQuote(ctx, resolvedSym)
		}
		sess.subscribedMu.Lock()
		sess.subscribed[resolvedSym] = true
		sess.subscribedMu.Unlock()

		opts := mtapi.TradeOptions{
			SL:        req.SL,
			TP:        req.TP,
			Comment:   "NexaCopier",
			Deviation: 30,
		}

		var res mtapi.TradeResult
		var err error
		if strings.ToUpper(req.Side) == "SELL" {
			res, err = sess.client.Sell(ctx, resolvedSym, lots, opts)
		} else {
			res, err = sess.client.Buy(ctx, resolvedSym, lots, opts)
		}
		sess.triggerRefresh()
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]any{
				"ok":    false,
				"error": err.Error(),
			})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"ok":        true,
			"symbol":    resolvedSym,
			"order":     res.Order,
			"deal":      res.Deal,
			"price":     res.Price,
			"latencyMs": time.Since(start).Milliseconds(),
		})
		return
	}

	if cmdType == "CLOSE" {
		positions, err := sess.client.Positions(ctx)
		if err != nil {
			writeJSON(w, http.StatusBadGateway, map[string]any{"ok": false, "error": err.Error()})
			return
		}
		closed := 0
		baseTarget := strings.ToUpper(stripBrokerSuffix(resolvedSym))
		for _, p := range positions {
			if p.Type != mtapi.TypeBuy && p.Type != mtapi.TypeSell {
				continue
			}
			if !strings.EqualFold(p.Symbol, resolvedSym) &&
				!strings.EqualFold(stripBrokerSuffix(p.Symbol), baseTarget) {
				continue
			}
			if _, hasQ := sess.client.Quote(p.Symbol); !hasQ {
				_, _ = sess.client.SubscribeQuote(ctx, p.Symbol)
			}
			ref := &mtapi.PositionRef{
				Symbol: p.Symbol,
				Type:   p.Type,
				Volume: p.Volume,
			}
			if _, closeErr := sess.client.ClosePosition(ctx, p.Ticket, ref, mtapi.TradeOptions{Deviation: 30}); closeErr == nil {
				closed++
			}
		}
		sess.triggerRefresh()
		writeJSON(w, http.StatusOK, map[string]any{
			"ok":          true,
			"closedCount": closed,
			"latencyMs":   time.Since(start).Milliseconds(),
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

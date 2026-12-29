package mtapi

import (
	"context"
	"encoding/binary"
	"math"
	"sort"
	"time"

	"github.com/voorz/mtapi/internal/wire"
)

// orderRecordSize is the fixed byte size of one pending-order record
// inside the command-4 response.
const orderRecordSize = 356

// initPositionBaseline captures the session-start open positions (command 4)
// and marks all pre-existing historical deals (command 5) so subsequent
// Positions() calls accurately reflect live opens, partial closes, and full
// closes even on MT5 WebSocket clusters where command 4 freezes at login.
func (c *Client) initPositionBaseline(ctx context.Context) error {
	bctx, cancel := context.WithTimeout(ctx, 8*time.Second)
	defer cancel()

	posResp, err := c.sendAndWait(bctx, wire.CmdPositions, nil, wire.CmdPositions)
	if err != nil {
		return err
	}
	baseList := parsePositions(posResp.Body)
	now := time.Now()
	deals, _ := c.Deals(bctx, now.Add(-72*time.Hour), now.Add(48*time.Hour))

	baseMap := make(map[int64]Position, len(baseList))
	for _, p := range baseList {
		baseMap[p.Ticket] = p
	}

	sort.Slice(deals, func(i, j int) bool { return deals[i].Ticket < deals[j].Ticket })

	nonBaseVol := make(map[int64]float64)
	for _, d := range deals {
		if d.Type != TypeBuy && d.Type != TypeSell {
			continue
		}
		posID := d.Position
		if posID == 0 {
			posID = d.Order
		}
		if posID == 0 {
			continue
		}
		if _, inBase := baseMap[posID]; inBase {
			continue
		}
		switch d.Entry {
		case DealEntryIn:
			nonBaseVol[posID] += d.Volume
		case DealEntryOut, 3:
			nonBaseVol[posID] -= d.Volume
		case 2:
			nonBaseVol[posID] = d.Volume - nonBaseVol[posID]
		}
	}

	baseDeals := make(map[int64]bool, len(deals))
	for _, d := range deals {
		posID := d.Position
		if posID == 0 {
			posID = d.Order
		}
		if _, inBase := baseMap[posID]; inBase {
			baseDeals[d.Ticket] = true
		} else if nonBaseVol[posID] <= 1e-6 {
			baseDeals[d.Ticket] = true
		}
	}

	c.stateMu.Lock()
	c.sessionStart = now
	c.basePositions = baseMap
	c.baselineDeals = baseDeals
	c.closedCache = make(map[int64]time.Time)
	c.stateMu.Unlock()
	return nil
}

// Positions fetches the live open positions by reconciling the login-time
// command-4 snapshot with live post-login deals (command 5) and in-flight
// local trade caches, then refreshing floating profit from live quotes.
func (c *Client) Positions(ctx context.Context) ([]Position, error) {
	resp, err := c.sendAndWait(ctx, wire.CmdPositions, nil, wire.CmdPositions)
	if err != nil {
		return nil, err
	}
	cmdList := parsePositions(resp.Body)
	cmdMap := make(map[int64]Position, len(cmdList))
	for _, p := range cmdList {
		cmdMap[p.Ticket] = p
	}

	c.stateMu.RLock()
	sessStart := c.sessionStart
	hasBaseline := !sessStart.IsZero()
	baseMap := make(map[int64]Position, len(c.basePositions))
	for k, v := range c.basePositions {
		baseMap[k] = v
	}
	baseDeals := make(map[int64]bool, len(c.baselineDeals))
	for k, v := range c.baselineDeals {
		baseDeals[k] = v
	}
	posCacheSnap := make(map[int64]Position, len(c.posCache))
	for k, v := range c.posCache {
		posCacheSnap[k] = v
	}
	closedSnap := make(map[int64]time.Time, len(c.closedCache))
	for k, v := range c.closedCache {
		closedSnap[k] = v
	}
	c.stateMu.RUnlock()

	if !hasBaseline {
		return c.livePositions(ctx, cmdList), nil
	}

	now := time.Now()
	deals, dealsErr := c.Deals(ctx, sessStart.Add(-24*time.Hour), now.Add(48*time.Hour))

	liveMap := make(map[int64]Position, len(baseMap)+4)
	for id, bp := range baseMap {
		if cp, ok := cmdMap[id]; ok {
			bp.SL = cp.SL
			bp.TP = cp.TP
			bp.Profit = cp.Profit
			bp.Swap = cp.Swap
			bp.Commission = cp.Commission
		}
		liveMap[id] = bp
	}

	closedByDeal := make(map[int64]bool)
	if dealsErr == nil {
		sort.Slice(deals, func(i, j int) bool { return deals[i].Ticket < deals[j].Ticket })
		for _, d := range deals {
			if d.Type != TypeBuy && d.Type != TypeSell {
				continue
			}
			if baseDeals[d.Ticket] {
				continue
			}
			posID := d.Position
			if posID == 0 {
				posID = d.Order
			}
			if posID == 0 {
				continue
			}

			switch d.Entry {
			case DealEntryIn:
				if ex, ok := liveMap[posID]; ok {
					tot := ex.Volume + d.Volume
					if tot > 0 {
						ex.Price = (ex.Price*ex.Volume + d.Price*d.Volume) / tot
					}
					ex.Volume = math.Round(tot*1000) / 1000
					liveMap[posID] = ex
				} else {
					np := Position{
						Ticket:     posID,
						Symbol:     d.Symbol,
						Type:       d.Type,
						Volume:     math.Round(d.Volume*1000) / 1000,
						Price:      d.Price,
						Profit:     d.Profit,
						Swap:       d.Swap,
						Commission: d.Commission,
						Comment:    d.Comment,
						Time:       d.Time,
						Magic:      d.Magic,
					}
					if cp, ok := cmdMap[posID]; ok {
						np.SL = cp.SL
						np.TP = cp.TP
						np.Profit = cp.Profit
						np.Swap = cp.Swap
						np.Commission = cp.Commission
					}
					liveMap[posID] = np
				}
				delete(closedByDeal, posID)

			case DealEntryOut, 3:
				if ex, ok := liveMap[posID]; ok {
					rem := math.Round((ex.Volume-d.Volume)*1000) / 1000
					if rem <= 1e-6 {
						delete(liveMap, posID)
						closedByDeal[posID] = true
					} else {
						ex.Volume = rem
						liveMap[posID] = ex
					}
				} else {
					closedByDeal[posID] = true
				}

			case 2:
				if ex, ok := liveMap[posID]; ok {
					rev := math.Round((d.Volume-ex.Volume)*1000) / 1000
					if rev <= 1e-6 {
						delete(liveMap, posID)
						closedByDeal[posID] = true
					} else {
						ex.Type = d.Type
						ex.Volume = rev
						ex.Price = d.Price
						liveMap[posID] = ex
						delete(closedByDeal, posID)
					}
				}
			}
		}
	} else {
		for id, cp := range cmdMap {
			liveMap[id] = cp
		}
	}

	for tid, closedAt := range closedSnap {
		if now.Sub(closedAt) < 15*time.Second {
			delete(liveMap, tid)
		}
	}

	for tid, cached := range posCacheSnap {
		if closedByDeal[tid] {
			continue
		}
		if closedAt, wasClosed := closedSnap[tid]; wasClosed && now.Sub(closedAt) < 15*time.Second {
			continue
		}
		if ex, ok := liveMap[tid]; ok {
			if cached.SL != 0 {
				ex.SL = cached.SL
			}
			if cached.TP != 0 {
				ex.TP = cached.TP
			}
			if ex.Comment == "" && cached.Comment != "" {
				ex.Comment = cached.Comment
			}
			liveMap[tid] = ex
		} else {
			liveMap[tid] = cached
		}
	}

	if len(closedByDeal) > 0 || len(closedSnap) > 0 {
		c.stateMu.Lock()
		for tid := range closedByDeal {
			delete(c.posCache, tid)
		}
		for tid, closedAt := range c.closedCache {
			if now.Sub(closedAt) >= 15*time.Second {
				delete(c.closedCache, tid)
			}
		}
		c.stateMu.Unlock()
	}

	out := make([]Position, 0, len(liveMap))
	for _, p := range liveMap {
		if p.Volume > 1e-6 {
			out = append(out, p)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Ticket < out[j].Ticket })
	return c.livePositions(ctx, out), nil
}

// Orders fetches the pending orders (command 4, the section after the
// positions in the same response).
func (c *Client) Orders(ctx context.Context) ([]Order, error) {
	resp, err := c.sendAndWait(ctx, wire.CmdPositions, nil, wire.CmdPositions)
	if err != nil {
		return nil, err
	}
	return parseOrders(resp.Body), nil
}

// parsePositions parses the position section of a command-4 body:
// [pos_count:u32][positions][order_count:u32][orders].
func parsePositions(body []byte) []Position {
	if len(body) < 4 {
		return nil
	}
	count := binary.LittleEndian.Uint32(body[0:4])
	size := wire.PositionSchema.Size()
	off := 4
	out := make([]Position, 0, count)
	for i := uint32(0); i < count; i++ {
		if off+size > len(body) {
			break
		}
		vals, next := wire.ParseSeries(body, wire.PositionSchema, off)
		off = next
		out = append(out, Position{
			Ticket:     vals.Int(0),
			Symbol:     vals.Str(4),
			Type:       int(vals.Int(5)),
			Volume:     wire.VolumeToLots(vals.Uint(10)),
			Price:      vals.Float(6),
			SL:         vals.Float(8),
			TP:         vals.Float(9),
			Profit:     vals.Float(11),
			Swap:       vals.Float(15),
			Commission: vals.Float(14),
			Comment:    vals.Str(18),
			Time:       timeFromUnix(vals.Int(2)),
			Magic:      vals.Int(22),
		})
	}
	return out
}

// parseOrders parses the order section of a command-4 body, located
// after all position records and an order count. Order records have
// their own fixed 356-byte layout (not a schema record); the field
// offsets follow the reference parser, with one correction verified
// live on 2026-11-10: the open price sits at offset 164, not 336.
// Offset 336 duplicates the open price on some server builds
// (Exness) but holds 1.0 on others (STARTRADER, Doo Technology),
// which made the ownership check reject genuine 6000.00 orders on
// those servers; offset 164 carried the true price on all three.
func parseOrders(body []byte) []Order {
	if len(body) < 4 {
		return nil
	}
	posCount := binary.LittleEndian.Uint32(body[0:4])
	off := 4 + int(posCount)*wire.PositionSchema.Size()
	if off+4 > len(body) {
		return nil
	}
	count := binary.LittleEndian.Uint32(body[off : off+4])
	off += 4
	out := make([]Order, 0, count)
	for i := uint32(0); i < count; i++ {
		if off+orderRecordSize > len(body) {
			break
		}
		rec := body[off : off+orderRecordSize]
		out = append(out, Order{
			Ticket: int64(binary.LittleEndian.Uint64(rec[0:8])),
			Symbol: wire.DecodeUTF16LE(rec[72:136]),
			Type:   int(binary.LittleEndian.Uint32(rec[148:152])),
			Volume: wire.VolumeToLots(uint64(binary.LittleEndian.Uint32(rec[204:208]))),
			Price:  f64At(rec, 164),
		})
		off += orderRecordSize
	}
	return out
}

// Deals fetches the deal history (command 5) between from and to. A
// zero from means "from the beginning"; a zero to means "until now".
func (c *Client) Deals(ctx context.Context, from, to time.Time) ([]Deal, error) {
	var fromSec, toSec uint32
	if !from.IsZero() {
		fromSec = uint32(from.Unix())
	}
	if to.IsZero() {
		// Pad +48h ahead of UTC so broker servers running on EET/EEST (GMT+2/+3)
		// or Asian timezones never filter out deals executed in the last few hours.
		toSec = uint32(time.Now().Add(48 * time.Hour).Unix())
	} else {
		toSec = uint32(to.Unix())
	}
	payload := make([]byte, 8)
	binary.LittleEndian.PutUint32(payload[0:4], fromSec)
	binary.LittleEndian.PutUint32(payload[4:8], toSec)

	resp, err := c.sendAndWait(ctx, wire.CmdDeals, payload, wire.CmdDeals)
	if err != nil {
		return nil, err
	}
	return parseDeals(resp.Body), nil
}

// parseDeals parses a command-5 body: [count:u32][deals].
func parseDeals(body []byte) []Deal {
	if len(body) < 4 {
		return nil
	}
	count := binary.LittleEndian.Uint32(body[0:4])
	size := wire.DealSchema.Size()
	off := 4
	out := make([]Deal, 0, count)
	for i := uint32(0); i < count; i++ {
		if off+size > len(body) {
			break
		}
		vals, next := wire.ParseSeries(body, wire.DealSchema, off)
		off = next
		// Verified live on SELL open/close deals: field 6 (right after Symbol) is
		// Deal.Type (0=BUY, 1=SELL, 2=BALANCE) and field 7 is Deal.Entry (0=IN, 1=OUT).
		out = append(out, Deal{
			Ticket:     vals.Int(0),
			Order:      vals.Int(2),
			Position:   vals.Int(19),
			Symbol:     vals.Str(5),
			Type:       int(vals.Int(6)),
			Entry:      int(vals.Int(7)),
			Volume:     wire.VolumeToLots(vals.Uint(12)),
			Price:      vals.Float(8),
			Profit:     vals.Float(13),
			Commission: vals.Float(16),
			Swap:       vals.Float(17),
			Comment:    vals.Str(20),
			Time:       timeFromUnix(vals.Int(3)),
			Magic:      vals.Int(24),
		})
	}
	return out
}

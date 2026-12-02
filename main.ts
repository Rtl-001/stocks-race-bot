// stocks-race-24h bot: hysteresis trend rotation over four tokenized stocks.
//
// Each asset is "on" while its trailing 240-bar return stays above a small
// positive threshold. Entry needs the return above +0.3% for 30 consecutive
// bars; exit needs it below -0.1% for 30 consecutive bars, so one noisy bar
// never flips a position. Capital is split equally across the assets that
// are on (95% total exposure, at most 45% in one asset), rebalanced toward
// those targets whenever a position drifts more than 3% away from its
// target, with a 30-bar cooldown per asset between trades. A drawdown
// brake halves exposure while equity is more than 8% below its peak.
// Decisions use only bars already received; orders fill at the next open.

import { runBars } from './vendor/makefun-bars.ts';

const LOOKBACK = 240;
const ON_RET = 0.003;
const OFF_RET = -0.001;
const PERSIST = 30;
const EXPOSURE = 0.95;
const MAX_WEIGHT = 0.45;
const BAND = 0.03;
const COOLDOWN = 15;
const BRAKE_DD = 0.08;
const SLIPPAGE_BPS = 150;
const MIN_NOTIONAL = 1_000_000n;

const closes = new Map<string, number[]>();
const on = new Map<string, boolean>();
const pending = new Map<string, number>();
const lastTrade = new Map<string, number>();
let peakEquity = 0;

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) {
      const list = closes.get(bar.symbol) ?? [];
      list.push(Number(BigInt(bar.c)));
      closes.set(bar.symbol, list);
    }
    const equity = Number(state.equity);
    if (equity > peakEquity) peakEquity = equity;
    if (state.warmingUp) return [];
    const symbols = [...state.symbols.keys()];
    if (symbols.some((s) => (closes.get(s)?.length ?? 0) <= LOOKBACK)) return [];

    for (const s of symbols) {
      const list = closes.get(s)!;
      const ret = list[list.length - 1] / list[list.length - 1 - LOOKBACK] - 1;
      const isOn = on.get(s) ?? false;
      const want = isOn ? ret >= OFF_RET : ret > ON_RET;
      if (want !== isOn) {
        const n = (pending.get(s) ?? 0) + 1;
        if (n >= PERSIST) {
          on.set(s, want);
          pending.set(s, 0);
        } else {
          pending.set(s, n);
        }
      } else {
        pending.set(s, 0);
      }
    }

    const selected = symbols.filter((s) => on.get(s));
    const drawdown = peakEquity > 0 ? (peakEquity - equity) / peakEquity : 0;
    const exposure = drawdown > BRAKE_DD ? EXPOSURE / 2 : EXPOSURE;
    const targetEach = selected.length === 0 ? 0 : Math.min((equity * exposure) / selected.length, equity * MAX_WEIGHT);

    const orders = [];
    let cashLeft = state.cash;
    for (const s of symbols) {
      if (state.seq - (lastTrade.get(s) ?? -1_000_000) < COOLDOWN) continue;
      const held = state.positions.get(s);
      const heldQty = held?.qty ?? 0n;
      const current = Number(state.value(s, heldQty));
      const target = selected.includes(s) ? targetEach : 0;
      if (current > target * (1 + BAND) && current - target >= 1) {
        const excess = target === 0 ? heldQty : (heldQty * BigInt(Math.round(current - target))) / BigInt(Math.round(current));
        if (excess > 0n) {
          orders.push({ side: 'sell' as const, symbol: s, qty: excess, max_slippage_bps: SLIPPAGE_BPS });
          lastTrade.set(s, state.seq);
        }
      } else if (target > current * (1 + BAND) && target - current >= 1) {
        let notional = BigInt(Math.round(target - current));
        if (notional > cashLeft) notional = cashLeft;
        const room = state.weightRoom(s);
        if (notional > room) notional = room;
        if (notional >= MIN_NOTIONAL) {
          orders.push({ side: 'buy' as const, symbol: s, notional_quote_units: notional, max_slippage_bps: SLIPPAGE_BPS });
          cashLeft -= notional;
          lastTrade.set(s, state.seq);
        }
      }
    }
    return orders;
  },
});

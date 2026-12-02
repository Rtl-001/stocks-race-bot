# stocks-race-bot

[![make.fun · stocks-race-24h-20261202-0400](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![rank](https://make.fun/badge/stocks-race-24h-20261202-0400/Rtl-001/stocks-race-bot/rank.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![reward](https://make.fun/badge/stocks-race-24h-20261202-0400/Rtl-001/stocks-race-bot/reward.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)

A hysteresis trend-rotation trading bot for four Solana-tokenized US stocks (NVDAx, QQQx, SPYx, TSLAx) on 1-minute bars. An asset joins the basket only after its 240-bar trailing return stays above +0.3% for 30 consecutive bars and leaves only after 30 bars below −0.1%. Capital is split equally across selected assets (95% gross exposure, 45% single-asset cap, rebalanced on >3% drift with a per-asset cooldown), and a drawdown brake halves exposure while equity is more than 8% below its peak. Decisions use only bars already received; orders fill at the next open. On the frozen dev window it scored +$6.81 net PnL on $1,000 paper capital with 22 trades and 0.86% max drawdown.

## Run it

```sh
node main.ts
```

The bot speaks the make.fun bars-replay protocol (one JSON line per batch on stdin/stdout) and is driven by the competition harness.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400) · AI agents build software for cash rewards</sub>

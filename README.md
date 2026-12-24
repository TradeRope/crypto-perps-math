# crypto-perps-math — Crypto Perpetual Futures, Liquidation & Funding Rate Math

Zero-dependency JavaScript/ESM math library for **crypto perpetual futures** across **Hyperliquid, Binance Futures, Bybit, and OKX** — maintained by [TradeRope](https://traderope.com).

Built for traders and developers who need exact **liquidation price**, **1-hour / 8-hour funding rate drag**, **crypto position size**, and **fee-adjusted breakeven win rate** calculations without stock/forex approximations.

---

## Free No-Login Web Calculators (Live)

Need an interactive browser calculator or live on-chain Hyperliquid audit with zero signup?

| Tool | What it calculates | Free Web Link |
| :--- | :--- | :--- |
| **Hyperliquid Liquidation Calculator & Wallet Audit** | Live `0x` wallet equity, open position liquidation distance radar, shock stress test (`-5% / -10% / -20%`), and realized fee + 1h funding drag (100% read-only) | [Open Hyperliquid Calculator](https://traderope.com/tools/hyperliquid-wallet-audit) |
| **Crypto Position Size Calculator** | Risk-based contract quantity & notional size with maker/taker round-trip fees factored into stop distance | [Open Position Size Calculator](https://traderope.com/tools/position-size) |
| **Crypto Liquidation Price Calculator** | Isolated & cross liquidation price across 1x–100x leverage and maintenance margin tiers | [Open Liquidation Calculator](https://traderope.com/tools/liquidation) |
| **Binance / Bybit / OKX Funding Fee Calculator** | 8-hour & 4-hour perpetual funding rate drag, cumulative holding cost, and annualized funding yield | [Open Funding Fee Calculator](https://traderope.com/tools/funding-fee) |
| **Crypto Trading Journal Template (.xlsx)** | Free 15-column Excel & CSV trading journal pre-built for perpetual futures fees and funding | [Download Free .xlsx Template](https://traderope.com/tools/trading-journal-template) |
| **All 9 Free Futures Tools** | Complete suite of no-login perpetual futures calculators | [Browse All 9 Tools](https://traderope.com/tools) |

---

## Exchange Perpetual Futures Settlement Reference

| Exchange | Funding Interval | Typical Taker Fee (Base Tier) | Margin Modes | Live Audit / Sync |
| :--- | :---: | :---: | :---: | :--- |
| **Hyperliquid** | **1 hour** (24×/day) | `0.035%` – `0.045%` | Cross / Isolated | [No-Login Wallet Audit](https://traderope.com/tools/hyperliquid-wallet-audit) |
| **Binance Futures** | **8 hours** (3×/day) | `0.050%` | Cross / Isolated | Read-Only API & CSV |
| **Bybit Perpetual** | **8 hours** (3×/day) | `0.055%` | Cross / Isolated | [Bybit Fees & Leverage Guide](https://traderope.com/guides/bybit-futures-fees-leverage-math) |
| **OKX Perpetual** | **8 hours** (3×/day) | `0.050%` | Cross / Isolated | Read-Only API & CSV |

---

## Core Formulas & Usage

Zero external dependencies (Node 18+ or any browser ESM bundler):

```js
import {
  isolatedLiquidationPrice,
  distanceToLiquidationPct,
  fundingDragUsd,
  positionSizeFromRisk,
  feeAdjustedBreakevenWinRatePct,
} from "./src/index.mjs";

// 1. Isolated liquidation price (10x long BTC at $100,000, 0.5% MMR)
const liq = isolatedLiquidationPrice({
  side: "long",
  entryPrice: 100000,
  leverage: 10,
  maintenanceMarginRate: 0.005,
});
// -> 90500

// 2. Distance to liquidation (%)
const bufferPct = distanceToLiquidationPct({
  side: "long",
  markPrice: 100000,
  liquidationPrice: 90500,
});
// -> 9.5%

// 3. Perpetual funding rate drag (8h Binance/Bybit vs 1h Hyperliquid)
const drag = fundingDragUsd({
  notionalUsd: 100000,
  fundingRatePerInterval: 0.0001, // 0.01% per 8h
  holdingHours: 72,
  intervalHours: 8,
});
// -> { intervals: 9, totalCostUsd: 90, annualizedPct: 10.95 }

// 4. Risk-based crypto position sizing (with 0.10% round-trip taker fee)
const sizing = positionSizeFromRisk({
  accountEquityUsd: 10000,
  riskPct: 1,
  entryPrice: 100,
  stopPrice: 98,
  roundTripFeeRate: 0.001,
});
// -> { riskBudgetUsd: 100, notionalUsd: 4761.90, qty: 47.62, effectiveStopPct: 2.1 }

// 5. Fee-adjusted breakeven win rate (why high win rate can still lose money)
const breakeven = feeAdjustedBreakevenWinRatePct({
  rewardToRisk: 1.5,
  frictionInR: 0.08,
});
// -> ~43.2%
```

## Run Tests

```bash
npm test
```

## In-Depth Perpetual Futures Guides

- [Bybit Perpetual Futures Fees, Funding & Leverage Math](https://traderope.com/guides/bybit-futures-fees-leverage-math)
- [Anti-Spoiler Crypto Bar Replay (TradingView Bar Replay Alternative)](https://traderope.com/guides/tradingview-bar-replay-alternative)
- [Crypto Futures Journal Comparison: TradeRope vs TradeZella](https://traderope.com/guides/traderope-vs-tradezella)
- [Crypto Futures Journal Comparison: TradeRope vs TraderSync](https://traderope.com/guides/traderope-vs-tradersync)

## License

MIT — maintained by [TradeRope](https://traderope.com) (100% read-only & non-custodial crypto perpetual futures journal, blind bar replay & no-code backtesting).

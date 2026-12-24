# crypto-perps-math — Crypto Perpetual Futures Quantitative Math & Hyperliquid Audit Toolkit

[![CI](https://github.com/TradeRope/crypto-perps-math/actions/workflows/ci.yml/badge.svg)](https://github.com/TradeRope/crypto-perps-math/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)](./package.json)

Zero-dependency JavaScript/ESM & TypeScript toolkit for **crypto perpetual futures** across **Hyperliquid, Binance Futures, Bybit, and OKX** — maintained by [TradeRope](https://traderope.com).

Includes:
- **Multi-Position Cross-Margin & Tiered MMR Liquidation Engine** (`BINANCE_BTC_TIERS`, `BYBIT_BTC_TIERS`, `HYPERLIQUID_DEFAULT_TIERS`, cumulative maintenance deduction `cum`, and `-5% / -10% / -20%` portfolio shock simulator)
- **Perpetual Funding Rate Drag & Settlement Aggregator** (`1h` Hyperliquid & `8h` Binance/Bybit/OKX funding intervals)
- **Risk-Based Position Sizing, Fee-Adjusted Breakeven Win Rate & Kelly Criterion** (full / half / quarter Kelly)
- **Quantitative Roundtrip Trade Analytics** (**Sharpe Ratio**, **Sortino Ratio**, **Max Drawdown**, **Profit Factor**, **Expectancy**, and **Risk of Ruin**)
- **Read-Only Hyperliquid On-Chain Wallet & Vault Audit Client + CLI** (automatic parent-to-child strategy vault resolution for HLP and 2,000-fill funding window alignment)

---

## Free No-Login Web Calculators (Live)

Need an interactive browser UI or visual liquidation radar with zero signup?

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

| Exchange | Funding Interval | Base Taker Fee | Margin Modes | Live Audit / Guide |
| :--- | :---: | :---: | :---: | :--- |
| **Hyperliquid** | **1 hour** (24×/day) | `0.035%` – `0.045%` | Cross / Isolated | [No-Login Wallet Audit](https://traderope.com/tools/hyperliquid-wallet-audit) |
| **Binance Futures** | **8 hours** (3×/day) | `0.050%` | Cross / Isolated | Read-Only API & CSV |
| **Bybit Perpetual** | **8 hours** (3×/day) | `0.055%` | Cross / Isolated | [Bybit Fees & Leverage Guide](https://traderope.com/guides/bybit-futures-fees-leverage-math) |
| **OKX Perpetual** | **8 hours** (3×/day) | `0.050%` | Cross / Isolated | Read-Only API & CSV |

---

## Quick Start & Code Examples

### 1. Multi-Position Cross-Margin & Tiered MMR Liquidation

```js
import {
  HYPERLIQUID_DEFAULT_TIERS,
  tieredIsolatedLiquidationPrice,
  crossPortfolioLiquidationPrice,
  simulateMarketShock,
} from "./src/index.mjs";

// Tiered isolated liquidation ($3M BTC whale long on Hyperliquid, 2.5% MMR bracket)
const whaleLiq = tieredIsolatedLiquidationPrice({
  side: "long",
  entryPrice: 100_000,
  qty: 30,
  leverage: 10,
  tiers: HYPERLIQUID_DEFAULT_TIERS,
});

// Multi-position shared cross-margin liquidation solver
const crossBtcLiq = crossPortfolioLiquidationPrice({
  walletBalanceUsd: 25_000,
  targetCoin: "BTC",
  positions: [
    { coin: "BTC", side: "long", qty: 1, entryPrice: 100_000, markPrice: 100_000, mmr: 0.005 },
    { coin: "ETH", side: "long", qty: 10, entryPrice: 3_000, markPrice: 3_200, mmr: 0.005 },
  ],
});

// Portfolio adverse shock stress test (-10% move)
const shock = simulateMarketShock(
  [{ coin: "BTC", side: "long", size: 1, markPrice: 100_000, liquidationPrice: 92_000 }],
  10,
);
// -> { adverseShockPct: 10, liquidatedCount: 1, additionalLossUsd: 10000, impactedCoins: ["BTC"] }
```

### 2. Quantitative Performance & Kelly Sizing

```js
import {
  summarizeTradeRoundtrips,
  kellyCriterion,
  estimateRiskOfRuinPct,
} from "./src/index.mjs";

const perf = summarizeTradeRoundtrips([240, -110, 310, -140, 290, -95], {
  startingEquityUsd: 10_000,
});
// -> { winRatePct: 50, profitFactor: 2.43, maxDrawdownPct: 1.37, sharpeRatio, sortinoRatio, ... }

const kelly = kellyCriterion({ winRate: 0.55, payoffRatio: 1.5 });
// -> { hasPositiveEdge: true, fullKellyPct: 25, halfKellyPct: 12.5, quarterKellyPct: 6.25 }

const ruinPct = estimateRiskOfRuinPct({ winRate: 0.55, payoffRatio: 1.5, riskPctPerTrade: 1.5 });
```

### 3. Live Read-Only Hyperliquid Wallet / HLP Vault CLI Audit

```bash
# Automatically resolves custody-only parent vaults (like HLP) to active child strategy vaults:
node bin/hl-audit.mjs 0xdfc24b077bc1425ad1dea75bcb6f8158e10df303
```

---

## Run Tests

```bash
npm test
```

## Further Reading

- [Bybit Perpetual Futures Fees, Funding & Leverage Math](https://traderope.com/guides/bybit-futures-fees-leverage-math)
- [Anti-Spoiler Crypto Bar Replay (TradingView Bar Replay Alternative)](https://traderope.com/guides/tradingview-bar-replay-alternative)
- [Crypto Futures Journal Comparison: TradeRope vs TradeZella](https://traderope.com/guides/traderope-vs-tradezella)
- [Crypto Futures Journal Comparison: TradeRope vs TraderSync](https://traderope.com/guides/traderope-vs-tradersync)

## License

MIT — maintained by [TradeRope](https://traderope.com) (100% read-only & non-custodial crypto perpetual futures journal, blind bar replay & no-code backtesting).

<div align="center">
  <a href="https://traderope.com">
    <img src="./assets/traderope-logo.svg" alt="TradeRope" width="52" height="52" />
  </a>
  <h1>crypto-perps-math</h1>
  <p><strong>Crypto Perpetual Futures Math, Trade Review &amp; Hyperliquid Audit Toolkit</strong></p>
  <p>
    <a href="https://github.com/TradeRope/crypto-perps-math/actions/workflows/ci.yml"><img src="https://github.com/TradeRope/crypto-perps-math/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
    <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg" alt="Node >= 18" /></a>
  </p>
  <p><strong>English</strong> · <a href="./README.ko.md">한국어</a> · <a href="./README.es.md">Español</a> · <a href="./README.pt.md">Português</a> · <a href="./README.zh-CN.md">简体中文</a></p>
</div>

Zero-dependency JavaScript/ESM & TypeScript toolkit for **crypto perpetual futures** across **Binance Futures, Bybit, OKX, and Hyperliquid** — maintained by [TradeRope](https://traderope.com).

Includes:
- **Multi-Position Cross-Margin & Tiered MMR Liquidation Engine** (`BINANCE_BTC_TIERS`, `BYBIT_BTC_TIERS`, `HYPERLIQUID_DEFAULT_TIERS`, cumulative maintenance deduction `cum`, and `-5% / -10% / -20%` shock simulator)
- **Trade Review & Behavioral Habit Leak Diagnostics** (`diagnoseTradeJournal`: fee + funding drag %, revenge re-entry detector, winner vs loser hold-time asymmetry, plus 15-column CSV journal template generator)
- **Full Perpetual Calculator Suite** (`futuresPnlAndTargetRoi`, `averageEntryAndScaleIn`, `riskRewardProfile`, `fundingDragUsd`, `positionSizeFromRisk`, `feeAdjustedBreakevenWinRatePct`, `kellyCriterion`)
- **Quantitative Roundtrip Trade Analytics** (**Sharpe Ratio**, **Sortino Ratio**, **Max Drawdown**, **Profit Factor**, **Expectancy**, and **Risk of Ruin**)
- **Read-Only Hyperliquid On-Chain Wallet & Vault Audit Client + CLI** (automatic parent-to-child strategy vault resolution for HLP and 2,000-fill funding window alignment)

---

## All 9 Free No-Login Web Calculators (Live)

Need an interactive browser UI or visual liquidation radar with zero signup? Every formula in this repo has a free live web tool on TradeRope:

| Tool | What it calculates | Free Web Link |
| :--- | :--- | :--- |
| **Hyperliquid Liquidation Calculator & Wallet Audit** | Live `0x` wallet equity, open position liquidation distance radar, shock stress test (`-5% / -10% / -20%`), and realized fee + 1h funding drag (100% read-only) | [Open Hyperliquid Calculator](https://traderope.com/tools/hyperliquid-wallet-audit) |
| **Crypto Trading Journal Template (.xlsx)** | Free 15-column Excel & CSV trading journal pre-built for perpetual futures fees and funding | [Download Free .xlsx Template](https://traderope.com/tools/trading-journal-template) |
| **Crypto Liquidation Price Calculator** | Isolated & cross liquidation price across 1x–100x leverage and maintenance margin tiers | [Open Liquidation Calculator](https://traderope.com/tools/liquidation-calculator) |
| **Crypto Position Size Calculator** | Risk-based contract quantity & notional size with maker/taker round-trip fees factored into stop distance | [Open Position Size Calculator](https://traderope.com/tools/position-size) |
| **Crypto Futures PnL & ROI Calculator** | Gross PnL, round-trip maker/taker fees, net profit, margin ROI%, and target ROI exit price solver | [Open PnL & ROI Calculator](https://traderope.com/tools/pnl-calculator) |
| **Binance / Bybit / OKX Funding Rate Calculator** | 8-hour & 4-hour perpetual funding rate drag, cumulative holding cost, and annualized funding yield | [Open Funding Rate Calculator](https://traderope.com/tools/funding-rate) |
| **Risk-to-Reward & Breakeven Win Rate** | Net R-multiple after fees and minimum required win rate to break even | [Open Risk-Reward Calculator](https://traderope.com/tools/risk-reward) |
| **Average Entry / Scale-In (DCA) Calculator** | Multi-tranche weighted average entry price and fee-adjusted breakeven exit | [Open Average Entry Calculator](https://traderope.com/tools/average-entry) |
| **Risk of Ruin & Drawdown Simulator** | Probability of account ruin by win rate, payoff ratio, and risk per trade | [Open Risk of Ruin Calculator](https://traderope.com/tools/risk-of-ruin) |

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

### 1. Trade Review & Behavioral Habit Leak Diagnostics (Binance / Bybit / OKX)

```js
import {
  diagnoseTradeJournal,
  futuresPnlAndTargetRoi,
  averageEntryAndScaleIn,
  generateJournalCsvTemplate,
} from "./src/index.mjs";

// Detect fee+funding bleed, revenge re-entries (<15m after a loss), and holding losers longer than winners:
const report = diagnoseTradeJournal([
  { openTimeMs: 1798000000000, closeTimeMs: 1798001800000, grossPnl: 200, fee: 10, funding: -5 },
  { openTimeMs: 1798003600000, closeTimeMs: 1798014400000, grossPnl: -150, fee: 12, funding: -8 },
  { openTimeMs: 1798014700000, closeTimeMs: 1798018300000, grossPnl: -80, fee: 10, funding: 0 },
]);
// -> { revengeTradeCount: 1, revengeTradeNetPnl: -90, loserHoldToWinnerHoldRatio: 4, ... }

// Solve exact target exit price for +50% net margin ROI after fees:
const pnl = futuresPnlAndTargetRoi({
  side: "long",
  entryPrice: 100_000,
  exitPrice: 102_000,
  qty: 1,
  leverage: 10,
  targetRoiPct: 50,
});

// Multi-tranche DCA weighted average entry & breakeven exit:
const dca = averageEntryAndScaleIn([
  { price: 100_000, qty: 1 },
  { price: 94_000, qty: 2 },
]);

// Generate a clean 15-column perpetual futures CSV journal template:
const csv = generateJournalCsvTemplate();
```

### 2. Multi-Position Cross-Margin & Tiered MMR Liquidation

```js
import {
  HYPERLIQUID_DEFAULT_TIERS,
  tieredIsolatedLiquidationPrice,
  crossPortfolioLiquidationPrice,
  simulateMarketShock,
} from "./src/index.mjs";

const whaleLiq = tieredIsolatedLiquidationPrice({
  side: "long",
  entryPrice: 100_000,
  qty: 30,
  leverage: 10,
  tiers: HYPERLIQUID_DEFAULT_TIERS,
});

const crossBtcLiq = crossPortfolioLiquidationPrice({
  walletBalanceUsd: 25_000,
  targetCoin: "BTC",
  positions: [
    { coin: "BTC", side: "long", qty: 1, entryPrice: 100_000, markPrice: 100_000, mmr: 0.005 },
    { coin: "ETH", side: "long", qty: 10, entryPrice: 3_000, markPrice: 3_200, mmr: 0.005 },
  ],
});

const shock = simulateMarketShock(
  [{ coin: "BTC", side: "long", size: 1, markPrice: 100_000, liquidationPrice: 92_000 }],
  10,
);
```

### 3. Quantitative Performance & Kelly Sizing

```js
import {
  summarizeTradeRoundtrips,
  kellyCriterion,
  estimateRiskOfRuinPct,
} from "./src/index.mjs";

const perf = summarizeTradeRoundtrips([240, -110, 310, -140, 290, -95], {
  startingEquityUsd: 10_000,
});

const kelly = kellyCriterion({ winRate: 0.55, payoffRatio: 1.5 });
const ruinPct = estimateRiskOfRuinPct({ winRate: 0.55, payoffRatio: 1.5, riskPctPerTrade: 1.5 });
```

### 4. Live Read-Only Hyperliquid Wallet / HLP Vault CLI Audit

```bash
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
- [Crypto Blind Bar Replay: TradeRope vs FXReplay](https://traderope.com/guides/traderope-vs-fxreplay)
- [Crypto Futures Trading Journal Comparison (2026: 6-Platform Benchmark)](https://traderope.com/guides/crypto-futures-trading-journal-comparison)

## License

MIT — maintained by [TradeRope](https://traderope.com) (100% read-only & non-custodial crypto perpetual futures journal, blind bar replay & no-code backtesting).

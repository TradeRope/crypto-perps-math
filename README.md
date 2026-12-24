# crypto-perps-math

Zero-dependency JavaScript/ESM math utilities for **crypto perpetual futures** on **Hyperliquid, Binance Futures, Bybit, and OKX** — maintained by [TradeRope](https://traderope.com).

## Why this exists

Most stock/forex trading journals and calculators ignore perpetual-futures-specific friction:
- **1-hour (Hyperliquid) and 8-hour (Binance / Bybit / OKX) funding rate drag**
- **Taker/maker round-trip fee drag on high-leverage positions**
- **Maintenance margin rate (MMR) impact on isolated liquidation prices**
- **Fee-adjusted breakeven win rate** (why a 59% win rate can still lose money)

## Live No-Login Web Calculators

If you prefer an interactive browser UI (with live Hyperliquid on-chain wallet audit and zero login required):

- **[Hyperliquid Wallet Audit & Liquidation Calculator](https://traderope.com/tools/hyperliquid-wallet-audit)** — Paste any public `0x` address to inspect live open positions, liquidation distance radar, and realized fee + funding drag (100% read-only).
- **[All 9 Free Crypto Futures Calculators & Excel Journal Template](https://traderope.com/tools)** — Position Size, Liquidation Price, 8h Funding Fee Calculator, Fee-Adjusted Breakeven Win Rate, and `.xlsx` Trading Journal Template.

## Installation / Usage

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

// 2. Perpetual funding drag (Binance/Bybit 8h interval vs Hyperliquid 1h interval)
const drag = fundingDragUsd({
  notionalUsd: 100000,
  fundingRatePerInterval: 0.0001, // 0.01% per 8h
  holdingHours: 72,
  intervalHours: 8,
});
// -> { intervals: 9, totalCostUsd: 90, annualizedPct: 10.95 }

// 3. Fee-adjusted breakeven win rate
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

## Further Reading

- [Bybit Perpetual Futures Fees & Leverage Math](https://traderope.com/guides/bybit-futures-fees-leverage-math)
- [Anti-Spoiler Crypto Bar Replay (TradingView Alternative)](https://traderope.com/guides/tradingview-bar-replay-alternative)
- [Crypto Futures Journal Comparison: TradeRope vs TradeZella](https://traderope.com/guides/traderope-vs-tradezella)

## License

MIT — built by [TradeRope](https://traderope.com) (100% read-only crypto futures journal, blind replay & no-code backtesting).

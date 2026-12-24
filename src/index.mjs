/**
 * @traderope/crypto-perps-math
 * Zero-dependency math formulas for crypto perpetual futures (Hyperliquid, Binance, Bybit, OKX).
 * Live interactive calculators: https://traderope.com/tools
 */

/**
 * Isolated-margin perpetual futures liquidation price estimate.
 * @param {object} p
 * @param {"long"|"short"} p.side
 * @param {number} p.entryPrice
 * @param {number} p.leverage
 * @param {number} [p.maintenanceMarginRate=0.005] Default 0.5% MMR
 */
export function isolatedLiquidationPrice({
  side,
  entryPrice,
  leverage,
  maintenanceMarginRate = 0.005,
}) {
  if (entryPrice <= 0 || leverage <= 0) throw new RangeError("entryPrice and leverage must be > 0");
  if (side === "long") {
    return entryPrice * (1 - 1 / leverage + maintenanceMarginRate);
  }
  return entryPrice * (1 + 1 / leverage - maintenanceMarginRate);
}

/**
 * Distance to liquidation as a percentage of current mark price.
 */
export function distanceToLiquidationPct({ side, markPrice, liquidationPrice }) {
  if (markPrice <= 0 || liquidationPrice <= 0) return null;
  return side === "long"
    ? ((markPrice - liquidationPrice) / markPrice) * 100
    : ((liquidationPrice - markPrice) / markPrice) * 100;
}

/**
 * Perpetual funding cost over a holding period.
 * @param {object} p
 * @param {number} p.notionalUsd Position notional value in USD
 * @param {number} p.fundingRatePerInterval Decimal rate per settlement (e.g. 0.0001 for 0.01%)
 * @param {number} p.holdingHours Total hours held
 * @param {number} [p.intervalHours=8] 8 for Binance/Bybit/OKX, 1 for Hyperliquid
 */
export function fundingDragUsd({
  notionalUsd,
  fundingRatePerInterval,
  holdingHours,
  intervalHours = 8,
}) {
  const intervals = Math.floor(holdingHours / intervalHours);
  const totalCostUsd = notionalUsd * fundingRatePerInterval * intervals;
  const annualizedPct = fundingRatePerInterval * (24 / intervalHours) * 365 * 100;
  return { intervals, totalCostUsd, annualizedPct };
}

/**
 * Risk-based position sizing with round-trip trading fees factored into the stop distance.
 */
export function positionSizeFromRisk({
  accountEquityUsd,
  riskPct,
  entryPrice,
  stopPrice,
  roundTripFeeRate = 0.001,
}) {
  const riskBudgetUsd = accountEquityUsd * (riskPct / 100);
  const priceDiffPct = Math.abs(entryPrice - stopPrice) / entryPrice;
  const effectiveStopPct = priceDiffPct + roundTripFeeRate;
  if (effectiveStopPct <= 0) throw new RangeError("stopPrice must differ from entryPrice");
  const notionalUsd = riskBudgetUsd / effectiveStopPct;
  const qty = notionalUsd / entryPrice;
  return { riskBudgetUsd, notionalUsd, qty, effectiveStopPct: effectiveStopPct * 100 };
}

/**
 * Breakeven win rate (%) given reward-to-risk ratio (R) and fee+funding drag as a fraction of 1R.
 */
export function feeAdjustedBreakevenWinRatePct({ rewardToRisk, frictionInR = 0 }) {
  if (rewardToRisk <= 0) throw new RangeError("rewardToRisk must be > 0");
  const netWin = rewardToRisk - frictionInR;
  const netLoss = 1 + frictionInR;
  if (netWin <= 0) return 100;
  return (netLoss / (netWin + netLoss)) * 100;
}

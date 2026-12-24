/**
 * Position sizing, fee-adjusted breakeven win rate, and Kelly optimal sizing.
 */

export function positionSizeFromRisk({
  accountEquityUsd,
  riskPct,
  entryPrice,
  stopPrice,
  roundTripFeeRate = 0.001,
  slippageRate = 0,
}) {
  if (!(accountEquityUsd > 0) || !(riskPct > 0) || !(entryPrice > 0) || !(stopPrice > 0)) {
    throw new RangeError("accountEquityUsd, riskPct, entryPrice, and stopPrice must be > 0");
  }
  const priceDiffPct = Math.abs(entryPrice - stopPrice) / entryPrice;
  if (priceDiffPct === 0) throw new RangeError("stopPrice must differ from entryPrice");

  const riskBudgetUsd = accountEquityUsd * (riskPct / 100);
  const effectiveStopPct = priceDiffPct + Math.max(0, roundTripFeeRate) + Math.max(0, slippageRate);
  const notionalUsd = riskBudgetUsd / effectiveStopPct;
  const qty = notionalUsd / entryPrice;
  const impliedLeverage = notionalUsd / accountEquityUsd;

  return {
    riskBudgetUsd,
    notionalUsd,
    qty,
    impliedLeverage,
    effectiveStopPct: effectiveStopPct * 100,
  };
}

export function feeAdjustedBreakevenWinRatePct({ rewardToRisk, frictionInR = 0 }) {
  if (!(rewardToRisk > 0)) throw new RangeError("rewardToRisk must be > 0");
  if (frictionInR < 0) throw new RangeError("frictionInR must be >= 0");
  const netWin = rewardToRisk - frictionInR;
  const netLoss = 1 + frictionInR;
  if (netWin <= 0) return 100;
  return (netLoss / (netWin + netLoss)) * 100;
}

/**
 * Full Kelly and Fractional (Half) Kelly optimal risk fraction given win rate [0..1] and payoff ratio.
 */
export function kellyCriterion({ winRate, payoffRatio }) {
  if (winRate < 0 || winRate > 1) throw new RangeError("winRate must be between 0 and 1");
  if (!(payoffRatio > 0)) throw new RangeError("payoffRatio must be > 0");
  const lossRate = 1 - winRate;
  const rawKelly = winRate - lossRate / payoffRatio;
  const fullKelly = Math.max(0, rawKelly);
  return {
    hasPositiveEdge: rawKelly > 0,
    expectancyPerR: winRate * payoffRatio - lossRate,
    fullKellyPct: fullKelly * 100,
    halfKellyPct: (fullKelly / 2) * 100,
    quarterKellyPct: (fullKelly / 4) * 100,
  };
}

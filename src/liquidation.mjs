/**
 * Perpetual futures liquidation engine:
 * - Single-tier isolated liquidation price
 * - Tiered maintenance margin (MMR + cumulative maintenance deduction)
 * - Multi-position shared cross-margin liquidation solver
 * - Portfolio market-shock stress testing (-5% / -10% / -20%)
 */

export const BINANCE_BTC_TIERS = Object.freeze([
  { maxNotional: 50_000, mmr: 0.004, cumDeduction: 0 },
  { maxNotional: 250_000, mmr: 0.005, cumDeduction: 50 },
  { maxNotional: 1_000_000, mmr: 0.01, cumDeduction: 1_300 },
  { maxNotional: 10_000_000, mmr: 0.025, cumDeduction: 16_300 },
  { maxNotional: Number.POSITIVE_INFINITY, mmr: 0.05, cumDeduction: 266_300 },
]);

export const BYBIT_BTC_TIERS = Object.freeze([
  { maxNotional: 2_000_000, mmr: 0.005, cumDeduction: 0 },
  { maxNotional: 4_000_000, mmr: 0.01, cumDeduction: 10_000 },
  { maxNotional: 10_000_000, mmr: 0.025, cumDeduction: 70_000 },
  { maxNotional: Number.POSITIVE_INFINITY, mmr: 0.05, cumDeduction: 320_000 },
]);

export const HYPERLIQUID_DEFAULT_TIERS = Object.freeze([
  { maxNotional: 1_000_000, mmr: 0.0125, cumDeduction: 0 },
  { maxNotional: 5_000_000, mmr: 0.025, cumDeduction: 12_500 },
  { maxNotional: Number.POSITIVE_INFINITY, mmr: 0.05, cumDeduction: 137_500 },
]);

export function isolatedLiquidationPrice({
  side,
  entryPrice,
  leverage,
  maintenanceMarginRate = 0.005,
  extraMarginUsd = 0,
  qty = 1,
}) {
  if (side !== "long" && side !== "short") throw new TypeError('side must be "long" or "short"');
  if (!(entryPrice > 0) || !(leverage > 0) || !(qty > 0)) {
    throw new RangeError("entryPrice, leverage, and qty must be > 0");
  }
  if (maintenanceMarginRate < 0 || maintenanceMarginRate >= 1) {
    throw new RangeError("maintenanceMarginRate must be in [0, 1)");
  }
  const extraPerUnit = extraMarginUsd / qty;
  if (side === "long") {
    const raw = (entryPrice * (1 - 1 / leverage) - extraPerUnit) / (1 - maintenanceMarginRate);
    return Math.max(0, raw);
  }
  const raw = (entryPrice * (1 + 1 / leverage) + extraPerUnit) / (1 + maintenanceMarginRate);
  return Math.max(0, raw);
}

export function lookupMaintenanceTier(notionalUsd, tiers = BINANCE_BTC_TIERS) {
  if (!(notionalUsd >= 0)) throw new RangeError("notionalUsd must be >= 0");
  for (const tier of tiers) {
    if (notionalUsd <= tier.maxNotional) return tier;
  }
  return tiers[tiers.length - 1];
}

export function tieredMaintenanceMarginUsd(notionalUsd, tiers = BINANCE_BTC_TIERS) {
  const tier = lookupMaintenanceTier(notionalUsd, tiers);
  return Math.max(0, notionalUsd * tier.mmr - (tier.cumDeduction ?? 0));
}

export function tieredIsolatedLiquidationPrice({
  side,
  entryPrice,
  qty,
  leverage,
  extraMarginUsd = 0,
  tiers = BINANCE_BTC_TIERS,
}) {
  if (side !== "long" && side !== "short") throw new TypeError('side must be "long" or "short"');
  if (!(entryPrice > 0) || !(qty > 0) || !(leverage > 0)) {
    throw new RangeError("entryPrice, qty, and leverage must be > 0");
  }
  const initialNotional = entryPrice * qty;
  const allocatedMargin = initialNotional / leverage + extraMarginUsd;
  const tier = lookupMaintenanceTier(initialNotional, tiers);
  const cum = tier.cumDeduction ?? 0;

  // At liquidation: allocatedMargin + PnL(P_liq) = qty * P_liq * mmr - cum
  let liqPrice;
  if (side === "long") {
    liqPrice = (entryPrice * qty - allocatedMargin - cum) / (qty * (1 - tier.mmr));
  } else {
    liqPrice = (entryPrice * qty + allocatedMargin + cum) / (qty * (1 + tier.mmr));
  }
  return Math.max(0, liqPrice);
}

/**
 * Multi-position shared cross-margin liquidation price for a target symbol,
 * holding other cross positions at their current mark prices.
 */
export function crossPortfolioLiquidationPrice({
  walletBalanceUsd,
  positions,
  targetCoin,
}) {
  if (!(walletBalanceUsd >= 0)) throw new RangeError("walletBalanceUsd must be >= 0");
  if (!Array.isArray(positions) || positions.length === 0) {
    throw new RangeError("positions must be a non-empty array");
  }
  const target = positions.find((p) => p.coin === targetCoin);
  if (!target) throw new RangeError(`targetCoin "${targetCoin}" not found in positions`);
  if (!(target.qty > 0) || !(target.entryPrice > 0)) {
    throw new RangeError("target position must have qty > 0 and entryPrice > 0");
  }

  let otherUnrealizedPnl = 0;
  let otherMaintMargin = 0;
  for (const p of positions) {
    if (p.coin === targetCoin) continue;
    const mark = p.markPrice ?? p.entryPrice;
    const mmr = p.mmr ?? 0.005;
    const pnl = p.side === "long" ? (mark - p.entryPrice) * p.qty : (p.entryPrice - mark) * p.qty;
    otherUnrealizedPnl += pnl;
    otherMaintMargin += mark * p.qty * mmr;
  }

  const effectiveEquityForTarget = walletBalanceUsd + otherUnrealizedPnl - otherMaintMargin;
  const mmr = target.mmr ?? 0.005;
  let liq;
  if (target.side === "long") {
    // effectiveEquityForTarget + (P - entry) * qty = P * qty * mmr
    liq = (target.entryPrice * target.qty - effectiveEquityForTarget) / (target.qty * (1 - mmr));
  } else {
    // effectiveEquityForTarget + (entry - P) * qty = P * qty * mmr
    liq = (target.entryPrice * target.qty + effectiveEquityForTarget) / (target.qty * (1 + mmr));
  }
  return liq > 0 ? liq : null;
}

export function distanceToLiquidationPct({ side, markPrice, liquidationPrice }) {
  if (!(markPrice > 0) || !(liquidationPrice > 0)) return null;
  return side === "long"
    ? ((markPrice - liquidationPrice) / markPrice) * 100
    : ((liquidationPrice - markPrice) / markPrice) * 100;
}

export function simulateMarketShock(positions, adverseShockPct) {
  if (!(adverseShockPct >= 0)) throw new RangeError("adverseShockPct must be >= 0");
  let liquidatedCount = 0;
  let additionalLossUsd = 0;
  let validNotionalCount = 0;
  const impactedCoins = [];

  for (const pos of positions) {
    const dist =
      typeof pos.distanceToLiqPct === "number"
        ? pos.distanceToLiqPct
        : pos.markPrice > 0 && pos.liquidationPrice > 0
          ? distanceToLiquidationPct(pos)
          : null;
    if (dist !== null && adverseShockPct > 0 && dist <= adverseShockPct) {
      liquidatedCount += 1;
      if (pos.coin) impactedCoins.push(pos.coin);
    }
    const qty = pos.size ?? pos.qty ?? 0;
    if (qty > 0 && pos.markPrice > 0) {
      additionalLossUsd += qty * pos.markPrice * (adverseShockPct / 100);
      validNotionalCount += 1;
    }
  }

  return {
    adverseShockPct,
    liquidatedCount,
    additionalLossUsd: validNotionalCount > 0 ? additionalLossUsd : null,
    impactedCoins,
  };
}

/**
 * Perpetual futures trade review, PnL/Target-ROI, DCA average entry, Risk-Reward,
 * and behavioral habit leak diagnostics (Binance / Bybit / OKX / Hyperliquid).
 */

export function futuresPnlAndTargetRoi({
  side,
  entryPrice,
  exitPrice,
  qty,
  leverage,
  entryFeeRate = 0.0005,
  exitFeeRate = 0.0005,
  targetRoiPct = null,
}) {
  if (side !== "long" && side !== "short") throw new TypeError('side must be "long" or "short"');
  if (!(entryPrice > 0) || !(exitPrice > 0) || !(qty > 0) || !(leverage > 0)) {
    throw new RangeError("entryPrice, exitPrice, qty, and leverage must be > 0");
  }
  const openNotional = entryPrice * qty;
  const closeNotional = exitPrice * qty;
  const initialMargin = openNotional / leverage;
  const grossPnl = side === "long" ? (exitPrice - entryPrice) * qty : (entryPrice - exitPrice) * qty;
  const totalFees = openNotional * entryFeeRate + closeNotional * exitFeeRate;
  const netPnl = grossPnl - totalFees;
  const marginRoiPct = (netPnl / initialMargin) * 100;

  let targetExitPrice = null;
  if (targetRoiPct !== null && Number.isFinite(targetRoiPct)) {
    const desiredNetPnl = initialMargin * (targetRoiPct / 100);
    if (side === "long") {
      // (P - entry)*qty - entry*qty*ef - P*qty*xf = desiredNetPnl
      const denom = qty * (1 - exitFeeRate);
      if (denom > 0) targetExitPrice = (desiredNetPnl + entryPrice * qty * (1 + entryFeeRate)) / denom;
    } else {
      // (entry - P)*qty - entry*qty*ef - P*qty*xf = desiredNetPnl
      const denom = qty * (1 + exitFeeRate);
      if (denom > 0) targetExitPrice = (entryPrice * qty * (1 - entryFeeRate) - desiredNetPnl) / denom;
    }
    if (targetExitPrice !== null && !(targetExitPrice > 0)) targetExitPrice = null;
  }

  return {
    openNotional,
    initialMargin,
    grossPnl,
    totalFees,
    netPnl,
    marginRoiPct,
    targetExitPrice,
  };
}

/**
 * Multi-tranche DCA / scale-in weighted average entry price and fee-adjusted breakeven exit.
 */
export function averageEntryAndScaleIn(entries, { side = "long", roundTripFeeRate = 0.001 } = {}) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new RangeError("entries must be a non-empty array of { price, qty }");
  }
  let totalQty = 0;
  let totalNotional = 0;
  for (const e of entries) {
    if (!(e?.price > 0) || !(e?.qty > 0)) throw new RangeError("Each entry needs price > 0 and qty > 0");
    totalQty += e.qty;
    totalNotional += e.price * e.qty;
  }
  const avgEntryPrice = totalNotional / totalQty;
  const breakevenExitPrice =
    side === "long"
      ? avgEntryPrice * (1 + roundTripFeeRate)
      : avgEntryPrice * (1 - roundTripFeeRate);
  return {
    trancheCount: entries.length,
    totalQty,
    totalNotional,
    avgEntryPrice,
    breakevenExitPrice,
  };
}

/**
 * Risk-to-reward profile for a planned trade setup.
 */
export function riskRewardProfile({ side, entryPrice, stopPrice, targetPrice, roundTripFeeRate = 0.001 }) {
  if (side !== "long" && side !== "short") throw new TypeError('side must be "long" or "short"');
  const riskDist = side === "long" ? entryPrice - stopPrice : stopPrice - entryPrice;
  const rewardDist = side === "long" ? targetPrice - entryPrice : entryPrice - targetPrice;
  if (!(riskDist > 0) || !(rewardDist > 0)) {
    throw new RangeError("Stop and target must be on the valid sides of entryPrice");
  }
  const grossR = rewardDist / riskDist;
  const feeDist = entryPrice * roundTripFeeRate;
  const netR = Math.max(0, (rewardDist - feeDist) / (riskDist + feeDist));
  const requiredWinRatePct = netR > 0 ? (1 / (1 + netR)) * 100 : 100;
  return {
    riskPct: (riskDist / entryPrice) * 100,
    rewardPct: (rewardDist / entryPrice) * 100,
    grossR,
    netR,
    requiredWinRatePct,
  };
}

/**
 * Behavioral trade-journal review diagnostics across closed roundtrip trades:
 * - Fee & funding drag vs gross PnL
 * - Revenge re-entry count & PnL (re-opening within revengeWindowMinutes after a losing close)
 * - Winner vs loser average hold-time asymmetry ("holding losers longer than winners")
 */
export function diagnoseTradeJournal(trades, { revengeWindowMinutes = 15 } = {}) {
  if (!Array.isArray(trades) || trades.length === 0) {
    return {
      tradeCount: 0,
      grossPnl: null,
      totalFees: null,
      netFunding: null,
      netPnl: null,
      frictionDragPctOfGross: null,
      revengeTradeCount: 0,
      revengeTradeNetPnl: 0,
      avgWinHoldMinutes: null,
      avgLossHoldMinutes: null,
      loserHoldToWinnerHoldRatio: null,
    };
  }

  const sorted = [...trades].sort((a, b) => (a.openTimeMs ?? 0) - (b.openTimeMs ?? 0));
  let grossPnl = 0;
  let totalFees = 0;
  let netFunding = 0;
  let revengeTradeCount = 0;
  let revengeTradeNetPnl = 0;
  let winHoldSum = 0;
  let winHoldCount = 0;
  let lossHoldSum = 0;
  let lossHoldCount = 0;

  let lastLossCloseMs = null;
  const windowMs = revengeWindowMinutes * 60_000;

  for (const t of sorted) {
    const gross = Number(t.grossPnl ?? 0);
    const fee = Math.abs(Number(t.fee ?? 0));
    const funding = Number(t.funding ?? 0);
    const net = gross - fee + funding;
    grossPnl += gross;
    totalFees += fee;
    netFunding += funding;

    if (
      lastLossCloseMs !== null &&
      typeof t.openTimeMs === "number" &&
      t.openTimeMs >= lastLossCloseMs &&
      t.openTimeMs - lastLossCloseMs <= windowMs
    ) {
      revengeTradeCount += 1;
      revengeTradeNetPnl += net;
    }

    if (typeof t.openTimeMs === "number" && typeof t.closeTimeMs === "number" && t.closeTimeMs >= t.openTimeMs) {
      const holdMin = (t.closeTimeMs - t.openTimeMs) / 60_000;
      if (net > 0) {
        winHoldSum += holdMin;
        winHoldCount += 1;
      } else if (net < 0) {
        lossHoldSum += holdMin;
        lossHoldCount += 1;
      }
    }

    if (net < 0 && typeof t.closeTimeMs === "number") {
      lastLossCloseMs = t.closeTimeMs;
    }
  }

  const netPnl = grossPnl - totalFees + netFunding;
  const netFriction = totalFees - netFunding;
  const frictionDragPctOfGross = grossPnl !== 0 ? (netFriction / Math.abs(grossPnl)) * 100 : null;
  const avgWinHoldMinutes = winHoldCount > 0 ? winHoldSum / winHoldCount : null;
  const avgLossHoldMinutes = lossHoldCount > 0 ? lossHoldSum / lossHoldCount : null;
  const loserHoldToWinnerHoldRatio =
    avgWinHoldMinutes !== null && avgWinHoldMinutes > 0 && avgLossHoldMinutes !== null
      ? avgLossHoldMinutes / avgWinHoldMinutes
      : null;

  return {
    tradeCount: sorted.length,
    grossPnl,
    totalFees,
    netFunding,
    netPnl,
    frictionDragPctOfGross,
    revengeTradeCount,
    revengeTradeNetPnl,
    avgWinHoldMinutes,
    avgLossHoldMinutes,
    loserHoldToWinnerHoldRatio,
  };
}

export const JOURNAL_CSV_HEADERS = Object.freeze([
  "TradeID",
  "Exchange",
  "Symbol",
  "Side",
  "MarginMode",
  "Leverage",
  "OpenTimeUTC",
  "CloseTimeUTC",
  "EntryPrice",
  "ExitPrice",
  "Qty",
  "GrossPnL_USD",
  "TradingFees_USD",
  "FundingFee_USD",
  "NetPnL_USD",
]);

export function generateJournalCsvTemplate() {
  return `${JOURNAL_CSV_HEADERS.join(",")}\n1,Binance,BTCUSDT,LONG,ISOLATED,10,2026-12-20T08:00:00Z,2026-12-20T16:30:00Z,98000,99200,0.5,600.00,-49.30,-4.90,545.80\n`;
}

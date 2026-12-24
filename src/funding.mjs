/**
 * Perpetual funding rate drag & settlement aggregation (1h Hyperliquid / 4h / 8h CEX).
 */

export function fundingDragUsd({
  notionalUsd,
  fundingRatePerInterval,
  holdingHours,
  intervalHours = 8,
  marginUsedUsd = null,
}) {
  if (!(notionalUsd >= 0) || !(holdingHours >= 0) || !(intervalHours > 0)) {
    throw new RangeError("notionalUsd >= 0, holdingHours >= 0, intervalHours > 0 required");
  }
  const intervals = Math.floor(holdingHours / intervalHours);
  const totalCostUsd = notionalUsd * fundingRatePerInterval * intervals;
  const annualizedPct = fundingRatePerInterval * (24 / intervalHours) * 365 * 100;
  const pctOfMargin =
    marginUsedUsd !== null && marginUsedUsd > 0 ? (totalCostUsd / marginUsedUsd) * 100 : null;
  return { intervals, totalCostUsd, annualizedPct, pctOfMargin };
}

/**
 * Aggregates an array of funding payment amounts (positive = received, negative = paid).
 */
export function summarizeFundingEvents(usdcDeltas) {
  if (!Array.isArray(usdcDeltas) || usdcDeltas.length === 0) {
    return {
      count: 0,
      totalReceivedUsd: null,
      totalPaidUsd: null,
      netFundingUsd: null,
    };
  }
  let received = 0;
  let paid = 0;
  let valid = 0;
  for (const raw of usdcDeltas) {
    const v = Number(raw);
    if (!Number.isFinite(v)) continue;
    valid += 1;
    if (v >= 0) received += v;
    else paid += Math.abs(v);
  }
  if (valid === 0) {
    return { count: 0, totalReceivedUsd: null, totalPaidUsd: null, netFundingUsd: null };
  }
  return {
    count: valid,
    totalReceivedUsd: received,
    totalPaidUsd: paid,
    netFundingUsd: received - paid,
  };
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  isolatedLiquidationPrice,
  distanceToLiquidationPct,
  fundingDragUsd,
  positionSizeFromRisk,
  feeAdjustedBreakevenWinRatePct,
} from "../src/index.mjs";

test("isolatedLiquidationPrice long & short", () => {
  const longLiq = isolatedLiquidationPrice({ side: "long", entryPrice: 100000, leverage: 10, maintenanceMarginRate: 0.005 });
  assert.equal(Math.round(longLiq), 90500);
  const shortLiq = isolatedLiquidationPrice({ side: "short", entryPrice: 100000, leverage: 10, maintenanceMarginRate: 0.005 });
  assert.equal(Math.round(shortLiq), 109500);
});

test("distanceToLiquidationPct", () => {
  const pct = distanceToLiquidationPct({ side: "long", markPrice: 100000, liquidationPrice: 90500 });
  assert.equal(Number(pct.toFixed(2)), 9.5);
});

test("fundingDragUsd 8h & 1h intervals", () => {
  const binance = fundingDragUsd({ notionalUsd: 100000, fundingRatePerInterval: 0.0001, holdingHours: 24, intervalHours: 8 });
  assert.equal(binance.intervals, 3);
  assert.equal(Number(binance.totalCostUsd.toFixed(2)), 30);
  assert.equal(Number(binance.annualizedPct.toFixed(2)), 10.95);
});

test("positionSizeFromRisk & feeAdjustedBreakevenWinRatePct", () => {
  const pos = positionSizeFromRisk({ accountEquityUsd: 10000, riskPct: 1, entryPrice: 100, stopPrice: 98, roundTripFeeRate: 0.001 });
  assert.equal(Number(pos.riskBudgetUsd.toFixed(2)), 100);
  assert.ok(pos.notionalUsd > 4700 && pos.notionalUsd < 4800);
  const wr = feeAdjustedBreakevenWinRatePct({ rewardToRisk: 2, frictionInR: 0.1 });
  assert.ok(wr > 36 && wr < 37);
});

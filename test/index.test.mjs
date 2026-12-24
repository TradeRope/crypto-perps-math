import test from "node:test";
import assert from "node:assert/strict";
import {
  BINANCE_BTC_TIERS,
  HYPERLIQUID_DEFAULT_TIERS,
  isolatedLiquidationPrice,
  lookupMaintenanceTier,
  tieredMaintenanceMarginUsd,
  tieredIsolatedLiquidationPrice,
  crossPortfolioLiquidationPrice,
  distanceToLiquidationPct,
  simulateMarketShock,
  fundingDragUsd,
  summarizeFundingEvents,
  positionSizeFromRisk,
  feeAdjustedBreakevenWinRatePct,
  kellyCriterion,
  summarizeTradeRoundtrips,
  estimateRiskOfRuinPct,
  normalizeHyperliquidAddress,
  fetchHyperliquidWalletAudit,
} from "../src/index.mjs";

test("1. isolatedLiquidationPrice long & short with MMR and extra margin", () => {
  const longLiq = isolatedLiquidationPrice({ side: "long", entryPrice: 100_000, leverage: 10, maintenanceMarginRate: 0.005 });
  assert.ok(Math.abs(longLiq - 90_452.26) < 1);
  const saferLong = isolatedLiquidationPrice({
    side: "long",
    entryPrice: 100_000,
    leverage: 10,
    maintenanceMarginRate: 0.005,
    extraMarginUsd: 5_000,
    qty: 1,
  });
  assert.ok(saferLong < longLiq);

  const shortLiq = isolatedLiquidationPrice({ side: "short", entryPrice: 100_000, leverage: 10, maintenanceMarginRate: 0.005 });
  assert.ok(Math.abs(shortLiq - 109_452.74) < 1);
});

test("2. tieredMaintenanceMarginUsd & tieredIsolatedLiquidationPrice across whale brackets", () => {
  const tier1 = lookupMaintenanceTier(40_000, BINANCE_BTC_TIERS);
  assert.equal(tier1.mmr, 0.004);
  const tier3 = lookupMaintenanceTier(600_000, BINANCE_BTC_TIERS);
  assert.equal(tier3.mmr, 0.01);
  assert.equal(tieredMaintenanceMarginUsd(600_000, BINANCE_BTC_TIERS), 600_000 * 0.01 - 1_300);

  const hlWhaleLiq = tieredIsolatedLiquidationPrice({
    side: "long",
    entryPrice: 100_000,
    qty: 30, // $3M notional -> tier 2 (2.5% MMR, $12,500 cum deduction)
    leverage: 10,
    tiers: HYPERLIQUID_DEFAULT_TIERS,
  });
  assert.ok(hlWhaleLiq > 91_000 && hlWhaleLiq < 93_000);
});

test("3. crossPortfolioLiquidationPrice multi-position shared collateral", () => {
  const liq = crossPortfolioLiquidationPrice({
    walletBalanceUsd: 25_000,
    targetCoin: "BTC",
    positions: [
      { coin: "BTC", side: "long", qty: 1, entryPrice: 100_000, markPrice: 100_000, mmr: 0.005 },
      { coin: "ETH", side: "long", qty: 10, entryPrice: 3_000, markPrice: 3_200, mmr: 0.005 }, // +$2,000 uPnL, $160 MM
    ],
  });
  // Effective equity for BTC = 25000 + 2000 - 160 = 26840 -> liq ~ (100000 - 26840) / 0.995 = 73527.64
  assert.ok(liq !== null && Math.abs(liq - 73_527.64) < 1);
});

test("4. distanceToLiquidationPct & simulateMarketShock (-5% / -10% / -20%)", () => {
  const positions = [
    { coin: "BTC", side: "long", size: 1, markPrice: 100_000, liquidationPrice: 96_000 }, // 4% buffer
    { coin: "ETH", side: "short", size: 10, markPrice: 3_000, liquidationPrice: 3_360 }, // 12% buffer
  ];
  assert.equal(distanceToLiquidationPct(positions[0]), 4);
  const shock5 = simulateMarketShock(positions, 5);
  assert.equal(shock5.liquidatedCount, 1);
  assert.deepEqual(shock5.impactedCoins, ["BTC"]);
  assert.equal(shock5.additionalLossUsd, 6_500);

  const shock15 = simulateMarketShock(positions, 15);
  assert.equal(shock15.liquidatedCount, 2);
});

test("5. fundingDragUsd (8h CEX & 1h Hyperliquid) & summarizeFundingEvents", () => {
  const hl = fundingDragUsd({
    notionalUsd: 100_000,
    fundingRatePerInterval: 0.00005, // 0.005% per 1h
    holdingHours: 48,
    intervalHours: 1,
    marginUsedUsd: 10_000,
  });
  assert.equal(hl.intervals, 48);
  assert.equal(Number(hl.totalCostUsd.toFixed(2)), 240);
  assert.equal(Number(hl.pctOfMargin.toFixed(2)), 2.4);

  const sum = summarizeFundingEvents([12.5, -4.5, -3.0, 5.0]);
  assert.equal(sum.count, 4);
  assert.equal(sum.totalReceivedUsd, 17.5);
  assert.equal(sum.totalPaidUsd, 7.5);
  assert.equal(sum.netFundingUsd, 10.0);
});

test("6. positionSizeFromRisk, feeAdjustedBreakevenWinRatePct & kellyCriterion", () => {
  const pos = positionSizeFromRisk({
    accountEquityUsd: 10_000,
    riskPct: 1,
    entryPrice: 100,
    stopPrice: 98,
    roundTripFeeRate: 0.001,
    slippageRate: 0.0005,
  });
  assert.equal(pos.riskBudgetUsd, 100);
  assert.ok(pos.impliedLeverage > 0.45 && pos.impliedLeverage < 0.48);

  const wr = feeAdjustedBreakevenWinRatePct({ rewardToRisk: 1.5, frictionInR: 0.1 });
  assert.ok(wr > 43.9 && wr < 44.1);

  const kelly = kellyCriterion({ winRate: 0.55, payoffRatio: 1.5 });
  assert.equal(kelly.hasPositiveEdge, true);
  assert.ok(Math.abs(kelly.fullKellyPct - 25) < 0.01);
  assert.ok(Math.abs(kelly.halfKellyPct - 12.5) < 0.01);

  const noEdge = kellyCriterion({ winRate: 0.3, payoffRatio: 1.2 });
  assert.equal(noEdge.hasPositiveEdge, false);
  assert.equal(noEdge.fullKellyPct, 0);
});

test("7. summarizeTradeRoundtrips (Sharpe, Sortino, MaxDD, Profit Factor) & estimateRiskOfRuinPct", () => {
  const stats = summarizeTradeRoundtrips([200, -100, 300, -150, 250, -80], { startingEquityUsd: 10_000 });
  assert.equal(stats.tradeCount, 6);
  assert.equal(stats.winCount, 3);
  assert.equal(stats.lossCount, 3);
  assert.equal(stats.winRatePct, 50);
  assert.equal(stats.totalNetPnl, 420);
  assert.ok(stats.profitFactor > 2.2);
  assert.equal(stats.maxDrawdownUsd, 150);
  assert.ok(stats.maxDrawdownPct > 1.4 && stats.maxDrawdownPct < 1.5);
  assert.ok(stats.sharpeRatio > 0.5);
  assert.ok(stats.sortinoRatio > 0.5);

  const ruinLow = estimateRiskOfRuinPct({ winRate: 0.55, payoffRatio: 1.5, riskPctPerTrade: 1 });
  const ruinHigh = estimateRiskOfRuinPct({ winRate: 0.55, payoffRatio: 1.5, riskPctPerTrade: 10 });
  assert.ok(ruinLow < ruinHigh);
  assert.equal(estimateRiskOfRuinPct({ winRate: 0.3, payoffRatio: 1.0, riskPctPerTrade: 2 }), 100);
});

test("8. Hyperliquid client: address validation, parent-vault fallback & 2000-fill window alignment", async () => {
  const parent = "0xdfc24b077bc1425ad1dea75bcb6f8158e10df303";
  const child = "0x010461c14e146ac35fe42271bdc1134ee31c703a";
  assert.equal(normalizeHyperliquidAddress(parent.toUpperCase()), parent);
  assert.equal(normalizeHyperliquidAddress("not-an-address"), null);

  const fundingStartSeen = [];
  const fakeFills = Array.from({ length: 2000 }, (_, i) => ({
    time: 1_798_000_000_000 + i * 1_000,
    closedPnl: i % 2 === 0 ? "5.0" : "-2.0",
    fee: "0.1",
    dir: "Close Long",
  }));

  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    let payload;
    if (body.type === "clearinghouseState" && body.user === parent) {
      payload = { marginSummary: { accountValue: "4180000", totalMarginUsed: "0" }, assetPositions: [] };
    } else if (body.type === "userFillsByTime" && body.user === parent) {
      payload = [];
    } else if (body.type === "userFunding" && body.user === parent) {
      payload = [];
    } else if (body.type === "vaultDetails" && body.vaultAddress === parent) {
      payload = { name: "HLP", relationship: { type: "parent", data: { childAddresses: [child] } } };
    } else if (body.type === "clearinghouseState" && body.user === child) {
      payload = {
        marginSummary: { accountValue: "3200000", totalMarginUsed: "140000" },
        assetPositions: [
          {
            position: {
              coin: "BTC",
              szi: "2",
              entryPx: "100000",
              positionValue: "200000",
              liquidationPx: "92000",
              unrealizedPnl: "0",
              leverage: { type: "cross", value: 10 },
            },
          },
        ],
      };
    } else if (body.type === "userFillsByTime" && body.user === child) {
      payload = fakeFills;
    } else if (body.type === "userFunding" && body.user === child) {
      fundingStartSeen.push(body.startTime);
      payload = [{ time: 1_798_000_500_000, delta: { usdc: "25.0" } }];
    }
    return { ok: true, status: 200, json: async () => payload };
  };

  const audit = await fetchHyperliquidWalletAudit(parent, { fetchImpl: mockFetch });
  assert.equal(audit.address, child);
  assert.equal(audit.resolvedFromParentVault.parentAddress, parent);
  assert.equal(audit.stats.isFillsTruncated, true);
  assert.equal(fundingStartSeen[0], 1_798_000_000_000);
  assert.equal(audit.shockTests.shock10Pct.liquidatedCount, 1);
});

import {
  futuresPnlAndTargetRoi,
  averageEntryAndScaleIn,
  riskRewardProfile,
  diagnoseTradeJournal,
  generateJournalCsvTemplate,
} from "../src/index.mjs";

test("9. futuresPnlAndTargetRoi, averageEntryAndScaleIn & riskRewardProfile", () => {
  const pnl = futuresPnlAndTargetRoi({
    side: "long",
    entryPrice: 100_000,
    exitPrice: 102_000,
    qty: 1,
    leverage: 10,
    targetRoiPct: 50,
  });
  assert.equal(pnl.grossPnl, 2_000);
  assert.ok(pnl.netPnl > 1_890 && pnl.netPnl < 1_900);
  assert.ok(pnl.targetExitPrice > 105_000);

  const dca = averageEntryAndScaleIn(
    [
      { price: 100_000, qty: 1 },
      { price: 94_000, qty: 2 },
    ],
    { side: "long", roundTripFeeRate: 0.001 },
  );
  assert.equal(dca.avgEntryPrice, 96_000);
  assert.equal(Number(dca.breakevenExitPrice.toFixed(2)), 96_096);

  const rr = riskRewardProfile({ side: "long", entryPrice: 100, stopPrice: 98, targetPrice: 106, roundTripFeeRate: 0.001 });
  assert.equal(rr.grossR, 3);
  assert.ok(rr.netR < 3 && rr.netR > 2.8);
});

test("10. diagnoseTradeJournal (revenge re-entry, hold-time asymmetry, fee+funding drag) & CSV template", () => {
  const t0 = 1_798_000_000_000;
  const diag = diagnoseTradeJournal([
    { openTimeMs: t0, closeTimeMs: t0 + 30 * 60_000, grossPnl: 200, fee: 10, funding: -5 }, // +185, 30m hold
    { openTimeMs: t0 + 60 * 60_000, closeTimeMs: t0 + 240 * 60_000, grossPnl: -150, fee: 12, funding: -8 }, // -170, 180m hold
    { openTimeMs: t0 + 245 * 60_000, closeTimeMs: t0 + 305 * 60_000, grossPnl: -80, fee: 10, funding: 0 }, // revenge 5m after loss!
  ]);
  assert.equal(diag.tradeCount, 3);
  assert.equal(diag.revengeTradeCount, 1);
  assert.equal(diag.revengeTradeNetPnl, -90);
  assert.equal(diag.avgWinHoldMinutes, 30);
  assert.equal(diag.avgLossHoldMinutes, 120);
  assert.equal(diag.loserHoldToWinnerHoldRatio, 4);

  const csv = generateJournalCsvTemplate();
  assert.ok(csv.startsWith("TradeID,Exchange,Symbol,Side,MarginMode"));
});

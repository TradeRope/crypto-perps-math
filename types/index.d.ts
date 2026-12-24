export type TradeSide = "long" | "short";

export interface MaintenanceMarginTier {
  readonly maxNotional: number;
  readonly mmr: number;
  readonly cumDeduction?: number;
}

export declare const BINANCE_BTC_TIERS: readonly MaintenanceMarginTier[];
export declare const BYBIT_BTC_TIERS: readonly MaintenanceMarginTier[];
export declare const HYPERLIQUID_DEFAULT_TIERS: readonly MaintenanceMarginTier[];

export declare function isolatedLiquidationPrice(params: {
  side: TradeSide;
  entryPrice: number;
  leverage: number;
  maintenanceMarginRate?: number;
  extraMarginUsd?: number;
  qty?: number;
}): number;

export declare function lookupMaintenanceTier(
  notionalUsd: number,
  tiers?: readonly MaintenanceMarginTier[],
): MaintenanceMarginTier;

export declare function tieredMaintenanceMarginUsd(
  notionalUsd: number,
  tiers?: readonly MaintenanceMarginTier[],
): number;

export declare function tieredIsolatedLiquidationPrice(params: {
  side: TradeSide;
  entryPrice: number;
  qty: number;
  leverage: number;
  extraMarginUsd?: number;
  tiers?: readonly MaintenanceMarginTier[];
}): number;

export interface CrossPositionInput {
  readonly coin: string;
  readonly side: TradeSide;
  readonly qty: number;
  readonly entryPrice: number;
  readonly markPrice?: number;
  readonly mmr?: number;
}

export declare function crossPortfolioLiquidationPrice(params: {
  walletBalanceUsd: number;
  positions: readonly CrossPositionInput[];
  targetCoin: string;
}): number | null;

export declare function distanceToLiquidationPct(params: {
  side: TradeSide;
  markPrice: number;
  liquidationPrice: number;
}): number | null;

export interface ShockSimulationResult {
  readonly adverseShockPct: number;
  readonly liquidatedCount: number;
  readonly additionalLossUsd: number | null;
  readonly impactedCoins: string[];
}

export declare function simulateMarketShock(
  positions: ReadonlyArray<{
    coin?: string;
    side?: TradeSide;
    size?: number;
    qty?: number;
    markPrice?: number | null;
    liquidationPrice?: number | null;
    distanceToLiqPct?: number | null;
  }>,
  adverseShockPct: number,
): ShockSimulationResult;

export declare function fundingDragUsd(params: {
  notionalUsd: number;
  fundingRatePerInterval: number;
  holdingHours: number;
  intervalHours?: number;
  marginUsedUsd?: number | null;
}): {
  intervals: number;
  totalCostUsd: number;
  annualizedPct: number;
  pctOfMargin: number | null;
};

export declare function summarizeFundingEvents(usdcDeltas: readonly number[]): {
  count: number;
  totalReceivedUsd: number | null;
  totalPaidUsd: number | null;
  netFundingUsd: number | null;
};

export declare function positionSizeFromRisk(params: {
  accountEquityUsd: number;
  riskPct: number;
  entryPrice: number;
  stopPrice: number;
  roundTripFeeRate?: number;
  slippageRate?: number;
}): {
  riskBudgetUsd: number;
  notionalUsd: number;
  qty: number;
  impliedLeverage: number;
  effectiveStopPct: number;
};

export declare function feeAdjustedBreakevenWinRatePct(params: {
  rewardToRisk: number;
  frictionInR?: number;
}): number;

export declare function kellyCriterion(params: {
  winRate: number;
  payoffRatio: number;
}): {
  hasPositiveEdge: boolean;
  expectancyPerR: number;
  fullKellyPct: number;
  halfKellyPct: number;
  quarterKellyPct: number;
};

export declare function summarizeTradeRoundtrips(
  netPnls: readonly number[],
  options?: { startingEquityUsd?: number | null; riskFreePerTrade?: number },
): {
  tradeCount: number;
  winCount: number;
  lossCount: number;
  winRatePct: number | null;
  avgWin: number | null;
  avgLoss: number | null;
  payoffRatio: number | null;
  profitFactor: number | null;
  expectancy: number | null;
  totalNetPnl: number | null;
  maxDrawdownUsd: number | null;
  maxDrawdownPct: number | null;
  sharpeRatio: number | null;
  sortinoRatio: number | null;
};

export declare function estimateRiskOfRuinPct(params: {
  winRate: number;
  payoffRatio: number;
  riskPctPerTrade: number;
}): number;

export declare function normalizeHyperliquidAddress(raw: string): string | null;
export declare function fetchHyperliquidWalletAudit(
  rawAddress: string,
  options?: { windowDays?: number; fetchImpl?: typeof fetch; apiUrl?: string },
): Promise<Record<string, unknown>>;

export declare function futuresPnlAndTargetRoi(params: {
  side: TradeSide;
  entryPrice: number;
  exitPrice: number;
  qty: number;
  leverage: number;
  entryFeeRate?: number;
  exitFeeRate?: number;
  targetRoiPct?: number | null;
}): {
  openNotional: number;
  initialMargin: number;
  grossPnl: number;
  totalFees: number;
  netPnl: number;
  marginRoiPct: number;
  targetExitPrice: number | null;
};

export declare function averageEntryAndScaleIn(
  entries: ReadonlyArray<{ price: number; qty: number }>,
  options?: { side?: TradeSide; roundTripFeeRate?: number },
): {
  trancheCount: number;
  totalQty: number;
  totalNotional: number;
  avgEntryPrice: number;
  breakevenExitPrice: number;
};

export declare function riskRewardProfile(params: {
  side: TradeSide;
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  roundTripFeeRate?: number;
}): {
  riskPct: number;
  rewardPct: number;
  grossR: number;
  netR: number;
  requiredWinRatePct: number;
};

export declare function diagnoseTradeJournal(
  trades: ReadonlyArray<{
    openTimeMs?: number;
    closeTimeMs?: number;
    grossPnl: number;
    fee?: number;
    funding?: number;
  }>,
  options?: { revengeWindowMinutes?: number },
): {
  tradeCount: number;
  grossPnl: number | null;
  totalFees: number | null;
  netFunding: number | null;
  netPnl: number | null;
  frictionDragPctOfGross: number | null;
  revengeTradeCount: number;
  revengeTradeNetPnl: number;
  avgWinHoldMinutes: number | null;
  avgLossHoldMinutes: number | null;
  loserHoldToWinnerHoldRatio: number | null;
};

export declare const JOURNAL_CSV_HEADERS: readonly string[];
export declare function generateJournalCsvTemplate(): string;

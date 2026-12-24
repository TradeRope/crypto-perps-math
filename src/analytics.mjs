/**
 * Quantitative roundtrip trade analytics:
 * Win rate, Payoff ratio, Profit factor, Expectancy, Max drawdown, Sharpe, Sortino, and Risk of Ruin.
 */

export function summarizeTradeRoundtrips(netPnls, { startingEquityUsd = null, riskFreePerTrade = 0 } = {}) {
  if (!Array.isArray(netPnls) || netPnls.length === 0) {
    return {
      tradeCount: 0,
      winCount: 0,
      lossCount: 0,
      winRatePct: null,
      avgWin: null,
      avgLoss: null,
      payoffRatio: null,
      profitFactor: null,
      expectancy: null,
      totalNetPnl: null,
      maxDrawdownUsd: null,
      maxDrawdownPct: null,
      sharpeRatio: null,
      sortinoRatio: null,
    };
  }

  const pnls = netPnls.map(Number).filter(Number.isFinite);
  const n = pnls.length;
  if (n === 0) return summarizeTradeRoundtrips([]);

  let winCount = 0;
  let lossCount = 0;
  let grossProfit = 0;
  let grossLossAbs = 0;
  let totalNetPnl = 0;

  let cumulative = startingEquityUsd !== null && startingEquityUsd > 0 ? startingEquityUsd : 0;
  let peak = cumulative;
  let maxDdUsd = 0;
  let maxDdPct = 0;

  for (const pnl of pnls) {
    totalNetPnl += pnl;
    if (pnl > 0) {
      winCount += 1;
      grossProfit += pnl;
    } else if (pnl < 0) {
      lossCount += 1;
      grossLossAbs += Math.abs(pnl);
    }

    cumulative += pnl;
    if (cumulative > peak) peak = cumulative;
    const dd = peak - cumulative;
    if (dd > maxDdUsd) maxDdUsd = dd;
    if (startingEquityUsd !== null && startingEquityUsd > 0 && peak > 0) {
      const pct = (dd / peak) * 100;
      if (pct > maxDdPct) maxDdPct = pct;
    }
  }

  const avgWin = winCount > 0 ? grossProfit / winCount : null;
  const avgLoss = lossCount > 0 ? grossLossAbs / lossCount : null;
  const payoffRatio = avgWin !== null && avgLoss !== null && avgLoss > 0 ? avgWin / avgLoss : null;
  const profitFactor = grossLossAbs > 0 ? grossProfit / grossLossAbs : null;
  const expectancy = totalNetPnl / n;

  let sharpeRatio = null;
  let sortinoRatio = null;
  if (n >= 2) {
    const excess = pnls.map((x) => x - riskFreePerTrade);
    const mean = excess.reduce((a, b) => a + b, 0) / n;
    const variance = excess.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1);
    const std = Math.sqrt(variance);
    if (std > 0) sharpeRatio = (mean / std) * Math.sqrt(n);

    const downsideSq = excess.reduce((acc, x) => (x < 0 ? acc + x ** 2 : acc), 0) / n;
    const downsideDev = Math.sqrt(downsideSq);
    if (downsideDev > 0) sortinoRatio = (mean / downsideDev) * Math.sqrt(n);
  }

  return {
    tradeCount: n,
    winCount,
    lossCount,
    winRatePct: winCount + lossCount > 0 ? (winCount / (winCount + lossCount)) * 100 : null,
    avgWin,
    avgLoss,
    payoffRatio,
    profitFactor,
    expectancy,
    totalNetPnl,
    maxDrawdownUsd: maxDdUsd,
    maxDrawdownPct: startingEquityUsd !== null && startingEquityUsd > 0 ? maxDdPct : null,
    sharpeRatio,
    sortinoRatio,
  };
}

/**
 * Classic risk-of-ruin upper bound approximation given winRate [0..1], payoffRatio, and capitalUnits (1 / riskFraction).
 */
export function estimateRiskOfRuinPct({ winRate, payoffRatio, riskPctPerTrade }) {
  if (winRate < 0 || winRate > 1) throw new RangeError("winRate must be in [0, 1]");
  if (!(payoffRatio > 0) || !(riskPctPerTrade > 0 && riskPctPerTrade <= 100)) {
    throw new RangeError("payoffRatio > 0 and 0 < riskPctPerTrade <= 100 required");
  }
  const lossRate = 1 - winRate;
  const edge = winRate * payoffRatio - lossRate;
  if (edge <= 0) return 100;

  // Approximate fixed-fractional ruin coefficient via moment-matched random walk
  const meanStep = edge;
  const secondMoment = winRate * payoffRatio ** 2 + lossRate;
  const variance = Math.max(1e-9, secondMoment - meanStep ** 2);
  const capitalUnits = 100 / riskPctPerTrade;
  const exponent = (-2 * meanStep * capitalUnits) / variance;
  return Math.min(100, Math.max(0, Math.exp(exponent) * 100));
}

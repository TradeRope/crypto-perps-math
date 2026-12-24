/**
 * Zero-dependency read-only Hyperliquid /info wallet audit client:
 * - Validates 0x address
 * - Auto-penetrates custody-only parent vaults (e.g. HLP) to active child strategy vaults
 * - Aligns userFunding window when userFillsByTime hits the 2,000-fill public cap
 * - Outputs open positions sorted by tightest liquidation distance + shock stress tests
 */

import { distanceToLiquidationPct, simulateMarketShock } from "./liquidation.mjs";

export const HYPERLIQUID_INFO_URL = "https://api.hyperliquid.xyz/info";
export const HYPERLIQUID_ADDRESS_RE = /^0[xX][a-fA-F0-9]{40}$/;

function toFinite(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function normalizeHyperliquidAddress(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return HYPERLIQUID_ADDRESS_RE.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function parseHyperliquidAuditSnapshot({
  address,
  clearinghouseState,
  fills = [],
  funding = [],
  resolvedFromParentVault = null,
}) {
  const summary = clearinghouseState?.marginSummary ?? clearinghouseState?.crossMarginSummary ?? null;
  const accountValue = toFinite(summary?.accountValue);
  const totalMarginUsed = toFinite(summary?.totalMarginUsed);

  const rawPositions = Array.isArray(clearinghouseState?.assetPositions)
    ? clearinghouseState.assetPositions
    : [];
  const positions = [];

  for (const item of rawPositions) {
    const p = item?.position;
    if (!p) continue;
    const coin = typeof p.coin === "string" ? p.coin.trim() : "";
    const szi = toFinite(p.szi);
    if (!coin || !szi) continue;
    const side = szi > 0 ? "long" : "short";
    const size = Math.abs(szi);
    const entryPrice = toFinite(p.entryPx);
    const posVal = toFinite(p.positionValue);
    const markPrice = posVal !== null && size > 0 ? Math.abs(posVal) / size : null;
    const liquidationPrice = toFinite(p.liquidationPx);
    const dist =
      markPrice > 0 && liquidationPrice > 0
        ? distanceToLiquidationPct({ side, markPrice, liquidationPrice })
        : null;
    positions.push({
      coin,
      side,
      size,
      leverage: toFinite(p.leverage?.value),
      marginMode: p.leverage?.type === "cross" || p.leverage?.type === "isolated" ? p.leverage.type : null,
      entryPrice,
      markPrice,
      liquidationPrice,
      distanceToLiqPct: dist,
      unrealizedPnl: toFinite(p.unrealizedPnl),
    });
  }

  positions.sort((a, b) => (a.distanceToLiqPct ?? Infinity) - (b.distanceToLiqPct ?? Infinity));

  let closedFillCount = 0;
  let grossPnl = 0;
  let totalFees = 0;
  let feeCount = 0;
  let minFillMs = Infinity;
  let maxFillMs = -Infinity;

  for (const f of fills) {
    const t = toFinite(f?.time);
    if (t !== null) {
      if (t < minFillMs) minFillMs = t;
      if (t > maxFillMs) maxFillMs = t;
    }
    const fee = toFinite(f?.fee);
    if (fee !== null) {
      totalFees += fee;
      feeCount += 1;
    }
    const closed = toFinite(f?.closedPnl);
    const dir = typeof f?.dir === "string" ? f.dir.toLowerCase() : "";
    if ((closed !== null && closed !== 0) || dir.startsWith("close") || dir.includes("liquidat")) {
      closedFillCount += 1;
      if (closed !== null) grossPnl += closed;
    }
  }

  let netFunding = 0;
  let fundingCount = 0;
  for (const ev of funding) {
    const usdc = toFinite(ev?.delta?.usdc);
    if (usdc !== null) {
      netFunding += usdc;
      fundingCount += 1;
    }
  }

  const isFillsTruncated = fills.length >= 2000;
  const effectiveSpanHours =
    Number.isFinite(minFillMs) && Number.isFinite(maxFillMs) && maxFillMs >= minFillMs
      ? (maxFillMs - minFillMs) / 3_600_000
      : null;

  const gross = closedFillCount > 0 ? grossPnl : null;
  const fees = feeCount > 0 ? totalFees : null;
  const fund = fundingCount > 0 ? netFunding : closedFillCount > 0 ? 0 : null;
  const netRealizedPnl = gross !== null ? gross - (fees ?? 0) + (fund ?? 0) : null;

  return {
    address,
    resolvedFromParentVault,
    overview: {
      accountValue,
      totalMarginUsed,
      openPositionCount: positions.length,
    },
    stats: {
      fillCount: fills.length,
      closedFillCount,
      isFillsTruncated,
      effectiveSpanHours,
      grossRealizedPnl: gross,
      totalFees: fees,
      netFunding: fund,
      netRealizedPnl,
    },
    positions,
    shockTests: {
      shock5Pct: simulateMarketShock(positions, 5),
      shock10Pct: simulateMarketShock(positions, 10),
      shock20Pct: simulateMarketShock(positions, 20),
    },
  };
}

export async function fetchHyperliquidWalletAudit(
  rawAddress,
  { windowDays = 30, fetchImpl = globalThis.fetch, apiUrl = HYPERLIQUID_INFO_URL } = {},
) {
  const address = normalizeHyperliquidAddress(rawAddress);
  if (!address) throw new TypeError(`Invalid Hyperliquid 0x address: ${rawAddress}`);
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation required");

  const postInfo = async (body) => {
    const res = await fetchImpl(apiUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Hyperliquid HTTP ${res.status}`);
    return res.json();
  };

  const nowMs = Date.now();
  const startTime = nowMs - windowDays * 86_400_000;

  const loadSingle = async (target) => {
    const [clearinghouseState, rawFills] = await Promise.all([
      postInfo({ type: "clearinghouseState", user: target }),
      postInfo({ type: "userFillsByTime", user: target, startTime }),
    ]);
    const fills = Array.isArray(rawFills) ? rawFills : [];
    let fundingStart = startTime;
    if (fills.length >= 2000) {
      let earliest = Infinity;
      for (const f of fills) {
        const t = toFinite(f?.time);
        if (t !== null && t < earliest) earliest = t;
      }
      if (Number.isFinite(earliest)) fundingStart = earliest;
    }
    const rawFunding = await postInfo({ type: "userFunding", user: target, startTime: fundingStart });
    return {
      clearinghouseState,
      fills,
      funding: Array.isArray(rawFunding) ? rawFunding : [],
    };
  };

  let target = address;
  let data = await loadSingle(target);
  let resolvedFromParentVault = null;

  const hasPositions = Array.isArray(data.clearinghouseState?.assetPositions) &&
    data.clearinghouseState.assetPositions.some((x) => toFinite(x?.position?.szi));

  if (!hasPositions && data.fills.length === 0) {
    const vault = await postInfo({ type: "vaultDetails", vaultAddress: address }).catch(() => null);
    const children =
      vault?.relationship?.type === "parent" && Array.isArray(vault?.relationship?.data?.childAddresses)
        ? vault.relationship.data.childAddresses
            .map(normalizeHyperliquidAddress)
            .filter(Boolean)
            .slice(0, 6)
        : [];
    for (const child of children) {
      const childData = await loadSingle(child);
      const childPos =
        Array.isArray(childData.clearinghouseState?.assetPositions) &&
        childData.clearinghouseState.assetPositions.some((x) => toFinite(x?.position?.szi));
      if (childPos || childData.fills.length > 0) {
        target = child;
        data = childData;
        resolvedFromParentVault = {
          parentAddress: address,
          parentName: typeof vault?.name === "string" ? vault.name : null,
          childAddress: child,
        };
        break;
      }
    }
  }

  return parseHyperliquidAuditSnapshot({
    address: target,
    ...data,
    resolvedFromParentVault,
  });
}

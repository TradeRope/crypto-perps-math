#!/usr/bin/env node
/**
 * Read-only CLI audit for any public Hyperliquid 0x wallet or vault.
 * Usage: node bin/hl-audit.mjs 0xdfc24b077bc1425ad1dea75bcb6f8158e10df303
 */
import { fetchHyperliquidWalletAudit } from "../src/hyperliquid.mjs";

const address = process.argv[2] || "0x010461c14e146ac35fe42271bdc1134ee31c703a";

const res = await fetchHyperliquidWalletAudit(address);
if (res.resolvedFromParentVault) {
  console.log(
    `[Parent Vault Resolved] ${res.resolvedFromParentVault.parentName ?? res.resolvedFromParentVault.parentAddress} -> ${res.address}`,
  );
}
console.log(
  `Wallet: ${res.address}\n` +
    `Equity: $${(res.overview.accountValue ?? 0).toFixed(2)} | Open Positions: ${res.overview.openPositionCount}\n` +
    `Fills: ${res.stats.fillCount} (${res.stats.closedFillCount} closed)` +
    (res.stats.isFillsTruncated && res.stats.effectiveSpanHours !== null
      ? ` [latest ~${res.stats.effectiveSpanHours.toFixed(1)}h cap]`
      : " [30d]") +
    `\nGross PnL: $${(res.stats.grossRealizedPnl ?? 0).toFixed(2)} | Fees: $${(res.stats.totalFees ?? 0).toFixed(2)} | Net Funding: $${(res.stats.netFunding ?? 0).toFixed(2)} | Net PnL: $${(res.stats.netRealizedPnl ?? 0).toFixed(2)}\n` +
    `Shock -10%: ${res.shockTests.shock10Pct.liquidatedCount} positions liquidated\n` +
    `Interactive Web Radar: https://traderope.com/tools/hyperliquid-wallet-audit`,
);

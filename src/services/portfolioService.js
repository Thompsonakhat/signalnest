import { getActiveWalletForUser } from "../repositories/wallets.js";
import { getPositionsForUser } from "../repositories/positions.js";
import { formatUsd } from "../lib/utils.js";
import { getWalletUsdBalance } from "./tradeService.js";

export async function getBalanceSummary(userId) {
  const wallet = await getActiveWalletForUser(userId);
  if (!wallet) return "No active wallet. Use /wallet first.";

  const positions = await getPositionsForUser(userId);
  const holdings = positions.slice(0, 5).map((p) => `${p.token}: ${p.netSize.toFixed(4)} | PnL ${formatUsd(p.unrealizedPnl)}`);

  return [
    `Wallet: ${wallet.address}`,
    `Cash balance: ${formatUsd(getWalletUsdBalance(userId))}`,
    holdings.length ? `Holdings:\n${holdings.join("\n")}` : "No open token holdings yet."
  ].join("\n");
}

export async function getPositionsSummary(userId) {
  const positions = await getPositionsForUser(userId);
  if (!positions.length) return "No open positions yet.";

  return positions.map((p) => {
    const value = p.netSize * p.lastKnownPrice;
    return `${p.token} | size ${p.netSize.toFixed(4)} | avg ${p.averageEntryPrice.toFixed(6)} | value ${formatUsd(value)} | uPnL ${formatUsd(p.unrealizedPnl)}`;
  }).join("\n");
}

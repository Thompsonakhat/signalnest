import { recordRiskEvent } from "../repositories/riskEvents.js";

export async function evaluateTradeRisk({ userId, settings, quote, usdAmount, walletBalanceUsd }) {
  const warnings = [];
  let blocked = false;
  let needsConfirmation = false;

  if (usdAmount > settings.maxBuyAmount) {
    warnings.push(`Over max buy ${settings.maxBuyAmount}`);
    blocked = true;
  }

  const pct = walletBalanceUsd > 0 ? (usdAmount / walletBalanceUsd) * 100 : 100;
  if (pct > settings.maxPercentPerTrade) {
    warnings.push(`Over max ${settings.maxPercentPerTrade}% per trade`);
    needsConfirmation = true;
  }

  if (quote.liquidityUsd < settings.lowLiquidityUsd) {
    warnings.push(`Low liquidity ${quote.liquidityUsd}`);
    needsConfirmation = true;
  }

  if (quote.risky) {
    warnings.push(`Risky token score ${quote.riskScore}`);
    needsConfirmation = true;
  }

  if (usdAmount >= settings.largeBuyThreshold) {
    warnings.push(`Big buy over ${settings.largeBuyThreshold}`);
    needsConfirmation = true;
  }

  await recordRiskEvent({
    userId,
    quote,
    usdAmount,
    warnings,
    blocked,
    needsConfirmation,
    acknowledged: false
  });

  return { warnings, blocked, needsConfirmation };
}

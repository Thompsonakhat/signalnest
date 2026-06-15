import { getCachedToken, upsertCachedToken } from "../repositories/tokenCache.js";

function pseudoNumber(seed, min, max) {
  let hash = 0;
  const s = String(seed || "");
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  const ratio = (hash % 10000) / 10000;
  return min + (max - min) * ratio;
}

export async function getTokenSnapshot(token) {
  const normalized = String(token || "").toUpperCase();
  const cached = await getCachedToken(normalized);
  const now = Date.now();
  if (cached?.updatedAt && now - new Date(cached.updatedAt).getTime() < 60_000) {
    return cached;
  }

  const price = Number(pseudoNumber(normalized, 0.0005, 200).toFixed(6));
  const liquidityUsd = Math.round(pseudoNumber(`${normalized}:liq`, 5000, 500000));
  const riskScore = Math.round(pseudoNumber(`${normalized}:risk`, 5, 95));
  const risky = riskScore >= 70;

  const snapshot = {
    token: normalized,
    symbol: normalized,
    decimals: 9,
    price,
    liquidityUsd,
    riskScore,
    risky,
    updatedAt: new Date()
  };

  await upsertCachedToken(snapshot);
  return snapshot;
}

export async function getQuote({ token, side, usdAmount, slippageBps }) {
  const snap = await getTokenSnapshot(token);
  const grossTokens = usdAmount / Math.max(snap.price, 0.000001);
  const slipFactor = 1 - Number(slippageBps || 0) / 10000;
  const tokenAmount = side === "buy" ? grossTokens * slipFactor : grossTokens;
  const expectedUsd = side === "sell" ? usdAmount * slipFactor : usdAmount;
  return {
    token: snap.symbol,
    side,
    price: snap.price,
    tokenAmount: Number(tokenAmount.toFixed(6)),
    expectedUsd: Number(expectedUsd.toFixed(2)),
    liquidityUsd: snap.liquidityUsd,
    risky: snap.risky,
    riskScore: snap.riskScore
  };
}

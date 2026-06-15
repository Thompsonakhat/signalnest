import { getDb } from "../lib/db.js";
import { clampNumber } from "../lib/utils.js";

const defaults = {
  buyAmount: 50,
  slippageBps: 500,
  maxBuyAmount: 250,
  priorityFee: 2,
  maxPercentPerTrade: 20,
  largeBuyThreshold: 100,
  lowLiquidityUsd: 25000,
  takeProfitPercent: 25,
  stopLossPercent: 10,
  autoSellEnabled: false
};

const fallback = new Map();

export async function getUserSettings(userId) {
  const db = await getDb();
  if (!db) {
    return { ...defaults, ...(fallback.get(userId) || {}) };
  }

  const row = await db.collection("settings").findOne({ userId });
  if (!row) {
    await db.collection("settings").updateOne(
      { userId },
      {
        $setOnInsert: { createdAt: new Date() },
        $set: { ...defaults, userId, updatedAt: new Date() }
      },
      { upsert: true }
    );
    return { ...defaults };
  }
  return { ...defaults, ...row };
}

export async function adjustUserSetting(userId, changes) {
  const current = await getUserSettings(userId);
  const next = {
    ...current,
    buyAmount: clampNumber(current.buyAmount + Number(changes.buyAmountDelta || 0), 5, 100000),
    slippageBps: clampNumber(current.slippageBps + Number(changes.slippageDeltaBps || 0), 50, 5000),
    takeProfitPercent: changes.toggleTp ? (current.takeProfitPercent ? 0 : 25) : current.takeProfitPercent,
    stopLossPercent: changes.toggleSl ? (current.stopLossPercent ? 0 : 10) : current.stopLossPercent,
    autoSellEnabled: !!((changes.toggleTp || changes.toggleSl) ? !(current.autoSellEnabled) : current.autoSellEnabled)
  };

  if (!next.takeProfitPercent) next.takeProfitPercent = 0;
  if (!next.stopLossPercent) next.stopLossPercent = 0;

  const db = await getDb();
  if (!db) {
    fallback.set(userId, next);
    return next;
  }

  const mutable = { ...next, userId, updatedAt: new Date() };
  delete mutable._id;
  delete mutable.createdAt;

  await db.collection("settings").updateOne(
    { userId },
    {
      $setOnInsert: { },
      $set: mutable
    },
    { upsert: true }
  );

  return next;
}

import { getDb } from "../lib/db.js";

const fallback = new Map();

function key(userId, token) {
  return `${userId}:${String(token).toUpperCase()}`;
}

export async function getPositionsForUser(userId) {
  const db = await getDb();
  if (!db) {
    return Array.from(fallback.values()).filter((p) => p.userId === userId && p.netSize > 0);
  }
  return db.collection("positions").find({ userId, netSize: { $gt: 0 } }).sort({ updatedAt: -1 }).toArray();
}

export async function getPosition(userId, token) {
  const db = await getDb();
  if (!db) return fallback.get(key(userId, token)) || null;
  return db.collection("positions").findOne({ userId, token: String(token).toUpperCase() });
}

export async function applyFill({ userId, token, side, tokenAmount, usdAmount, price }) {
  const current = (await getPosition(userId, token)) || {
    userId,
    token: String(token).toUpperCase(),
    totalBoughtAmount: 0,
    totalSoldAmount: 0,
    netSize: 0,
    costBasis: 0,
    averageEntryPrice: 0,
    realizedPnl: 0,
    lastKnownPrice: price,
    unrealizedPnl: 0
  };

  if (side === "buy") {
    current.totalBoughtAmount += tokenAmount;
    current.netSize += tokenAmount;
    current.costBasis += usdAmount;
    current.averageEntryPrice = current.netSize > 0 ? current.costBasis / current.netSize : 0;
  } else {
    const soldUsdBasis = current.averageEntryPrice * tokenAmount;
    current.totalSoldAmount += tokenAmount;
    current.netSize = Math.max(0, current.netSize - tokenAmount);
    current.costBasis = Math.max(0, current.costBasis - soldUsdBasis);
    current.realizedPnl += (usdAmount - soldUsdBasis);
  }

  current.lastKnownPrice = price;
  current.unrealizedPnl = (current.lastKnownPrice - current.averageEntryPrice) * current.netSize;
  current.updatedAt = new Date();

  const db = await getDb();
  if (!db) {
    fallback.set(key(userId, token), current);
    return current;
  }

  const mutable = { ...current, userId, token: String(token).toUpperCase() };
  delete mutable._id;
  delete mutable.createdAt;

  await db.collection("positions").updateOne(
    { userId, token: String(token).toUpperCase() },
    {
      $setOnInsert: { createdAt: new Date() },
      $set: { ...mutable, updatedAt: new Date() }
    },
    { upsert: true }
  );

  return current;
}

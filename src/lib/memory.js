import { getDb } from "./db.js";

const COL = "memory_messages";
const memoryFallback = new Map();

function keyOf(platform, userId, chatId) {
  return `${platform}:${userId || ""}:${chatId || ""}`;
}

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

export async function addTurn({ mongoUri, platform, userId, chatId, role, text }) {
  const db = await getDb();
  const doc = {
    platform,
    userId: String(userId || ""),
    chatId: String(chatId || ""),
    role,
    text: String(text || "").slice(0, 4000),
    ts: new Date()
  };

  if (!db) {
    const key = keyOf(platform, userId, chatId);
    const arr = memoryFallback.get(key) || [];
    arr.push({ role: doc.role, text: doc.text, ts: doc.ts });
    memoryFallback.set(key, arr.slice(-20));
    return;
  }

  try {
    await db.collection(COL).insertOne(doc);
  } catch (err) {
    console.error("[db] write_failed", { collection: COL, operation: "insertOne", err: safeErr(err) });
  }
}

export async function getRecentTurns({ mongoUri, platform, userId, chatId, limit = 14 }) {
  const db = await getDb();
  if (!db) {
    return (memoryFallback.get(keyOf(platform, userId, chatId)) || []).slice(-limit).map((r) => ({ role: r.role, text: r.text }));
  }

  try {
    const rows = await db.collection(COL).find({
      platform,
      userId: String(userId || ""),
      chatId: String(chatId || "")
    }).sort({ ts: -1 }).limit(limit).toArray();
    return rows.reverse().map((r) => ({ role: r.role, text: r.text }));
  } catch (err) {
    console.error("[db] read_failed", { collection: COL, operation: "find", err: safeErr(err) });
    return [];
  }
}

export async function clearUserMemory({ mongoUri, platform, userId, chatId }) {
  const db = await getDb();
  if (!db) {
    memoryFallback.delete(keyOf(platform, userId, chatId));
    return;
  }

  try {
    await db.collection(COL).deleteMany({
      platform,
      userId: String(userId || ""),
      chatId: String(chatId || "")
    });
  } catch (err) {
    console.error("[db] delete_failed", { collection: COL, operation: "deleteMany", err: safeErr(err) });
  }
}

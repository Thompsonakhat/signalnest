import { MongoClient } from "mongodb";
import { cfg } from "./config.js";

let client = null;
let db = null;
let warnedNoDb = false;

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

export async function getDb() {
  if (db) return db;
  if (!cfg.MONGODB_URI) {
    if (!warnedNoDb) {
      warnedNoDb = true;
      console.warn("[db] mongodb_missing_using_fallbacks");
    }
    return null;
  }

  try {
    client = new MongoClient(cfg.MONGODB_URI, { maxPoolSize: 10, ignoreUndefined: true });
    await client.connect();
    db = client.db();
    console.log("[db] connected", { mongoSet: true });
    await ensureIndexes(db);
    return db;
  } catch (err) {
    console.error("[db] connect_failed", { err: safeErr(err) });
    return null;
  }
}

async function ensureIndexes(db) {
  try {
    await db.collection("memory_messages").createIndex({ platform: 1, userId: 1, chatId: 1, ts: -1 });
    await db.collection("users").createIndex({ telegramId: 1 }, { unique: true });
    await db.collection("wallets").createIndex({ userId: 1, isActive: 1 });
    await db.collection("settings").createIndex({ userId: 1 }, { unique: true });
    await db.collection("positions").createIndex({ userId: 1, token: 1 }, { unique: true });
    await db.collection("sniperJobs").createIndex({ userId: 1, status: 1, updatedAt: -1 });
    await db.collection("orders").createIndex({ userId: 1, createdAt: -1 });
    await db.collection("transactions").createIndex({ orderId: 1 });
    await db.collection("riskEvents").createIndex({ userId: 1, createdAt: -1 });
    await db.collection("tokenCache").createIndex({ token: 1 }, { unique: true });
  } catch (err) {
    console.error("[db] ensure_indexes_failed", { err: safeErr(err) });
  }
}

export async function closeDb() {
  if (client) {
    await client.close();
  }
}

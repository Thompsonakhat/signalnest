import { getDb } from "../lib/db.js";

const fallback = new Map();

export async function getCachedToken(token) {
  const db = await getDb();
  if (!db) return fallback.get(String(token).toUpperCase()) || null;
  return db.collection("tokenCache").findOne({ token: String(token).toUpperCase() });
}

export async function upsertCachedToken(doc) {
  const token = String(doc.token || "").toUpperCase();
  const db = await getDb();
  if (!db) {
    fallback.set(token, { ...doc, token, updatedAt: new Date(), createdAt: fallback.get(token)?.createdAt || new Date() });
    return fallback.get(token);
  }

  const mutable = { ...doc, token, updatedAt: new Date() };
  delete mutable._id;
  delete mutable.createdAt;

  await db.collection("tokenCache").updateOne(
    { token },
    {
      $setOnInsert: { createdAt: new Date() },
      $set: mutable
    },
    { upsert: true }
  );
  return db.collection("tokenCache").findOne({ token });
}

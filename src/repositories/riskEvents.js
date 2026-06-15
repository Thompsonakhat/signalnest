import { getDb } from "../lib/db.js";

const fallback = [];

export async function recordRiskEvent(doc) {
  const row = {
    ...doc,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    fallback.push(row);
    return row;
  }

  await db.collection("riskEvents").insertOne(row);
  return row;
}

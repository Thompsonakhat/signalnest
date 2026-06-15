import { getDb } from "../lib/db.js";
import { randomId } from "../lib/utils.js";

const fallback = new Map();

export async function createTransaction(doc) {
  const row = {
    _id: randomId("tx"),
    ...doc,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    fallback.set(row._id, row);
    return row;
  }
  await db.collection("transactions").insertOne(row);
  return row;
}

export async function listPendingTransactions() {
  const db = await getDb();
  if (!db) return Array.from(fallback.values()).filter((t) => t.status === "pending");
  return db.collection("transactions").find({ status: "pending" }).toArray();
}

export async function updateTransaction(id, fields) {
  const db = await getDb();
  if (!db) {
    const current = fallback.get(id);
    if (!current) return null;
    const next = { ...current, ...fields, updatedAt: new Date() };
    delete next.createdAt;
    fallback.set(id, next);
    return next;
  }

  const mutable = { ...fields };
  delete mutable._id;
  delete mutable.createdAt;

  await db.collection("transactions").updateOne(
    { _id: id },
    {
      $set: { ...mutable, updatedAt: new Date() }
    }
  );
  return db.collection("transactions").findOne({ _id: id });
}

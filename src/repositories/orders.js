import { getDb } from "../lib/db.js";
import { randomId } from "../lib/utils.js";

const fallback = new Map();

export async function createOrder(doc) {
  const row = {
    _id: randomId("order"),
    ...doc,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    fallback.set(row._id, row);
    return row;
  }

  await db.collection("orders").insertOne(row);
  return row;
}

export async function getOrder(id) {
  const db = await getDb();
  if (!db) return fallback.get(id) || null;
  return db.collection("orders").findOne({ _id: id });
}

export async function updateOrder(id, fields) {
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

  await db.collection("orders").updateOne(
    { _id: id },
    {
      $set: { ...mutable, updatedAt: new Date() }
    }
  );
  return db.collection("orders").findOne({ _id: id });
}

export async function listPendingOrders() {
  const db = await getDb();
  if (!db) return Array.from(fallback.values()).filter((o) => o.status === "submitted");
  return db.collection("orders").find({ status: "submitted" }).toArray();
}

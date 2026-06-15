import { getDb } from "../lib/db.js";
import { randomId } from "../lib/utils.js";

const fallback = new Map();

export async function createSniperJob(doc) {
  const row = {
    _id: randomId("snipe"),
    ...doc,
    status: doc.status || "active",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastEvaluationAt: null
  };

  const db = await getDb();
  if (!db) {
    const list = fallback.get(doc.userId) || [];
    list.unshift(row);
    fallback.set(doc.userId, list);
    return row;
  }

  await db.collection("sniperJobs").insertOne(row);
  return row;
}

export async function listSniperJobs(userId) {
  const db = await getDb();
  if (!db) return fallback.get(userId) || [];
  return db.collection("sniperJobs").find({ userId }).sort({ updatedAt: -1 }).toArray();
}

export async function listActiveSniperJobs() {
  const db = await getDb();
  if (!db) {
    return Array.from(fallback.values()).flat().filter((j) => j.status === "active");
  }
  return db.collection("sniperJobs").find({ status: "active" }).toArray();
}

export async function toggleSniperJob(userId, id) {
  const jobs = await listSniperJobs(userId);
  const job = jobs.find((j) => String(j._id) === String(id));
  if (!job) return null;
  const nextStatus = job.status === "active" ? "paused" : "active";

  const db = await getDb();
  if (!db) {
    const next = jobs.map((j) => String(j._id) === String(id) ? { ...j, status: nextStatus, updatedAt: new Date() } : j);
    fallback.set(userId, next);
    return next.find((j) => String(j._id) === String(id)) || null;
  }

  await db.collection("sniperJobs").updateOne(
    { _id: id, userId },
    {
      $set: { status: nextStatus, updatedAt: new Date() }
    }
  );
  return db.collection("sniperJobs").findOne({ _id: id, userId });
}

export async function touchSniperJob(id, fields = {}) {
  const db = await getDb();
  if (!db) return;
  const mutable = { ...fields };
  delete mutable._id;
  delete mutable.createdAt;
  await db.collection("sniperJobs").updateOne(
    { _id: id },
    {
      $set: { ...mutable, updatedAt: new Date(), lastEvaluationAt: new Date() }
    }
  );
}

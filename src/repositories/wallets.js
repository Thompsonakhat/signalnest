import { getDb } from "../lib/db.js";
import { encryptSecret } from "../lib/crypto.js";
import { randomId } from "../lib/utils.js";

const fallback = new Map();

function fakeAddress(seed) {
  const raw = Buffer.from(String(seed)).toString("hex").slice(0, 32);
  return `0x${raw.padEnd(32, "0")}`;
}

export async function listWalletsForUser(userId) {
  const db = await getDb();
  if (!db) return fallback.get(userId) || [];
  return db.collection("wallets").find({ userId }).sort({ createdAt: -1 }).toArray();
}

export async function getActiveWalletForUser(userId) {
  const db = await getDb();
  if (!db) return (fallback.get(userId) || []).find((w) => w.isActive) || null;
  return db.collection("wallets").findOne({ userId, isActive: true });
}

async function deactivateAll(db, userId) {
  if (!db) return;
  await db.collection("wallets").updateMany(
    { userId, isActive: true },
    {
      $set: { isActive: false, updatedAt: new Date() }
    }
  );
}

export async function createWalletForUser(userId) {
  const wallet = {
    _id: randomId("wallet"),
    userId,
    type: "created",
    address: fakeAddress(`${userId}-${Date.now()}`),
    label: "Created wallet",
    encryptedSecret: "",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastUsedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    const list = (fallback.get(userId) || []).map((w) => ({ ...w, isActive: false }));
    list.unshift(wallet);
    fallback.set(userId, list);
    return wallet;
  }

  await deactivateAll(db, userId);
  await db.collection("wallets").insertOne(wallet);
  return wallet;
}

export async function importWalletForUser(userId, secret) {
  const wallet = {
    _id: randomId("wallet"),
    userId,
    type: "imported",
    address: fakeAddress(`import-${userId}-${Date.now()}`),
    label: "Imported wallet",
    encryptedSecret: encryptSecret(secret),
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastUsedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    const list = (fallback.get(userId) || []).map((w) => ({ ...w, isActive: false }));
    list.unshift(wallet);
    fallback.set(userId, list);
    return wallet;
  }

  await deactivateAll(db, userId);
  await db.collection("wallets").insertOne(wallet);
  return wallet;
}

export async function connectWalletForUser(userId, address) {
  const wallet = {
    _id: randomId("wallet"),
    userId,
    type: "connected",
    address: fakeAddress(address),
    label: "Connected wallet",
    encryptedSecret: "",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastUsedAt: new Date()
  };

  const db = await getDb();
  if (!db) {
    const list = (fallback.get(userId) || []).map((w) => ({ ...w, isActive: false }));
    list.unshift(wallet);
    fallback.set(userId, list);
    return wallet;
  }

  await deactivateAll(db, userId);
  await db.collection("wallets").insertOne(wallet);
  return wallet;
}

export async function switchWalletForUser(userId, walletId) {
  const db = await getDb();
  if (!db) {
    const list = (fallback.get(userId) || []).map((w) => ({ ...w, isActive: w._id === walletId }));
    fallback.set(userId, list);
    return list.find((w) => w._id === walletId) || null;
  }

  await db.collection("wallets").updateMany(
    { userId },
    { $set: { isActive: false, updatedAt: new Date() } }
  );
  await db.collection("wallets").updateOne(
    { _id: walletId, userId },
    { $set: { isActive: true, updatedAt: new Date(), lastUsedAt: new Date() } }
  );
  return db.collection("wallets").findOne({ _id: walletId, userId });
}

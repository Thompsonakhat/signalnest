import { getDb } from "../lib/db.js";

const fallbackUsers = new Map();

export async function upsertUser({ telegramId, username, firstName, chatId, defaultChain }) {
  const db = await getDb();
  const doc = {
    telegramId,
    username,
    firstName,
    chatId,
    defaultChain,
    updatedAt: new Date()
  };

  if (!db) {
    fallbackUsers.set(telegramId, { ...fallbackUsers.get(telegramId), ...doc, createdAt: fallbackUsers.get(telegramId)?.createdAt || new Date() });
    return fallbackUsers.get(telegramId);
  }

  await db.collection("users").updateOne(
    { telegramId },
    {
      $setOnInsert: { createdAt: new Date() },
      $set: { ...doc }
    },
    { upsert: true }
  );

  return db.collection("users").findOne({ telegramId });
}

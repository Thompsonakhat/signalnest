import { addTurn, getRecentTurns } from "../lib/memory.js";
import { aiSmartChat } from "../lib/ai.js";
import { BOT_PROFILE } from "../lib/botProfile.js";

const chatLocks = new Map();
let globalInflight = 0;
const GLOBAL_CAP = 1;

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

function shouldHandleGroupMessage(ctx) {
  const raw = ctx.message?.text || "";
  const chatType = ctx.chat?.type || "private";
  if (chatType === "private") return true;

  const botUsername = ctx.me?.username || ctx.botInfo?.username || "";
  const replyTo = ctx.message?.reply_to_message;
  const isReplyToBot = !!replyTo?.from?.is_bot && String(replyTo?.from?.username || "").toLowerCase() === String(botUsername || "").toLowerCase();
  const ents = Array.isArray(ctx.message?.entities) ? ctx.message.entities : [];
  const isMentioned = !!botUsername && ents.some((e) => e?.type === "mention" && raw.slice(e.offset, e.offset + e.length).toLowerCase() === `@${String(botUsername).toLowerCase()}`);
  return isReplyToBot || isMentioned;
}

function stripMention(ctx, text) {
  const botUsername = ctx.me?.username || ctx.botInfo?.username || "";
  if (!botUsername) return text.trim();
  const re = new RegExp(`@${botUsername}\\b`, "ig");
  return String(text || "").replace(re, "").trim();
}

export function registerAgent(bot, cfg) {
  bot.on("message:text", async (ctx, next) => {
    const raw = ctx.message?.text || "";
    if (raw.startsWith("/")) return next();
    if (!shouldHandleGroupMessage(ctx)) return next();

    const userId = String(ctx.from?.id || "");
    const chatId = String(ctx.chat?.id || "");
    const prompt = stripMention(ctx, raw);
    if (!prompt) return next();

    const lockKey = chatId || userId;
    if (chatLocks.has(lockKey)) {
      await ctx.reply("I’m working on your last request…");
      return;
    }
    if (globalInflight >= GLOBAL_CAP) {
      await ctx.reply("Busy, try again in a moment.");
      return;
    }

    chatLocks.set(lockKey, true);
    globalInflight += 1;

    try {
      await addTurn({
        mongoUri: cfg.MONGODB_URI,
        platform: "telegram",
        userId,
        chatId,
        role: "user",
        text: prompt
      });

      const recent = await getRecentTurns({
        mongoUri: cfg.MONGODB_URI,
        platform: "telegram",
        userId,
        chatId,
        limit: 12
      });

      const historyText = recent.map((m) => `${m.role}: ${String(m.text || "").slice(0, 400)}`).join("\n").slice(0, 3000);
      const system = `${BOT_PROFILE}\n\nRecent memory:\n${historyText}`;

      console.log("[ai] chat_start", { platform: "telegram", feature: "agent", chatId });
      const res = await aiSmartChat(cfg, prompt, {
        system,
        retries: Number(cfg.AI_MAX_RETRIES || 2),
        meta: { platform: "telegram", feature: "agent", chatId, userId }
      });

      if (!res?.ok) {
        console.error("[ai] chat_fail", { platform: "telegram", feature: "agent", chatId, err: safeErr(res?.error || res) });
        await ctx.reply("I can help with this bot’s wallet, trade, and snipe flows. Try /help.");
        return;
      }

      const content = res?.json?.output?.content || "";
      console.log("[ai] chat_success", { platform: "telegram", feature: "agent", chatId });

      const reply = String(content || "").trim() || "I can help with wallet setup, trading, snipes, and settings. Try /help.";
      await addTurn({
        mongoUri: cfg.MONGODB_URI,
        platform: "telegram",
        userId,
        chatId,
        role: "assistant",
        text: reply
      });
      await ctx.reply(reply);
    } catch (err) {
      console.error("[agent] failure", { err: safeErr(err), chatId });
      await ctx.reply("Something went wrong. Try again in a moment.");
    } finally {
      chatLocks.delete(lockKey);
      globalInflight = Math.max(0, globalInflight - 1);
    }
  });
}

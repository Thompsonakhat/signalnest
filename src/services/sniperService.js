import { InlineKeyboard } from "grammy";
import { getUserSettings } from "../repositories/settings.js";
import { createSniperJob as saveSniperJob, listSniperJobs, toggleSniperJob, touchSniperJob } from "../repositories/sniperJobs.js";
import { getQuote } from "./marketDataService.js";
import { previewBuy } from "./tradeService.js";

export async function createSnipePreview({ userId, chatId, token }) {
  const settings = await getUserSettings(userId);
  return {
    text: [
      `Arm snipe for ${String(token).toUpperCase()}`,
      `Amount: ${settings.buyAmount}`,
      `Slippage: ${settings.slippageBps / 100}%`,
      `Max buy: ${settings.maxBuyAmount}`,
      `Priority fee: ${settings.priorityFee}`,
      `Auto-sell TP/SL: ${settings.takeProfitPercent || "off"}/${settings.stopLossPercent || "off"}`
    ].join("\n"),
    keyboard: new InlineKeyboard().text("Arm", `snipe:create:${String(token).toUpperCase()}`).text("Cancel", "menu:home")
  };
}

export async function createSnipeJob({ userId, chatId, token, previewOnly = false }) {
  if (previewOnly) return createSnipePreview({ userId, chatId, token });
  const settings = await getUserSettings(userId);
  const quote = await getQuote({ token, side: "buy", usdAmount: settings.buyAmount, slippageBps: settings.slippageBps });
  const row = await saveSniperJob({
    userId,
    chatId,
    token: String(token).toUpperCase(),
    amount: settings.buyAmount,
    slippageBps: settings.slippageBps,
    maxBuy: settings.maxBuyAmount,
    priorityFee: settings.priorityFee,
    takeProfitPercent: settings.takeProfitPercent,
    stopLossPercent: settings.stopLossPercent,
    autoSellEnabled: settings.autoSellEnabled,
    status: "active",
    lastEvaluationMeta: { liquidityUsd: quote.liquidityUsd, riskScore: quote.riskScore }
  });

  return {
    text: `Snipe armed for ${row.token}. Amount ${row.amount}. TP ${row.takeProfitPercent || "off"}. SL ${row.stopLossPercent || "off"}.`,
    keyboard: new InlineKeyboard().text("View snipes", "snipe:list").text("Menu", "menu:home")
  };
}

export async function listSnipesText(userId) {
  const jobs = await listSniperJobs(userId);
  if (!jobs.length) return "No sniper jobs yet.";
  return jobs.map((j) => `${j.token} | ${j.status} | amount ${j.amount} | TP ${j.takeProfitPercent || "off"} | SL ${j.stopLossPercent || "off"}`).join("\n");
}

export async function toggleSnipeStatus(userId, id) {
  const row = await toggleSniperJob(userId, id);
  if (!row) return "Snipe not found.";
  return `${row.token} is now ${row.status}.`;
}

export async function evaluateSniperJob(job) {
  const quote = await getQuote({ token: job.token, side: "buy", usdAmount: job.amount, slippageBps: job.slippageBps });
  await touchSniperJob(job._id, { lastEvaluationMeta: { price: quote.price, liquidityUsd: quote.liquidityUsd, riskScore: quote.riskScore } });
  if (quote.liquidityUsd >= 30000 && !quote.risky) {
    return previewBuy({ userId: job.userId, chatId: job.chatId, token: job.token, amountText: String(job.amount) });
  }
  return null;
}

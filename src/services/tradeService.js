import { InlineKeyboard } from "grammy";
import { getUserSettings } from "../repositories/settings.js";
import { getActiveWalletForUser } from "../repositories/wallets.js";
import { createOrder, getOrder, updateOrder } from "../repositories/orders.js";
import { createTransaction } from "../repositories/transactions.js";
import { applyFill, getPosition } from "../repositories/positions.js";
import { getQuote } from "./marketDataService.js";
import { evaluateTradeRisk } from "./riskService.js";
import { formatUsd, randomId } from "../lib/utils.js";

const fallbackBalances = new Map();

function getWalletUsd(userId) {
  if (!fallbackBalances.has(userId)) fallbackBalances.set(userId, 1000);
  return fallbackBalances.get(userId);
}

function setWalletUsd(userId, value) {
  fallbackBalances.set(userId, Number(value.toFixed(2)));
}

function parseAmount(amountText, defaultValue) {
  const raw = String(amountText || "").trim();
  if (!raw) return { usdAmount: defaultValue, isPercent: false, percent: 0 };
  if (raw.endsWith("%")) {
    const percent = Number(raw.replace(/%/g, ""));
    return { usdAmount: 0, isPercent: true, percent: Number.isFinite(percent) ? percent : 0 };
  }
  const usd = Number(raw);
  return { usdAmount: Number.isFinite(usd) && usd > 0 ? usd : defaultValue, isPercent: false, percent: 0 };
}

export async function previewBuy({ userId, chatId, token, amountText }) {
  const wallet = await getActiveWalletForUser(userId);
  if (!wallet) {
    return {
      text: "You need an active wallet first. Use /wallet.",
      keyboard: new InlineKeyboard().text("Wallet", "wallet:menu")
    };
  }

  const settings = await getUserSettings(userId);
  const parsed = parseAmount(amountText, settings.buyAmount);
  const walletBalanceUsd = getWalletUsd(userId);
  const quote = await getQuote({ token, side: "buy", usdAmount: parsed.usdAmount, slippageBps: settings.slippageBps });
  const risk = await evaluateTradeRisk({ userId, settings, quote, usdAmount: parsed.usdAmount, walletBalanceUsd });

  const order = await createOrder({
    userId,
    chatId,
    source: "manual",
    side: "buy",
    token: quote.token,
    requestedUsdAmount: parsed.usdAmount,
    quote,
    settingsSnapshot: settings,
    safetyDecision: risk,
    status: risk.blocked ? "blocked" : "preview",
    actionId: randomId("action")
  });

  const lines = [
    `Buy ${quote.token}`,
    `Spend: ${formatUsd(parsed.usdAmount)}`,
    `Est tokens: ${quote.tokenAmount}`,
    `Price: ${quote.price}`,
    `Slippage: ${settings.slippageBps / 100}%`
  ];
  if (risk.warnings.length) lines.push(`Warnings: ${risk.warnings.join(", ")}`);
  if (risk.blocked) lines.push("This buy is blocked by your limits.");
  else if (risk.needsConfirmation) lines.push("Tap confirm to override warnings.");
  else lines.push("Looks good. Confirm to send.");

  const keyboard = new InlineKeyboard();
  if (!risk.blocked) keyboard.text("Confirm", `trade:confirm:${order.actionId}`).text("Cancel", `trade:cancel:${order.actionId}`);
  else keyboard.text("Settings", "settings:menu");

  return { text: lines.join("\n"), keyboard };
}

export async function previewSell({ userId, chatId, token, amountText }) {
  const wallet = await getActiveWalletForUser(userId);
  if (!wallet) {
    return {
      text: "You need an active wallet first. Use /wallet.",
      keyboard: new InlineKeyboard().text("Wallet", "wallet:menu")
    };
  }

  const settings = await getUserSettings(userId);
  const position = await getPosition(userId, token);
  if (!position || position.netSize <= 0) {
    return {
      text: `No open ${String(token).toUpperCase()} position found.`,
      keyboard: new InlineKeyboard().text("Positions", "portfolio:positions")
    };
  }

  const parsed = parseAmount(amountText, settings.buyAmount);
  const usdAmount = parsed.isPercent
    ? (position.netSize * position.lastKnownPrice) * (parsed.percent / 100)
    : parsed.usdAmount;

  const quote = await getQuote({ token, side: "sell", usdAmount, slippageBps: settings.slippageBps });
  const order = await createOrder({
    userId,
    chatId,
    source: "manual",
    side: "sell",
    token: quote.token,
    requestedUsdAmount: usdAmount,
    quote,
    settingsSnapshot: settings,
    safetyDecision: { warnings: quote.liquidityUsd < settings.lowLiquidityUsd ? [`Low liquidity ${quote.liquidityUsd}`] : [], blocked: false, needsConfirmation: quote.liquidityUsd < settings.lowLiquidityUsd },
    status: "preview",
    actionId: randomId("action")
  });

  const text = [
    `Sell ${quote.token}`,
    `Est proceeds: ${formatUsd(usdAmount)}`,
    `Est tokens sold: ${quote.tokenAmount}`,
    `Avg entry: ${position.averageEntryPrice.toFixed(6)}`,
    `Current price: ${quote.price}`,
    order.safetyDecision.warnings.length ? `Warnings: ${order.safetyDecision.warnings.join(", ")}` : "Looks good."
  ].join("\n");

  return {
    text,
    keyboard: new InlineKeyboard().text("Confirm", `trade:confirm:${order.actionId}`).text("Cancel", `trade:cancel:${order.actionId}`)
  };
}

export async function executePendingAction(userId, actionId) {
  const orders = [await getOrderByActionId(actionId)].filter(Boolean);
  const order = orders[0];
  if (!order || order.userId !== userId) return "That trade request expired.";
  if (order.status === "blocked") return "This trade is blocked by your limits.";

  await updateOrder(order._id, { status: "submitted", submittedAt: new Date() });
  const txHash = `0x${Math.random().toString(16).slice(2, 18)}`;
  await createTransaction({
    orderId: order._id,
    userId,
    txHash,
    status: "pending",
    chain: "solana",
    submittedAt: new Date(),
    gasParams: { priorityFee: order.settingsSnapshot.priorityFee }
  });

  const price = Number(order.quote.price || 0);
  const tokenAmount = Number(order.quote.tokenAmount || 0);
  const usdAmount = Number(order.requestedUsdAmount || 0);
  const walletUsd = getWalletUsd(userId);

  if (order.side === "buy") {
    setWalletUsd(userId, Math.max(0, walletUsd - usdAmount));
    await applyFill({ userId, token: order.token, side: "buy", tokenAmount, usdAmount, price });
  } else {
    setWalletUsd(userId, walletUsd + usdAmount);
    await applyFill({ userId, token: order.token, side: "sell", tokenAmount, usdAmount, price });
  }

  await updateOrder(order._id, { status: "filled", txHash, confirmedAt: new Date() });
  return `${order.side === "buy" ? "Buy" : "Sell"} sent and marked filled. Tx: ${txHash}`;
}

async function getOrderByActionId(actionId) {
  const { getDb } = await import("../lib/db.js");
  const db = await getDb();
  if (!db) {
    return null;
  }
  return db.collection("orders").findOne({ actionId });
}

export function getWalletUsdBalance(userId) {
  return getWalletUsd(userId);
}

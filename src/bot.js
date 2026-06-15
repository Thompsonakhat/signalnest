import { Bot, InlineKeyboard, session } from "grammy";
import { cfg } from "./lib/config.js";
import { registerAgent } from "./features/agent.js";
import { registerCallbacks } from "./features/callbacks.js";

function initialSession() {
  return {
    store: {},
    walletFlow: null,
    pendingAction: null,
    lastMenuMessageId: 0
  };
}

export function createBot(token) {
  const bot = new Bot(token);

  bot.use(session({ initial: initialSession }));

  bot.use(async (ctx, next) => {
    ctx.session ??= initialSession();
    ctx.session.store ??= {};
    return next();
  });

  bot.use(async (ctx, next) => {
    if (ctx.from?.id) {
      ctx.session.store.lastUserId = String(ctx.from.id);
    }
    return next();
  });

  registerCallbacks(bot);
  registerAgent(bot, cfg);

  return bot;
}

export function mainMenu(hasWallet) {
  return new InlineKeyboard()
    .text(hasWallet ? "Wallet" : "Set up wallet", "wallet:menu")
    .text("Buy", "trade:buy_prompt")
    .row()
    .text("Sell", "trade:sell_prompt")
    .text("Snipe", "snipe:prompt")
    .row()
    .text("Balance", "portfolio:balance")
    .text("Positions", "portfolio:positions")
    .row()
    .text("Settings", "settings:menu")
    .text("Snipes", "snipe:list");
}

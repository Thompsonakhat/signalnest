import { mainMenu } from "../bot.js";
import { getActiveWalletForUser } from "../repositories/wallets.js";
import { upsertUser } from "../repositories/users.js";
import { cfg } from "../lib/config.js";

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

export default function register(bot) {
  bot.command("start", async (ctx) => {
    try {
      await upsertUser({
        telegramId: String(ctx.from?.id || ""),
        username: ctx.from?.username || "",
        firstName: ctx.from?.first_name || "",
        chatId: String(ctx.chat?.id || ""),
        defaultChain: cfg.DEFAULT_CHAIN
      });

      const wallet = await getActiveWalletForUser(String(ctx.from?.id || ""));
      const hasWallet = !!wallet;
      const text = hasWallet
        ? `SignalNest is ready. Active wallet: ${wallet.address}\nUse the buttons below to trade, snipe, or check positions.`
        : "Welcome to SignalNest. Start by creating, importing, or connecting a wallet, then buy, sell, or arm snipes in a few taps.";

      await ctx.reply(text, {
        reply_markup: mainMenu(hasWallet)
      });
    } catch (err) {
      console.error("[command] start_failed", { err: safeErr(err) });
      await ctx.reply("I hit a startup issue. Try /start again in a moment.");
    }
  });
}

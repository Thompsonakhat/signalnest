import { InlineKeyboard } from "grammy";
import { getActiveWalletForUser } from "../repositories/wallets.js";

export default function register(bot) {
  bot.command("wallet", async (ctx) => {
    const wallet = await getActiveWalletForUser(String(ctx.from?.id || ""));
    const text = wallet
      ? `Active wallet: ${wallet.address}\nType: ${wallet.type}\nChoose an action below.`
      : "No active wallet yet. Choose how you want to set one up.";

    await ctx.reply(text, {
      reply_markup: new InlineKeyboard()
        .text("Create", "wallet:create")
        .text("Import", "wallet:import")
        .row()
        .text("Connect", "wallet:connect")
        .text("Switch", "wallet:switch")
    });
  });
}

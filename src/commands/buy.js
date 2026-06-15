import { previewBuy } from "../services/tradeService.js";

export default function register(bot) {
  bot.command("buy", async (ctx) => {
    const parts = String(ctx.match || "").trim().split(/\s+/).filter(Boolean);
    const token = parts[0] || "";
    const amount = parts[1] || "";

    if (!token) {
      await ctx.reply("Usage: /buy <token> [amount]");
      return;
    }

    const text = await previewBuy({
      userId: String(ctx.from?.id || ""),
      chatId: String(ctx.chat?.id || ""),
      token,
      amountText: amount
    });

    await ctx.reply(text.text, { reply_markup: text.keyboard });
  });
}

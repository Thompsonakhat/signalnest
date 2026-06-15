import { previewSell } from "../services/tradeService.js";

export default function register(bot) {
  bot.command("sell", async (ctx) => {
    const parts = String(ctx.match || "").trim().split(/\s+/).filter(Boolean);
    const token = parts[0] || "";
    const amount = parts[1] || "";

    if (!token || !amount) {
      await ctx.reply("Usage: /sell <token> <amount|percent>");
      return;
    }

    const text = await previewSell({
      userId: String(ctx.from?.id || ""),
      chatId: String(ctx.chat?.id || ""),
      token,
      amountText: amount
    });

    await ctx.reply(text.text, { reply_markup: text.keyboard });
  });
}

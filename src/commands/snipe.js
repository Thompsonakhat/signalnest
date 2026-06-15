import { createSnipePreview } from "../services/sniperService.js";

export default function register(bot) {
  bot.command("snipe", async (ctx) => {
    const token = String(ctx.match || "").trim();
    if (!token) {
      await ctx.reply("Usage: /snipe <token>");
      return;
    }

    const preview = await createSnipePreview({
      userId: String(ctx.from?.id || ""),
      chatId: String(ctx.chat?.id || ""),
      token
    });

    await ctx.reply(preview.text, { reply_markup: preview.keyboard });
  });
}

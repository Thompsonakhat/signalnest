import { getPositionsSummary } from "../services/portfolioService.js";

export default function register(bot) {
  bot.command("positions", async (ctx) => {
    const text = await getPositionsSummary(String(ctx.from?.id || ""));
    await ctx.reply(text);
  });
}

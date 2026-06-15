import { getBalanceSummary } from "../services/portfolioService.js";

export default function register(bot) {
  bot.command("balance", async (ctx) => {
    const text = await getBalanceSummary(String(ctx.from?.id || ""));
    await ctx.reply(text);
  });
}

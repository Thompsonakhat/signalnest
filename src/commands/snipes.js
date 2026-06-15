import { listSnipesText } from "../services/sniperService.js";

export default function register(bot) {
  bot.command("snipes", async (ctx) => {
    const text = await listSnipesText(String(ctx.from?.id || ""));
    await ctx.reply(text);
  });
}

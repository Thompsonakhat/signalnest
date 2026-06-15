import { InlineKeyboard } from "grammy";
import { getUserSettings } from "../repositories/settings.js";

export default function register(bot) {
  bot.command("settings", async (ctx) => {
    const settings = await getUserSettings(String(ctx.from?.id || ""));
    const text = [
      `Buy amount: ${settings.buyAmount}`,
      `Slippage: ${settings.slippageBps / 100}%`,
      `Max buy: ${settings.maxBuyAmount}`,
      `Priority fee: ${settings.priorityFee}`,
      `Max % per trade: ${settings.maxPercentPerTrade}`,
      `Big buy confirm: ${settings.largeBuyThreshold}`,
      `TP: ${settings.takeProfitPercent || "off"}`,
      `SL: ${settings.stopLossPercent || "off"}`
    ].join("\n");

    await ctx.reply(text, {
      reply_markup: new InlineKeyboard()
        .text("Buy +10", "settings:buy_plus")
        .text("Buy -10", "settings:buy_minus")
        .row()
        .text("Slip +0.5%", "settings:slip_plus")
        .text("Slip -0.5%", "settings:slip_minus")
        .row()
        .text("TP toggle", "settings:tp_toggle")
        .text("SL toggle", "settings:sl_toggle")
    });
  });
}

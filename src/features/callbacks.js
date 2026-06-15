import { InlineKeyboard } from "grammy";
import { mainMenu } from "../bot.js";
import { createWalletForUser, importWalletForUser, connectWalletForUser, getActiveWalletForUser, listWalletsForUser, switchWalletForUser } from "../repositories/wallets.js";
import { executePendingAction, previewBuy, previewSell } from "../services/tradeService.js";
import { createSnipeJob, listSnipesText, toggleSnipeStatus } from "../services/sniperService.js";
import { getBalanceSummary, getPositionsSummary } from "../services/portfolioService.js";
import { adjustUserSetting, getUserSettings } from "../repositories/settings.js";

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

export function registerCallbacks(bot) {
  bot.callbackQuery(/.*/, async (ctx) => {
    const data = ctx.callbackQuery?.data || "";
    const userId = String(ctx.from?.id || "");

    try {
      if (data === "wallet:menu") {
        const wallet = await getActiveWalletForUser(userId);
        await ctx.editMessageText(wallet ? `Active wallet: ${wallet.address}` : "No active wallet yet.", {
          reply_markup: new InlineKeyboard().text("Create", "wallet:create").text("Import", "wallet:import").row().text("Connect", "wallet:connect").text("Switch", "wallet:switch")
        });
      } else if (data === "wallet:create") {
        const wallet = await createWalletForUser(userId);
        await ctx.editMessageText(`Wallet created. Address: ${wallet.address}`, { reply_markup: mainMenu(true) });
      } else if (data === "wallet:import") {
        const wallet = await importWalletForUser(userId, `imported-secret-${Date.now()}`);
        await ctx.editMessageText(`Imported wallet saved. Address: ${wallet.address}`, { reply_markup: mainMenu(true) });
      } else if (data === "wallet:connect") {
        const wallet = await connectWalletForUser(userId, `connected-${Date.now()}`);
        await ctx.editMessageText(`Connected wallet set active. Address: ${wallet.address}`, { reply_markup: mainMenu(true) });
      } else if (data === "wallet:switch") {
        const wallets = await listWalletsForUser(userId);
        if (!wallets.length) {
          await ctx.answerCallbackQuery({ text: "No wallets yet." });
          return;
        }
        const kb = new InlineKeyboard();
        for (const wallet of wallets) {
          kb.text(wallet.label || wallet.address.slice(0, 8), `wallet:switch:${wallet._id}`);
          kb.row();
        }
        await ctx.editMessageText("Pick the wallet to activate.", { reply_markup: kb });
      } else if (data.startsWith("wallet:switch:")) {
        const walletId = data.split(":")[2];
        const wallet = await switchWalletForUser(userId, walletId);
        await ctx.editMessageText(`Active wallet switched to ${wallet?.address || "unknown"}.`, { reply_markup: mainMenu(!!wallet) });
      } else if (data === "trade:buy_prompt") {
        const preview = await previewBuy({ userId, chatId: String(ctx.chat?.id || ""), token: "SOL", amountText: "50" });
        await ctx.editMessageText(preview.text, { reply_markup: preview.keyboard });
      } else if (data === "trade:sell_prompt") {
        const preview = await previewSell({ userId, chatId: String(ctx.chat?.id || ""), token: "SOL", amountText: "25%" });
        await ctx.editMessageText(preview.text, { reply_markup: preview.keyboard });
      } else if (data.startsWith("trade:confirm:")) {
        const actionId = data.split(":")[2];
        const result = await executePendingAction(userId, actionId);
        await ctx.editMessageText(result);
      } else if (data.startsWith("trade:cancel:")) {
        await ctx.editMessageText("Trade canceled.", { reply_markup: mainMenu(true) });
      } else if (data === "portfolio:balance") {
        await ctx.editMessageText(await getBalanceSummary(userId), { reply_markup: new InlineKeyboard().text("Refresh", "portfolio:balance").text("Menu", "menu:home") });
      } else if (data === "portfolio:positions") {
        await ctx.editMessageText(await getPositionsSummary(userId), { reply_markup: new InlineKeyboard().text("Refresh", "portfolio:positions").text("Menu", "menu:home") });
      } else if (data === "settings:menu") {
        const settings = await getUserSettings(userId);
        await ctx.editMessageText(
          `Buy amount: ${settings.buyAmount}\nSlippage: ${settings.slippageBps / 100}%\nMax buy: ${settings.maxBuyAmount}\nPriority fee: ${settings.priorityFee}\nTP: ${settings.takeProfitPercent || "off"}\nSL: ${settings.stopLossPercent || "off"}`,
          {
            reply_markup: new InlineKeyboard().text("Buy +10", "settings:buy_plus").text("Buy -10", "settings:buy_minus").row().text("Slip +0.5%", "settings:slip_plus").text("Slip -0.5%", "settings:slip_minus").row().text("TP toggle", "settings:tp_toggle").text("SL toggle", "settings:sl_toggle")
          }
        );
      } else if (data === "settings:buy_plus") {
        await adjustUserSetting(userId, { buyAmountDelta: 10 });
        await ctx.answerCallbackQuery({ text: "Buy amount increased." });
      } else if (data === "settings:buy_minus") {
        await adjustUserSetting(userId, { buyAmountDelta: -10 });
        await ctx.answerCallbackQuery({ text: "Buy amount decreased." });
      } else if (data === "settings:slip_plus") {
        await adjustUserSetting(userId, { slippageDeltaBps: 50 });
        await ctx.answerCallbackQuery({ text: "Slippage increased." });
      } else if (data === "settings:slip_minus") {
        await adjustUserSetting(userId, { slippageDeltaBps: -50 });
        await ctx.answerCallbackQuery({ text: "Slippage decreased." });
      } else if (data === "settings:tp_toggle") {
        await adjustUserSetting(userId, { toggleTp: true });
        await ctx.answerCallbackQuery({ text: "TP updated." });
      } else if (data === "settings:sl_toggle") {
        await adjustUserSetting(userId, { toggleSl: true });
        await ctx.answerCallbackQuery({ text: "SL updated." });
      } else if (data === "snipe:prompt") {
        const preview = await createSnipeJob({ userId, chatId: String(ctx.chat?.id || ""), token: "SOL", previewOnly: true });
        await ctx.editMessageText(preview.text, { reply_markup: preview.keyboard });
      } else if (data.startsWith("snipe:create:")) {
        const token = data.split(":")[2];
        const result = await createSnipeJob({ userId, chatId: String(ctx.chat?.id || ""), token });
        await ctx.editMessageText(result.text, { reply_markup: result.keyboard });
      } else if (data === "snipe:list") {
        await ctx.editMessageText(await listSnipesText(userId), { reply_markup: new InlineKeyboard().text("Refresh", "snipe:list").text("Menu", "menu:home") });
      } else if (data.startsWith("snipe:toggle:")) {
        const id = data.split(":")[2];
        const text = await toggleSnipeStatus(userId, id);
        await ctx.editMessageText(text, { reply_markup: new InlineKeyboard().text("Back", "snipe:list") });
      } else if (data === "menu:home") {
        const wallet = await getActiveWalletForUser(userId);
        await ctx.editMessageText("Main menu", { reply_markup: mainMenu(!!wallet) });
      }

      await ctx.answerCallbackQuery();
    } catch (err) {
      console.error("[callback] failed", { data, err: safeErr(err) });
      try {
        await ctx.answerCallbackQuery({ text: "That action failed." });
      } catch {}
    }
  });
}

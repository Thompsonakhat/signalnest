export default function register(bot) {
  bot.command("help", async (ctx) => {
    await ctx.reply(
      "Commands:\n/start - welcome and quick actions\n/help - show command help\n/developer - show the developer name and title\n/wallet - create, import, connect, or switch wallet\n/buy <token> [amount] - preview a buy\n/sell <token> <amount|percent> - preview a sell\n/snipe <token> - arm a sniper job\n/balance - wallet balance\n/positions - open positions\n/settings - trading defaults\n/snipes - sniper jobs\n/reset - clear chat memory"
    );
  });
}

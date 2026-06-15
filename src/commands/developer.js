export default function register(bot) {
  bot.command("developer", async (ctx) => {
    await ctx.reply("Developer: Thompson Akhat\nTitle: Bot Developer");
  });
}

import "dotenv/config";

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

process.on("unhandledRejection", (err) => {
  console.error("[fatal] unhandledRejection", { err: safeErr(err) });
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  console.error("[fatal] uncaughtException", { err: safeErr(err) });
  process.exit(1);
});

async function boot() {
  try {
    console.log("[boot] start");

    const [{ cfg }, { createBot }, { registerCommands }, { run, sequentialize }, { startBackgroundJobs }] = await Promise.all([
      import("./lib/config.js"),
      import("./bot.js"),
      import("./commands/loader.js"),
      import("@grammyjs/runner"),
      import("./jobs/index.js")
    ]);

    console.log("[boot] config", {
      telegramTokenSet: !!cfg.TELEGRAM_BOT_TOKEN,
      mongoSet: !!cfg.MONGODB_URI,
      walletKeySet: !!cfg.WALLET_ENCRYPTION_KEY,
      aiEndpointSet: !!cfg.COOKMYBOTS_AI_ENDPOINT,
      aiKeySet: !!cfg.COOKMYBOTS_AI_KEY
    });

    if (!cfg.TELEGRAM_BOT_TOKEN) {
      console.error("TELEGRAM_BOT_TOKEN is required. Add it in your env and redeploy.");
      process.exit(1);
    }

    const bot = createBot(cfg.TELEGRAM_BOT_TOKEN);
    await registerCommands(bot);

    bot.catch((err) => {
      console.error("[bot] handler_error", { err: safeErr(err?.error || err) });
    });

    try {
      await bot.init();
    } catch (err) {
      console.warn("[boot] bot_init_failed", { err: safeErr(err) });
    }

    try {
      await bot.api.setMyCommands([
        { command: "start", description: "Welcome and quick actions" },
        { command: "help", description: "Show usage help" },
        { command: "developer", description: "Show developer info" },
        { command: "wallet", description: "Wallet menu" },
        { command: "buy", description: "Buy a token" },
        { command: "sell", description: "Sell a token" },
        { command: "snipe", description: "Create a sniper job" },
        { command: "balance", description: "Wallet balance" },
        { command: "positions", description: "Open positions" },
        { command: "settings", description: "Trading defaults" },
        { command: "snipes", description: "List sniper jobs" },
        { command: "reset", description: "Clear chat memory" }
      ]);
    } catch (err) {
      console.warn("[boot] set_commands_failed", { err: safeErr(err) });
    }

    let runner = null;
    let stopping = false;
    let restartInFlight = false;
    let backoffMs = 2000;

    startBackgroundJobs(bot).catch((err) => {
      console.error("[jobs] startup_failed", { err: safeErr(err) });
    });

    async function startPollingLoop() {
      if (restartInFlight) return;
      restartInFlight = true;

      while (!stopping) {
        try {
          console.log("[poll] preparing");
          await bot.api.deleteWebhook({ drop_pending_updates: true });
          console.log("[poll] webhook_cleared");

          runner = run(bot, {
            runner: {
              fetch: {
                allowed_updates: ["message", "callback_query"]
              }
            },
            sink: sequentialize((ctx) => String(ctx.chat?.id || ctx.from?.id || "global")),
            concurrency: 1
          });

          console.log("[poll] started", { concurrency: 1 });
          backoffMs = 2000;
          await runner.task();
          console.warn("[poll] stopped_unexpectedly");
        } catch (err) {
          const msg = safeErr(err);
          console.error("[poll] failure", { err: msg, backoffMs });
          if (String(msg).includes("409") || String(msg).toLowerCase().includes("conflict")) {
            console.warn("[poll] overlap_detected_retrying", { backoffMs });
          }
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
          backoffMs = Math.min(backoffMs === 2000 ? 5000 : backoffMs * 2, 20000);
        } finally {
          if (runner) {
            try {
              runner.stop();
            } catch {}
          }
          runner = null;
        }
      }

      restartInFlight = false;
    }

    process.on("SIGINT", async () => {
      stopping = true;
      if (runner) {
        try {
          runner.stop();
        } catch {}
      }
      process.exit(0);
    });

    process.on("SIGTERM", async () => {
      stopping = true;
      if (runner) {
        try {
          runner.stop();
        } catch {}
      }
      process.exit(0);
    });

    await startPollingLoop();
  } catch (err) {
    console.error("[boot] fatal", { err: safeErr(err), code: err?.code || "" });
    if (err?.code === "ERR_MODULE_NOT_FOUND") {
      console.error("Check ESM import paths and ensure every imported file exists.");
    }
    process.exit(1);
  }
}

boot();

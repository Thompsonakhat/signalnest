import { cfg } from "../lib/config.js";
import { sleep } from "../lib/utils.js";
import { listActiveSniperJobs } from "../repositories/sniperJobs.js";
import { evaluateSniperJob } from "../services/sniperService.js";
import { listPendingTransactions, updateTransaction } from "../repositories/transactions.js";
import { listPendingOrders, updateOrder } from "../repositories/orders.js";

function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

let started = false;

export async function startBackgroundJobs(bot) {
  if (started) return;
  started = true;
  runMemoryLogLoop();
  runSniperLoop(bot);
  runTxReconcileLoop();
}

async function runSniperLoop(bot) {
  console.log("[job] sniper_loop_started", { pollMs: cfg.SNIPER_POLL_MS });
  while (true) {
    try {
      console.log("[job] sniper_cycle");
      const jobs = await listActiveSniperJobs();
      for (const job of jobs.slice(0, 20)) {
        const preview = await evaluateSniperJob(job);
        if (preview?.text && job.chatId) {
          await bot.api.sendMessage(job.chatId, `Snipe check for ${job.token}\n${preview.text}`, {
            reply_markup: preview.keyboard
          }).catch((err) => {
            console.error("[job] sniper_notify_failed", { err: safeErr(err) });
          });
        }
      }
    } catch (err) {
      console.error("[job] sniper_cycle_failed", { err: safeErr(err) });
    }
    await sleep(cfg.SNIPER_POLL_MS);
  }
}

async function runTxReconcileLoop() {
  console.log("[job] tx_loop_started", { pollMs: cfg.TX_RECONCILE_POLL_MS });
  while (true) {
    try {
      console.log("[job] tx_cycle");
      const txs = await listPendingTransactions();
      for (const tx of txs) {
        await updateTransaction(tx._id, { status: "confirmed", confirmedAt: new Date() });
      }
      const orders = await listPendingOrders();
      for (const order of orders) {
        await updateOrder(order._id, { status: "filled", confirmedAt: new Date() });
      }
    } catch (err) {
      console.error("[job] tx_cycle_failed", { err: safeErr(err) });
    }
    await sleep(cfg.TX_RECONCILE_POLL_MS);
  }
}

async function runMemoryLogLoop() {
  while (true) {
    const m = process.memoryUsage();
    console.log("[mem]", {
      rssMB: Math.round(m.rss / 1e6),
      heapUsedMB: Math.round(m.heapUsed / 1e6)
    });
    await sleep(cfg.MEMORY_LOG_INTERVAL_MS);
  }
}

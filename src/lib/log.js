function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

export const log = {
  info(msg, meta = {}) {
    console.log(JSON.stringify({ level: "info", msg, ...meta }));
  },
  warn(msg, meta = {}) {
    console.warn(JSON.stringify({ level: "warn", msg, ...meta }));
  },
  error(msg, meta = {}) {
    const out = { ...meta };
    if (out.err) out.err = safeErr(out.err);
    console.error(JSON.stringify({ level: "error", msg, ...out }));
  }
};

export { safeErr };

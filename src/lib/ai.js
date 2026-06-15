function safeErr(err) {
  return err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || String(err);
}

function trimSlash(v) {
  return String(v || "").replace(/\/+$/, "");
}

function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { controller, clear: () => clearTimeout(timer) };
}

export async function aiCall(cfg, path, body, opts = {}) {
  const base = trimSlash(cfg.COOKMYBOTS_AI_ENDPOINT || "");
  const key = String(cfg.COOKMYBOTS_AI_KEY || "");
  if (!base || !key) {
    return { ok: false, status: 412, json: null, error: "AI_NOT_CONFIGURED" };
  }

  const timeoutMs = Number(opts.timeoutMs || cfg.AI_TIMEOUT_MS || 600000);
  const { controller, clear } = withTimeout(timeoutMs);
  try {
    console.log("[ai] request_start", { platform: "telegram", feature: path.replace(/^\//, "") });
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body || {}),
      signal: controller.signal
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      console.error("[ai] request_fail", { platform: "telegram", feature: path.replace(/^\//, ""), err: safeErr(json || res.statusText) });
      return { ok: false, status: res.status, json, error: safeErr(json || res.statusText) };
    }

    console.log("[ai] request_success", { platform: "telegram", feature: path.replace(/^\//, "") });
    return { ok: true, status: res.status, json, error: null };
  } catch (err) {
    console.error("[ai] request_fail", { platform: "telegram", feature: path.replace(/^\//, ""), err: safeErr(err) });
    return { ok: false, status: 0, json: null, error: safeErr(err) };
  } finally {
    clear();
  }
}

export async function aiChat(cfg, messages, opts = {}) {
  return aiCall(cfg, "/chat", {
    messages,
    model: cfg.AI_MODEL || undefined,
    meta: opts.meta || undefined
  }, opts);
}

export async function aiSmartChat(cfg, userText, { system = "", meta = {} } = {}) {
  return aiChat(cfg, [
    { role: "system", content: system },
    { role: "user", content: String(userText || "") }
  ], { meta });
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function clampNumber(value, min, max) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function randomId(prefix = "id") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatUsd(value) {
  const num = Number(value || 0);
  return `$${num.toFixed(2)}`;
}

export function shortAddr(value) {
  const v = String(value || "");
  if (v.length <= 10) return v;
  return `${v.slice(0, 4)}...${v.slice(-4)}`;
}

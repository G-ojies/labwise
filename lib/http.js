// Shared bits for the two API functions: body reading, a small per-IP rate
// limit (in memory, so per warm instance; enough to stop casual abuse of the
// free model quota), and JSON replies.

const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = Number(process.env.RATE_LIMIT || 30);

export function rateLimited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

export async function readJson(req, maxBytes = 4_000_000) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > maxBytes) throw Object.assign(new Error("too large"), { status: 413 });
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

export function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}

export function guard(handler) {
  return async (req, res) => {
    if (req.method !== "POST") return send(res, 405, { error: "POST only" });
    if (rateLimited(req)) return send(res, 429, { error: "Too many requests. Please wait a few minutes." });
    let body;
    try {
      body = await readJson(req);
    } catch (e) {
      return send(res, e.status || 400, { error: e.status === 413 ? "That photo is too large. Try a smaller one." : "Bad request" });
    }
    try {
      await handler(body, res);
    } catch (e) {
      console.error(e);
      send(res, 502, { error: "The AI service is busy or unavailable. Your results can still be checked: type them in instead." });
    }
  };
}

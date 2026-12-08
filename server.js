// Local dev server: serves the static site and runs api/*.js like Vercel does.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL(".", import.meta.url).pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".json": "application/json" };
const PORT = Number(process.env.PORT || 8090);

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/api/")) {
    const name = url.pathname.slice(5).replace(/[^a-z]/g, "");
    try {
      const mod = await import(`./api/${name}.js`);
      return mod.default(req, res);
    } catch {
      res.statusCode = 404; return res.end("no such api");
    }
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/")) p += "index.html";
  if (/^\/(private|test|node_modules|\.)/.test(p)) { res.statusCode = 404; return res.end(); }
  try {
    const body = await readFile(join(ROOT, p));
    res.setHeader("Content-Type", TYPES[extname(p)] || "application/octet-stream");
    res.end(body);
  } catch {
    res.statusCode = 404; res.end("not found");
  }
}).listen(PORT, () => console.log(`Labwise on http://localhost:${PORT}`));

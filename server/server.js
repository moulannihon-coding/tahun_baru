import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { createHash } from "node:crypto";
const history = [];
const { UPSTASH_REDIS_REST_URL: DB, UPSTASH_REDIS_REST_TOKEN: TOKEN } = process.env;
async function redis(...cmd) {
  if (!DB) return null;
  const r = await fetch(DB, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  const d = await r.json();
  if (!r.ok || d.error) throw new Error(d.error || r.status);
  return d.result;
}
// Satu lentera per pengguna, disimpan sebagai hash uid -> lentera
const saved = (await redis("HGETALL", "lentera:user")) || [];
history.push(...saved.filter((_, i) => i % 2).map((v) => JSON.parse(v)).sort((a, b) => parseInt(a.id) - parseInt(b.id)).slice(-500));
const http = createServer((_, res) => res.end("ok"));
const wss = new WebSocketServer({ server: http, maxPayload: 2048 });
const send = (data) => {
  const raw = JSON.stringify(data);
  for (const c of wss.clients) if (c.readyState === 1) c.send(raw);
};
const online = () => send({ type: "online", count: wss.clients.size });
const clean = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
wss.on("connection", (ws) => {
  let last = 0;
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  ws.on("error", () => {});
  ws.send(JSON.stringify({ type: "history", items: history }));
  online();
  ws.on("message", async (raw) => {
    let d;
    try { d = JSON.parse(raw); } catch { return; }
    // uid = sidik dari kunci rahasia, jadi orang lain tidak bisa menghapus lenteramu
    const secret = clean(d?.key, 40);
    if (!secret) return;
    const uid = createHash("sha256").update(secret).digest("hex").slice(0, 16);
    if (d.type === "hello") return ws.send(JSON.stringify({ type: "me", uid }));
    if (d.type === "delete") {
      try { await redis("HDEL", "lentera:user", uid); } catch (e) { return console.error(e.message); }
      const i = history.findIndex((h) => h.uid === uid);
      if (i >= 0) history.splice(i, 1);
      return send({ type: "remove", uid });
    }
    if (Date.now() - last < 2500) return;
    const text = clean(d?.text, 120);
    if (!text) return;
    last = Date.now();
    const item = { uid, id: `${last}-${Math.random().toString(36).slice(2, 7)}`, name: clean(d.name, 18) || "Seseorang", text };
    try {
      await redis("HSET", "lentera:user", uid, JSON.stringify(item));
    } catch (e) {
      console.error("Gagal menyimpan:", e.message);
      return;
    }
    const old = history.findIndex((h) => h.uid === uid);
    if (old >= 0) history.splice(old, 1);
    history.push(item);
    if (history.length > 500) history.shift();
    send({ type: "wish", item });
  });
  ws.on("close", online);
});
setInterval(() => {
  for (const c of wss.clients) {
    if (!c.alive) { c.terminate(); continue; }
    c.alive = false;
    c.ping();
  }
}, 30000);
http.listen(process.env.PORT || 8080, "0.0.0.0", () => console.log(DB ? "Server aktif, lentera disimpan permanen" : "Server aktif, TANPA database (lentera sementara)"));

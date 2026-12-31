import { createHash } from "node:crypto";

export const dynamic = "force-dynamic";

async function redis(commands: (string | number)[][]) {
  const res = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/pipeline`, {
    method: "POST",
    cache: "no-store",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    body: JSON.stringify(commands)
  });
  const data = await res.json();
  if (!res.ok || data.some((d: any) => d.error)) throw new Error("Database gagal");
  return data.map((d: any) => d.result);
}

const clean = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const uidOf = (key: string) => createHash("sha256").update(key).digest("hex").slice(0, 16);
const fail = (status: number) => Response.json({ ok: false }, { status });

export async function GET(req: Request) {
  const key = clean(req.headers.get("x-key"), 40);
  if (!key) return fail(400);
  const me = uidOf(key), now = Date.now();
  try {
    const [, , online, saved] = await redis([
      ["ZADD", "online", now, me],
      ["ZREMRANGEBYSCORE", "online", 0, now - 25000],
      ["ZCARD", "online"],
      ["HGETALL", "lentera:user"]
    ]);
    const items = (saved as string[]).filter((_, i) => i % 2).map((v) => JSON.parse(v))
      .sort((a, b) => parseInt(a.id) - parseInt(b.id)).slice(-500);
    return Response.json({ me, online, items });
  } catch (e) {
    console.error(e);
    return fail(500);
  }
}

export async function POST(req: Request) {
  try {
    const d = await req.json();
    const key = clean(d.key, 40), text = clean(d.text, 120);
    if (!key || !text) return fail(400);
    const uid = uidOf(key);
    const [allowed] = await redis([["SET", `jeda:${uid}`, 1, "NX", "EX", 3]]);
    if (!allowed) return fail(429);
    const item = { uid, id: `${Date.now()}-${uid}`, name: clean(d.name, 18) || "Seseorang", text };
    await redis([["HSET", "lentera:user", uid, JSON.stringify(item)]]);
    return Response.json({ ok: true, item });
  } catch (e) {
    console.error(e);
    return fail(500);
  }
}

export async function DELETE(req: Request) {
  const key = clean(req.headers.get("x-key"), 40);
  if (!key) return fail(400);
  try {
    await redis([["HDEL", "lentera:user", uidOf(key)]]);
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail(500);
  }
}

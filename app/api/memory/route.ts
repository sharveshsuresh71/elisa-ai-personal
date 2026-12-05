import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

// Server-only: the DATABASE_URL secret never reaches the browser.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TEXT = 2000;
let tableReady: Promise<void> | null = null;

function getSql(): NeonQueryFunction<false, false> | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

function ensureTable(sql: NeonQueryFunction<false, false>) {
  if (!tableReady) {
    tableReady = (async () => {
      await sql`CREATE TABLE IF NOT EXISTS elisa_memories (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        speaker TEXT NOT NULL CHECK (speaker IN ('you','elisa')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS elisa_memories_created_idx ON elisa_memories (created_at DESC)`;
    })().catch((err) => {
      tableReady = null; // retry on the next request
      throw err;
    });
  }
  return tableReady;
}

export async function GET(req: Request) {
  const sql = getSql();
  if (!sql) return Response.json({ error: "memory_not_configured" }, { status: 503 });
  try {
    await ensureTable(sql);
    const limit = Math.min(100, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 40));
    const rows = await sql`SELECT id, text, speaker, EXTRACT(EPOCH FROM created_at) * 1000 AS "createdAt"
      FROM elisa_memories ORDER BY created_at DESC LIMIT ${limit}`;
    return Response.json({ memories: rows });
  } catch (err) {
    console.error("[ELISA] memory read failed", err);
    return Response.json({ error: "memory_unavailable" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  const sql = getSql();
  if (!sql) return Response.json({ error: "memory_not_configured" }, { status: 503 });
  let body: { id?: unknown; text?: unknown; speaker?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id.slice(0, 120) : "";
  const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_TEXT) : "";
  const speaker = body.speaker === "you" || body.speaker === "elisa" ? body.speaker : null;
  if (!id || !text || !speaker) return Response.json({ error: "invalid_memory" }, { status: 400 });
  try {
    await ensureTable(sql);
    // Skip exact repeats of the same line from the same speaker within 10 minutes.
    await sql`INSERT INTO elisa_memories (id, text, speaker)
      SELECT ${id}, ${text}, ${speaker}
      WHERE NOT EXISTS (
        SELECT 1 FROM elisa_memories
        WHERE speaker = ${speaker} AND text = ${text} AND created_at > now() - interval '10 minutes'
      )
      ON CONFLICT (id) DO NOTHING`;
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[ELISA] memory write failed", err);
    return Response.json({ error: "memory_unavailable" }, { status: 503 });
  }
}

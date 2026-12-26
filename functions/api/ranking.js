/**
 * Cloudflare Pages Functions: /api/ranking
 * D1 binding variable name: DB
 *
 * GET  /api/ranking?difficulty=normal&limit=20
 * POST /api/ranking  { name, difficulty, score, served, expired, maxCombo, delaySec }
 */

const VALID_DIFFICULTIES = new Set(['easy', 'normal', 'hard']);
const MAX_BODY_BYTES = 4096;
const MAX_NAME_LENGTH = 12;
const MAX_LIMIT = 20;
const MAX_SCORE = 300000;
const MAX_SERVED = 300;
const MAX_EXPIRED = 200;
const MAX_DELAY_SEC = 60;
const NO_MISS_MIN_SERVED = 5;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function getJstWeekKey(nowMs = Date.now()) {
  // 日本時間（UTC+9）の毎週月曜 00:00 を週の開始とする
  const jst = new Date(nowMs + 9 * 60 * 60 * 1000);
  const day = jst.getUTCDay(); // 0=日, 1=月, ..., 6=土
  const diffFromMonday = (day + 6) % 7;
  jst.setUTCDate(jst.getUTCDate() - diffFromMonday);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(jst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeName(raw) {
  const cleaned = String(raw ?? '')
    // 制御文字・ゼロ幅文字を除去し連続空白を1つにまとめる
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '名無しの職人';
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('');
}

async function readJsonBounded(request, maxBytes) {
  const contentLength = request.headers.get('content-length');
  if (contentLength !== null) {
    const len = Number(contentLength);
    if (!Number.isFinite(len) || len > maxBytes) {
      return { ok: false, status: 413, error: 'BODY_TOO_LARGE' };
    }
  }
  if (!request.body) {
    return { ok: false, status: 400, error: 'EMPTY_BODY' };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, error: 'BODY_TOO_LARGE' };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder().decode(merged);
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return { ok: false, status: 400, error: 'INVALID_JSON' };
    }
    return { ok: true, body };
  } catch {
    return { ok: false, status: 400, error: 'INVALID_JSON' };
  }
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    console.error(JSON.stringify({ event: 'ranking_missing_db', method: 'GET' }));
    return jsonResponse({ error: 'DB_NOT_CONFIGURED' }, 503);
  }

  const url = new URL(request.url);
  const difficulty = url.searchParams.get('difficulty') || 'normal';
  if (!VALID_DIFFICULTIES.has(difficulty)) {
    return jsonResponse({ error: 'INVALID_DIFFICULTY' }, 400);
  }

  const rawLimit = Number(url.searchParams.get('limit') || MAX_LIMIT);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(MAX_LIMIT, Math.floor(rawLimit)))
    : MAX_LIMIT;

  const weekKey = getJstWeekKey();

  try {
    const { results } = await env.DB.prepare(
      `SELECT name, score, served, expired, max_combo AS maxCombo, delay_sec AS delaySec, no_miss AS noMiss, created_at AS createdAt
       FROM rankings
       WHERE week_key = ? AND difficulty = ?
       ORDER BY score DESC, created_at ASC
       LIMIT ?`
    )
      .bind(weekKey, difficulty, limit)
      .all();

    const items = (results || []).map((row) => ({
      name: row.name,
      score: Number(row.score),
      served: Number(row.served),
      expired: Number(row.expired),
      maxCombo: Number(row.maxCombo),
      delaySec: Number(row.delaySec),
      noMiss: Boolean(row.noMiss),
      createdAt: row.createdAt,
    }));

    return jsonResponse({ weekKey, difficulty, items });
  } catch (err) {
    console.error(JSON.stringify({
      event: 'ranking_query_error',
      method: 'GET',
      difficulty,
      message: err instanceof Error ? err.message : String(err),
    }));
    return jsonResponse({ error: 'INTERNAL_ERROR' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    console.error(JSON.stringify({ event: 'ranking_missing_db', method: 'POST' }));
    return jsonResponse({ error: 'DB_NOT_CONFIGURED' }, 503);
  }

  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'UNSUPPORTED_MEDIA_TYPE' }, 415);
  }

  const parsed = await readJsonBounded(request, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, parsed.status);
  }

  const body = parsed.body;
  const difficulty = body.difficulty;
  if (typeof difficulty !== 'string' || !VALID_DIFFICULTIES.has(difficulty)) {
    return jsonResponse({ error: 'INVALID_DIFFICULTY' }, 400);
  }

  const name = sanitizeName(body.name);
  const score = Number(body.score);
  const served = Number(body.served ?? 0);
  const expired = Number(body.expired ?? 0);
  const maxCombo = Number(body.maxCombo ?? 0);
  const delaySecRaw = Number(body.delaySec ?? 0);

  if (
    !Number.isInteger(score) || score < 1 || score > MAX_SCORE ||
    !Number.isInteger(served) || served < 0 || served > MAX_SERVED ||
    !Number.isInteger(expired) || expired < 0 || expired > MAX_EXPIRED ||
    !Number.isInteger(maxCombo) || maxCombo < 0 || maxCombo > served ||
    !Number.isFinite(delaySecRaw) || delaySecRaw < 0 || delaySecRaw > MAX_DELAY_SEC ||
    (score > 0 && served === 0)
  ) {
    return jsonResponse({ error: 'INVALID_PAYLOAD' }, 400);
  }

  const delaySec = Math.round(delaySecRaw * 10) / 10;
  // ノーミスフラグはクライアント申告を使わずサーバー側で算出する
  const noMiss = served >= NO_MISS_MIN_SERVED && expired === 0 ? 1 : 0;
  const weekKey = getJstWeekKey();

  try {
    const insertRes = await env.DB.prepare(
      `INSERT INTO rankings (week_key, difficulty, name, score, served, expired, max_combo, delay_sec, no_miss)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(weekKey, difficulty, name, score, served, expired, maxCombo, delaySec, noMiss)
      .run();

    const rankRow = await env.DB.prepare(
      `SELECT COUNT(*) + 1 AS rank
       FROM rankings
       WHERE week_key = ? AND difficulty = ? AND score > ?`
    )
      .bind(weekKey, difficulty, score)
      .first();

    return jsonResponse(
      {
        ok: true,
        id: insertRes.meta?.last_row_id ?? null,
        weekKey,
        difficulty,
        noMiss: Boolean(noMiss),
        rank: Number(rankRow?.rank ?? 1),
      },
      201
    );
  } catch (err) {
    console.error(JSON.stringify({
      event: 'ranking_insert_error',
      method: 'POST',
      difficulty,
      message: err instanceof Error ? err.message : String(err),
    }));
    return jsonResponse({ error: 'INTERNAL_ERROR' }, 500);
  }
}

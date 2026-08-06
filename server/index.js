import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import 'dotenv/config';

import { q, pool } from './db.js';
import { issueToken, requireAdmin, hashPw, verifyPw } from './auth.js';
import { parseUA, refHost } from './ua.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', true); // nginx 뒤 — X-Forwarded-For 로 실제 IP
app.use(cors());
app.use(express.json({ limit: '6mb' })); // 이미지(base64) 여유

const wrap = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((e) => {
    console.error(e);
    res.status(500).json({ error: '서버 오류', detail: String(e.message || e) });
  });

/* ---------------- 헬스체크 ---------------- */
app.get('/api/health', wrap(async (_req, res) => {
  const r = await q('SELECT now() AS now');
  res.json({ ok: true, now: r.rows[0].now });
}));

/* ---------------- 운영자 인증 (비번은 DB admin_auth 에만, 해시로 저장) ----------------
   최초 기동 시 테이블 없으면 생성하고, 비번 없으면 기본값으로 시드한다. */
async function ensureAdminSeed() {
  await q(`CREATE TABLE IF NOT EXISTS admin_auth (
    id smallint PRIMARY KEY DEFAULT 1,
    pw_hash text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT admin_auth_singleton CHECK (id = 1)
  )`);
  const r = await q('SELECT 1 FROM admin_auth WHERE id = 1');
  if (!r.rows.length) {
    const initial = process.env.ADMIN_PW || 'guild1234'; // 부트스트랩 기본값
    await q('INSERT INTO admin_auth(id, pw_hash) VALUES (1, $1)', [hashPw(initial)]);
    console.log('[pulip-hub] admin password seeded (기본값)');
  }
}

app.post('/api/admin/login', wrap(async (req, res) => {
  const { password } = req.body || {};
  const r = await q('SELECT pw_hash FROM admin_auth WHERE id = 1');
  if (!r.rows.length || !verifyPw(password || '', r.rows[0].pw_hash)) {
    return res.status(401).json({ error: '비밀번호가 틀렸습니다.' });
  }
  res.json({ token: issueToken() });
}));

// 운영자 로그인 상태에서 비밀번호 변경 (현재 비번 확인 후 교체)
app.post('/api/admin/password', requireAdmin, wrap(async (req, res) => {
  const { current, next } = req.body || {};
  if (!next || String(next).length < 4) {
    return res.status(400).json({ error: '새 비밀번호는 4자 이상이어야 합니다.' });
  }
  const r = await q('SELECT pw_hash FROM admin_auth WHERE id = 1');
  if (!r.rows.length || !verifyPw(current || '', r.rows[0].pw_hash)) {
    return res.status(400).json({ error: '현재 비밀번호가 올바르지 않습니다.' });
  }
  await q('UPDATE admin_auth SET pw_hash = $1, updated_at = now() WHERE id = 1', [hashPw(next)]);
  res.json({ ok: true });
}));

/* ---------------- 이벤트 ---------------- */
app.get('/api/events', wrap(async (_req, res) => {
  const r = await q(
    `SELECT id, title, to_char(start_date,'YYYY-MM-DD') AS start,
            to_char(end_date,'YYYY-MM-DD') AS "end", body, created_at
       FROM events ORDER BY start_date DESC, id DESC`
  );
  res.json(r.rows);
}));

app.post('/api/events', requireAdmin, wrap(async (req, res) => {
  const { title, start, end, body } = req.body || {};
  if (!title || !title.trim()) return res.status(400).json({ error: '이벤트명을 입력하세요.' });
  const s = start || new Date().toISOString().slice(0, 10);
  const e = end || s;
  if (e < s) return res.status(400).json({ error: '종료 날짜가 시작 날짜보다 빠릅니다.' });
  const r = await q(
    `INSERT INTO events(title, start_date, end_date, body)
     VALUES ($1,$2,$3,$4)
     RETURNING id, title, to_char(start_date,'YYYY-MM-DD') AS start,
               to_char(end_date,'YYYY-MM-DD') AS "end", body, created_at`,
    [title.trim(), s, e, (body || '').trim()]
  );
  res.status(201).json(r.rows[0]);
}));

app.delete('/api/events/:id', requireAdmin, wrap(async (req, res) => {
  await q('DELETE FROM events WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------------- 정보 모음 ---------------- */
app.get('/api/info', wrap(async (_req, res) => {
  const r = await q(
    `SELECT id, body, img, to_char(created_at,'YYYY-MM-DD') AS date, created_at
       FROM info ORDER BY created_at DESC, id DESC`
  );
  res.json(r.rows);
}));

app.post('/api/info', wrap(async (req, res) => {
  const { body, img } = req.body || {};
  const b = (body || '').trim();
  const im = img || '';
  if (!b && !im) return res.status(400).json({ error: '텍스트나 사진 중 하나는 입력하세요.' });
  const r = await q(
    `INSERT INTO info(body, img) VALUES ($1,$2)
     RETURNING id, body, img, to_char(created_at,'YYYY-MM-DD') AS date, created_at`,
    [b, im]
  );
  res.status(201).json(r.rows[0]);
}));

app.delete('/api/info/:id', requireAdmin, wrap(async (req, res) => {
  await q('DELETE FROM info WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------------- 방명록 ---------------- */
app.get('/api/guest', wrap(async (_req, res) => {
  const r = await q(
    `SELECT id, name, msg, created_at FROM guestbook ORDER BY created_at DESC, id DESC`
  );
  res.json(r.rows);
}));

app.post('/api/guest', wrap(async (req, res) => {
  const { name, msg } = req.body || {};
  if (!name || !name.trim() || !msg || !msg.trim())
    return res.status(400).json({ error: '닉네임과 메시지를 입력하세요.' });
  const r = await q(
    `INSERT INTO guestbook(name, msg) VALUES ($1,$2)
     RETURNING id, name, msg, created_at`,
    [name.trim(), msg.trim()]
  );
  res.status(201).json(r.rows[0]);
}));

app.delete('/api/guest/:id', requireAdmin, wrap(async (req, res) => {
  await q('DELETE FROM guestbook WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------------- 건의함 ---------------- */
app.get('/api/suggest', wrap(async (req, res) => {
  const clientId = req.query.clientId || '';
  const r = await q(
    `SELECT s.id, s.name, s.body, s.adopted, s.likes, s.created_at,
            EXISTS(SELECT 1 FROM suggestion_likes l
                   WHERE l.suggestion_id = s.id AND l.client_id = $1) AS liked
       FROM suggestions s
       ORDER BY s.adopted DESC, s.likes DESC, s.created_at DESC`,
    [clientId]
  );
  res.json(r.rows);
}));

app.post('/api/suggest', wrap(async (req, res) => {
  const { name, body } = req.body || {};
  if (!name || !name.trim() || !body || !body.trim())
    return res.status(400).json({ error: '닉네임과 내용을 입력하세요.' });
  const r = await q(
    `INSERT INTO suggestions(name, body) VALUES ($1,$2)
     RETURNING id, name, body, adopted, likes, created_at, false AS liked`,
    [name.trim(), body.trim()]
  );
  res.status(201).json(r.rows[0]);
}));

app.post('/api/suggest/:id/like', wrap(async (req, res) => {
  const { clientId } = req.body || {};
  if (!clientId) return res.status(400).json({ error: 'clientId가 필요합니다.' });
  const id = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ins = await client.query(
      `INSERT INTO suggestion_likes(suggestion_id, client_id)
       VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [id, clientId]
    );
    if (ins.rowCount > 0) {
      await client.query('UPDATE suggestions SET likes = likes + 1 WHERE id=$1', [id]);
    }
    const r = await client.query('SELECT likes FROM suggestions WHERE id=$1', [id]);
    await client.query('COMMIT');
    res.json({ likes: r.rows[0]?.likes ?? 0, liked: true });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

app.post('/api/suggest/:id/adopt', requireAdmin, wrap(async (req, res) => {
  const r = await q(
    `UPDATE suggestions SET adopted = NOT adopted WHERE id=$1 RETURNING adopted`,
    [req.params.id]
  );
  if (!r.rows.length) return res.status(404).json({ error: '없는 건의입니다.' });
  res.json({ adopted: r.rows[0].adopted });
}));

app.delete('/api/suggest/:id', requireAdmin, wrap(async (req, res) => {
  await q('DELETE FROM suggestions WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

/* ---------------- 방문 기록 (통계용, 공개) ---------------- */
async function ensureStatsTable() {
  await q(`CREATE TABLE IF NOT EXISTS visits (
    id BIGSERIAL PRIMARY KEY,
    visitor TEXT NOT NULL DEFAULT '', session TEXT NOT NULL DEFAULT '',
    path TEXT NOT NULL DEFAULT '', referrer TEXT NOT NULL DEFAULT '',
    referrer_host TEXT NOT NULL DEFAULT '', ua TEXT NOT NULL DEFAULT '',
    browser TEXT NOT NULL DEFAULT '', os TEXT NOT NULL DEFAULT '',
    device TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT '',
    tz TEXT NOT NULL DEFAULT '', screen TEXT NOT NULL DEFAULT '',
    ip TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await q('CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at DESC)');
  await q('CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor)');
}

const BOT_RE = /bot|crawl|spider|slurp|bing|google|yandex|baidu|duckduck|facebookexternalhit|embedly|preview|scan|monitor|headless|lighthouse|phantom|puppeteer|playwright|python-requests|curl|wget|axios|node-fetch|okhttp|Go-http/i;
function isLocalIp(ip) {
  return ip === '::1' || ip === '127.0.0.1' || ip.startsWith('::ffff:127.') || ip.startsWith('127.');
}

app.post('/api/track', wrap(async (req, res) => {
  const b = req.body || {};
  const ua = req.headers['user-agent'] || '';
  const { browser, os, device } = parseUA(ua);
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || '';
  // 봇 / 자동화 / 로컬 개발 트래픽은 통계에서 제외
  if (!ua || BOT_RE.test(ua) || b.webdriver === true || isLocalIp(ip)) {
    return res.status(204).end();
  }
  const path0 = String(b.path || '').slice(0, 64);
  await q(
    `INSERT INTO visits(visitor, session, path, referrer, referrer_host, ua, browser, os, device, lang, tz, screen, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      String(b.visitor || '').slice(0, 64),
      String(b.session || '').slice(0, 64),
      path0,
      String(b.referrer || '').slice(0, 300),
      refHost(b.referrer || ''),
      ua.slice(0, 400),
      browser, os, device,
      String(b.lang || '').slice(0, 32),
      String(b.tz || '').slice(0, 48),
      String(b.screen || '').slice(0, 24),
      ip.slice(0, 64),
    ]
  );
  res.status(204).end();
}));

/* ---------------- 통계 조회 (운영자 전용) ---------------- */
const clampDays = (v) => Math.min(365, Math.max(1, Number(v) || 7));
const SEOUL = "Asia/Seoul";
// 고유 방문자 식별키 = IP+UA 해시 (Vercel 방식). localStorage uuid 는 봇/시크릿창에서 뻥튀기됨.
const VKEY = "md5(ip || '#' || ua)";

app.get('/api/stats/summary', requireAdmin, wrap(async (req, res) => {
  const days = clampDays(req.query.days);
  const r = await q(
    `SELECT
       COUNT(*) FILTER (WHERE created_at >= now() - ($1||' days')::interval) AS pv,
       COUNT(DISTINCT ${VKEY}) FILTER (WHERE created_at >= now() - ($1||' days')::interval) AS uv,
       COUNT(DISTINCT session) FILTER (WHERE created_at >= now() - ($1||' days')::interval) AS sessions,
       COUNT(*) FILTER (WHERE (created_at AT TIME ZONE '${SEOUL}')::date = (now() AT TIME ZONE '${SEOUL}')::date) AS pv_today,
       COUNT(DISTINCT ${VKEY}) FILTER (WHERE (created_at AT TIME ZONE '${SEOUL}')::date = (now() AT TIME ZONE '${SEOUL}')::date) AS uv_today,
       COUNT(*) AS pv_all,
       COUNT(DISTINCT ${VKEY}) AS uv_all
     FROM visits`,
    [String(days)]
  );
  res.json(r.rows[0]);
}));

app.get('/api/stats/series', requireAdmin, wrap(async (req, res) => {
  const days = clampDays(req.query.days);
  const r = await q(
    `WITH d AS (
       SELECT generate_series(
         (now() AT TIME ZONE '${SEOUL}')::date - ($1::int - 1),
         (now() AT TIME ZONE '${SEOUL}')::date, '1 day')::date AS day
     )
     SELECT to_char(d.day,'YYYY-MM-DD') AS date,
            COUNT(v.id) AS pv,
            COUNT(DISTINCT md5(v.ip || '#' || v.ua)) AS uv
       FROM d
       LEFT JOIN visits v
         ON (v.created_at AT TIME ZONE '${SEOUL}')::date = d.day
      GROUP BY d.day ORDER BY d.day`,
    [days]
  );
  res.json(r.rows.map((x) => ({ date: x.date, pv: Number(x.pv), uv: Number(x.uv) })));
}));

const DIMS = { path: 'path', browser: 'browser', os: 'os', device: 'device', lang: 'lang', referrer: 'referrer_host' };
app.get('/api/stats/breakdown', requireAdmin, wrap(async (req, res) => {
  const col = DIMS[req.query.dim];
  if (!col) return res.status(400).json({ error: '잘못된 dim' });
  const days = clampDays(req.query.days);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const r = await q(
    `SELECT COALESCE(NULLIF(${col}, ''), '(없음)') AS label,
            COUNT(*) AS pv,
            COUNT(DISTINCT ${VKEY}) AS uv
       FROM visits
      WHERE created_at >= now() - ($1||' days')::interval
      GROUP BY 1 ORDER BY pv DESC LIMIT $2`,
    [String(days), limit]
  );
  res.json(r.rows.map((x) => ({ label: x.label, pv: Number(x.pv), uv: Number(x.uv) })));
}));

app.get('/api/stats/content', requireAdmin, wrap(async (_req, res) => {
  const r = await q(
    `SELECT
       (SELECT COUNT(*) FROM events) AS events,
       (SELECT COUNT(*) FROM info) AS info,
       (SELECT COUNT(*) FROM guestbook) AS guest,
       (SELECT COUNT(*) FROM suggestions) AS suggest,
       (SELECT COUNT(*) FROM suggestions WHERE adopted) AS adopted,
       (SELECT COUNT(*) FROM suggestion_likes) AS likes`
  );
  res.json(r.rows[0]);
}));

app.get('/api/stats/recent', requireAdmin, wrap(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const r = await q(
    `SELECT to_char(created_at AT TIME ZONE '${SEOUL}','MM-DD HH24:MI') AS t,
            path, browser, os, device, referrer_host, lang
       FROM visits ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  res.json(r.rows);
}));

/* ---------------- 빌드된 프론트엔드 서빙 (선택) ---------------- */
const distDir = path.join(__dirname, '..', 'web', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

const port = Number(process.env.PORT || 4100);
Promise.allSettled([ensureAdminSeed(), ensureStatsTable()])
  .then((rs) => rs.forEach((r) => r.status === 'rejected' && console.error('[pulip-hub] init 실패:', r.reason?.message)))
  .finally(() => {
    app.listen(port, () => {
      console.log(`[pulip-hub] API on http://localhost:${port}`);
    });
  });

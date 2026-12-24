// Shared by every function in /api: the database, sessions and passwords.
import pg from 'pg';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptP = promisify(scrypt);
const URL_ = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const CODE = () => (process.env.SIGNUP_CODE || '').trim();

// 'open'    neither the database nor the code was ever set up: works as a plain site
// 'setup'   only one of the two is there: locked, and says what is missing
// 'account' both are there: sign in needed
export const mode = () => {
  const db = !!URL_(), code = CODE().length >= 8;
  if (db && code) return { mode: 'account' };
  if (!db && !process.env.SIGNUP_CODE) return { mode: 'open' };
  return { mode: 'setup', missing: !db ? 'database' : 'code' };
};

let pool, ready;
const getPool = () => {
  if (!pool) {
    pool = new pg.Pool({ connectionString: URL_(), max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 12000 });
    pool.on('error', () => {}); // an idle connection was dropped; the next query opens a new one
  }
  return pool;
};
const SCHEMA = `
  create table if not exists users (id bigint generated always as identity primary key, email text not null unique, name text not null, pass text not null, created_at timestamptz not null default now());
  create table if not exists sessions (token text primary key, user_id bigint not null references users(id) on delete cascade, expires_at timestamptz not null);
  create table if not exists attempts (who text not null, at timestamptz not null default now());
  create index if not exists attempts_who on attempts (who, at);
  create table if not exists docs (coll text not null, id text not null, data jsonb not null, updated_by bigint references users(id) on delete set null, updated_at timestamptz not null default now(), primary key (coll, id));`;
const dropped = e => ['ECONNRESET', 'EPIPE', '57P01', '08006', '08003'].includes(e?.code) || /Connection terminated/.test(e?.message || '');

export const tx = async f => {
  ready ??= run(async c => { await c.query('select pg_advisory_xact_lock(766605704)'); await c.query(SCHEMA); }).catch(e => { ready = null; throw e; });
  await ready;
  return run(f);
};
const run = async (f, again = true) => {
  let c;
  try {
    c = await getPool().connect();
    await c.query('begin');
    const r = await f(c);
    await c.query('commit');
    c.release();
    return r;
  } catch (e) {
    if (c) { await c.query('rollback').catch(() => {}); c.release(dropped(e) ? e : undefined); }
    if (again && dropped(e)) return run(f, false);
    throw e;
  }
};

/* replies */
export class Refuse extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const guard = f => async request => {
  try { return await f(request); } catch (e) {
    if (e instanceof Refuse) return json({ error: e.message, code: e.code }, e.status);
    console.error(e);
    return json({ error: 'Something went wrong on our side. Try again in a moment.', code: 'server' }, 500);
  }
};
// Changes are only accepted from the site's own pages.
export const body = async (request, limit = 2e6) => {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host'), origin = request.headers.get('origin');
  let from; try { from = new URL(origin).host; } catch { from = ''; }
  if (from !== host || !/^application\/json/.test(request.headers.get('content-type') || '')) throw new Refuse(403, 'That request did not come from this site.', 'origin');
  const text = await request.text();
  if (text.length > limit) throw new Refuse(413, 'That is too much to save at once.', 'size');
  try { const b = JSON.parse(text); if (b && typeof b === 'object') return b; } catch {}
  throw new Refuse(400, 'That request was not readable.', 'bad');
};

/* passwords and sessions */
export const hashPass = async p => { const salt = randomBytes(16); return salt.toString('hex') + ':' + (await scryptP(p, salt, 64)).toString('hex'); };
const NOBODY = '00'.repeat(16) + ':' + '00'.repeat(64);
export const checkPass = async (p, saved) => { const [s, h] = (saved || NOBODY).split(':'); const a = await scryptP(p, Buffer.from(s, 'hex'), 64); return timingSafeEqual(a, Buffer.from(h, 'hex')) && !!saved; };
const sha = s => createHash('sha256').update(s).digest();
export const codeOk = c => timingSafeEqual(sha(String(c ?? '').trim()), sha(CODE()));

const COOKIE = '__Host-session', DAYS = 60;
const tokenOf = request => (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-session=([\w-]{43})(?:;|$)/)?.[1];
const cookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` });
export const signIn = async (c, userId) => {
  const t = randomBytes(32).toString('base64url');
  await c.query('delete from sessions where expires_at < now()');
  await c.query(`insert into sessions (token, user_id, expires_at) values ($1, $2, now() + interval '${DAYS} days')`, [sha(t).toString('hex'), userId]);
  return cookie(t, DAYS * 86400);
};
export const signOut = async (c, request) => {
  const t = tokenOf(request);
  if (t) await c.query('delete from sessions where token = $1', [sha(t).toString('hex')]);
  return cookie('', 0);
};
export const userOf = async (c, request) => {
  const t = tokenOf(request);
  if (!t) return null;
  return (await c.query('select u.id, u.name, u.email from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires_at > now()', [sha(t).toString('hex')])).rows[0] || null;
};
export const mustUser = async (c, request) => { const u = await userOf(c, request); if (!u) throw new Refuse(401, 'Sign in again to carry on.', 'signed-out'); return u; };
export const locked = () => { const m = mode(); if (m.mode !== 'account') throw new Refuse(503, 'The online database is not set up yet.', 'setup'); };

// Slow down guessing: each wrong try counts against the address and the email.
const ip = request => request.headers.get('x-real-ip') || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
export const tooMany = async (c, request, email) => {
  await c.query("delete from attempts where at < now() - interval '1 day'");
  const n = async (who, max) => (await c.query("select count(*)::int n from attempts where who = $1 and at > now() - interval '15 minutes'", [who])).rows[0].n >= max;
  return (await n('ip:' + ip(request), 20)) || (await n('em:' + email, 8));
};
export const failed = (c, request, email) => c.query('insert into attempts (who) values ($1), ($2)', ['ip:' + ip(request), 'em:' + email]);

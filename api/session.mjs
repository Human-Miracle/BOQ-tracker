// Who is signed in, and signing in, joining, resetting a password and signing out.
import { body, checkPass, codeOk, failed, guard, hashPass, json, locked, mode, Refuse, signIn, signOut, tooMany, tx, userOf } from '../server/core.mjs';

const out = u => ({ name: u.name, email: u.email });

export const GET = guard(async request => {
  const m = mode();
  if (m.mode !== 'account') return json(m);
  return tx(async c => {
    const u = await userOf(c, request);
    if (u) return json({ ...m, user: out(u) });
    return json({ ...m, user: null, first: !(await c.query('select 1 from users limit 1')).rowCount });
  });
});

export const POST = guard(async request => {
  locked();
  const b = await body(request, 5000), kind = b.kind;
  const email = String(b.email ?? '').trim().toLowerCase(), pass = String(b.password ?? ''), name = String(b.name ?? '').trim().slice(0, 80);
  if (!['login', 'join', 'reset'].includes(kind)) throw new Refuse(400, 'That request was not readable.', 'bad');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new Refuse(400, 'Type your full email address.', 'email');
  if (pass.length > 200 || (kind !== 'login' && pass.length < 10)) throw new Refuse(400, 'Use a password of at least 10 characters.', 'password');
  if (kind === 'join' && !name) throw new Refuse(400, 'Type your name.', 'name');
  if (await tx(c => tooMany(c, request, email))) throw new Refuse(429, 'Too many tries. Wait 15 minutes, then try again.', 'wait');
  // Wrong tries are saved on their own, so that refusing does not undo them.
  const wrong = async (msg, code) => { await tx(c => failed(c, request, email)); throw new Refuse(401, msg, code); };

  if (kind === 'login') {
    const u = await tx(async c => (await c.query('select id, name, email, pass from users where email = $1', [email])).rows[0]);
    if (!(await checkPass(pass, u?.pass))) await wrong('That email and password do not match.', 'password');
    return json({ user: out(u) }, 200, await tx(c => signIn(c, u.id)));
  }
  if (!codeOk(b.code)) await wrong('That is not the sign-up code set in Vercel.', 'code');
  const hash = await hashPass(pass);
  return tx(async c => {
    const q = kind === 'join'
      ? await c.query('insert into users (email, name, pass) values ($1, $2, $3) on conflict (email) do nothing returning id, name, email', [email, name, hash])
      : await c.query('update users set pass = $2 where email = $1 returning id, name, email', [email, hash]);
    const u = q.rows[0];
    if (!u) throw kind === 'join' ? new Refuse(409, 'That email already has an account. Sign in instead.', 'taken') : new Refuse(404, 'There is no account with that email.', 'email');
    if (kind === 'reset') await c.query('delete from sessions where user_id = $1', [u.id]);
    return json({ user: out(u) }, 200, await signIn(c, u.id));
  });
});

export const DELETE = guard(async request => {
  locked();
  await body(request, 100);
  return json({ ok: true }, 200, await tx(c => signOut(c, request)));
});

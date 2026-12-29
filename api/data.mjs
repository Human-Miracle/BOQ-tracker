// The entries people make: payments, extra costs, prices, ticks, answers and settings.
import { body, guard, json, locked, mustUser, Refuse, tx } from '../server/core.mjs';

const COLS = ['spends', 'extras', 'prices', 'ticks', 'issues', 'settings', 'land', 'costs'];
const isO = x => x && typeof x === 'object' && !Array.isArray(x);

export const GET = guard(async request => {
  locked();
  return tx(async c => {
    await mustUser(c, request);
    const all = Object.fromEntries(COLS.map(k => [k, {}]));
    for (const r of (await c.query('select coll, id, data from docs')).rows) if (all[r.coll]) all[r.coll][r.id] = r.data;
    return json(all);
  });
});

// {changes: [[path, data or null], ...], fresh: true to leave existing entries alone}
export const POST = guard(async request => {
  locked();
  const b = await body(request);
  if (!Array.isArray(b.changes) || !b.changes.length || b.changes.length > 5000) throw new Refuse(400, 'There was nothing to save.', 'bad');
  const last = new Map();
  for (const ch of b.changes) {
    const [path, data] = Array.isArray(ch) ? ch : [], [coll, id, more] = String(path).split('/');
    const money = coll === 'spends' || coll === 'extras';
    if (!COLS.includes(coll) || !/^[\w-]{1,80}$/.test(id || '') || more !== undefined || !(data === null || isO(data)) || JSON.stringify(data).length > 10000 ||
      (data && coll === 'land' && ![data.amount, data.budget].every(n => typeof n === 'number' && n >= 0 && n < 1e13)) ||
      (data && coll === 'costs' && ![data.A, data.B, data.r, data.m].every(n => n === undefined || (typeof n === 'number' && n >= 0 && n < 1e13))) ||
      (data && coll === 'costs' && data.p !== undefined && !(Array.isArray(data.p) && data.p.length <= 40 && data.p.every(x => isO(x) && typeof x.n === 'string' && typeof x.a === 'number' && x.a >= 0 && x.a < 1e13))) ||
      (data && money && !(typeof data.amount === 'number' && data.amount > 0 && data.amount < 1e13 && ['A', 'B', 'both'].includes(data.block)))) throw new Refuse(400, 'One of those entries is not valid.', 'bad');
    last.set(path, { coll, id, data });
  }
  const put = [...last.values()].filter(x => x.data), gone = [...last.values()].filter(x => !x.data);
  return tx(async c => {
    const u = await mustUser(c, request);
    if (put.length) await c.query(`insert into docs (coll, id, data, updated_by) select coll, id, data, $2 from jsonb_to_recordset($1::jsonb) as x(coll text, id text, data jsonb)
      on conflict (coll, id) do ${b.fresh === true ? 'nothing' : 'update set data = excluded.data, updated_by = excluded.updated_by, updated_at = now()'}`, [JSON.stringify(put), u.id]);
    for (const x of gone) await c.query('delete from docs where coll = $1 and id = $2', [x.coll, x.id]);
    return json({ ok: true });
  });
});

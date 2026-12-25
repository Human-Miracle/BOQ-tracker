// The bills and prices. Only sent to people who are signed in, once accounts are set up.
import { readFileSync } from 'node:fs';
import { guard, json, mode, mustUser, Refuse, tx } from '../server/core.mjs';

const js = ['boq', 'content', 'costs'].map(f => readFileSync(new URL(`../server/${f}.js`, import.meta.url), 'utf8')).join('\n');

export const GET = guard(async request => {
  const m = mode().mode;
  if (m === 'setup') throw new Refuse(503, 'The online database is not set up yet.', 'setup');
  if (m === 'account') await tx(c => mustUser(c, request));
  return new Response(js, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'private, no-store' } });
});

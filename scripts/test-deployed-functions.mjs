#!/usr/bin/env node
// Runs the "deployed function" test cases (C-19 … C-25 + AI smoke tests) against a real Supabase project.
// Owner: alaa. Prints one Markdown row per case, ready to paste into docs/tests/c-test-cases.md.
//
// Usage (PowerShell):
//   $env:SUPABASE_URL="https://<ref>.supabase.co"; $env:SUPABASE_ANON_KEY="<anon key>"
//   $env:TEST_EMAIL="tester@example.com"; $env:TEST_PASSWORD="<password>"
//   $env:SUPABASE_SERVICE_ROLE_KEY="<optional, only to read github_cache.fetched_at for C-24>"
//   node scripts/test-deployed-functions.mjs            # C-19…C-24 + AI smoke
//   node scripts/test-deployed-functions.mjs --rate-limit   # also C-25 (run only with GITHUB_TOKEN unset!)
//
// Secrets are read from the environment only and are never printed.

const URL_ = process.env.SUPABASE_URL?.replace(/\/$/, '');
const ANON = process.env.SUPABASE_ANON_KEY;
const EMAIL = process.env.TEST_EMAIL;
const PASSWORD = process.env.TEST_PASSWORD;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RUN_RATE_LIMIT = process.argv.includes('--rate-limit');
const TESTER = process.env.TESTER || 'alaa (script)';
const TODAY = new Date().toISOString().slice(0, 10);

if (!URL_ || !ANON || !EMAIL || !PASSWORD) {
  console.error('Set SUPABASE_URL, SUPABASE_ANON_KEY, TEST_EMAIL and TEST_PASSWORD first (see the header of this file).');
  process.exit(2);
}

const fn = (name) => `${URL_}/functions/v1/${name}`;
const rows = [];
let failures = 0;

function record(id, feature, expected, actual, pass) {
  if (!pass) failures++;
  rows.push(`| ${id} | ${feature} | ${expected} | ${actual.replace(/\|/g, '\\|')} | ${pass ? 'Pass' : 'Fail'} | ${TESTER} | ${TODAY} |`);
  console.error(`${pass ? 'PASS' : 'FAIL'} ${id}: ${actual}`);
}

async function call(name, { body, jwt, raw, method = 'POST', headers = {} } = {}) {
  const h = { apikey: ANON, ...headers };
  if (jwt) h.Authorization = `Bearer ${jwt}`;
  if (body !== undefined || raw !== undefined) h['Content-Type'] = 'application/json';
  const started = Date.now();
  const res = await fetch(fn(name), {
    method,
    headers: h,
    body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ms = Date.now() - started;
  let json = null;
  const text = await res.text();
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text, ms, headers: res.headers };
}

async function signIn() {
  const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Sign-in failed (${res.status}): ${data.error_description || data.msg || 'unknown error'}`);
  }
  return data.access_token;
}

async function cacheRow(username) {
  if (!SERVICE) return null;
  const res = await fetch(`${URL_}/rest/v1/github_cache?username=eq.${encodeURIComponent(username)}&select=fetched_at`, {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data[0]?.fetched_at ?? null;
}

const errCode = (r) => r.json?.error?.code ?? r.json?.code ?? r.json?.msg ?? '—';

async function main() {
  const jwt = await signIn();

  // C-19 happy path
  const c19 = await call('github-import', { jwt, body: { username: 'octocat' } });
  const repos19 = c19.json?.repos;
  record('C-19', 'Deployed function', '200, `{ repos: [...] }`',
    `${c19.status}, ${Array.isArray(repos19) ? `${repos19.length} repos (e.g. ${repos19[0]?.name})` : errCode(c19)}, ${c19.ms} ms`,
    c19.status === 200 && Array.isArray(repos19) && repos19.length > 0);

  // C-20 profile link
  const c20 = await call('github-import', { jwt, body: { username: 'https://github.com/octocat' } });
  const same = JSON.stringify(c20.json?.repos?.map((r) => r.name)) === JSON.stringify(repos19?.map((r) => r.name));
  record('C-20', 'Deployed function', 'Same result as C-19',
    `${c20.status}, ${same ? 'same repo list as C-19' : 'different result'}`, c20.status === 200 && same);

  // C-21 bad username + non-JSON body
  const c21a = await call('github-import', { jwt, body: { username: '-bad-' } });
  const c21b = await call('github-import', { jwt, raw: 'not json' });
  record('C-21', 'Deployed function', '400 `BAD_REQUEST`',
    `\`-bad-\` → ${c21a.status} ${errCode(c21a)}; non-JSON → ${c21b.status} ${errCode(c21b)}`,
    c21a.status === 400 && errCode(c21a) === 'BAD_REQUEST' && c21b.status === 400 && errCode(c21b) === 'BAD_REQUEST');

  // C-22 no Authorization header
  const c22 = await call('github-import', { body: { username: 'octocat' } });
  record('C-22', 'Deployed function', '401 from the gateway', `${c22.status} ${errCode(c22)}`, c22.status === 401);

  // C-23 CORS preflight
  const c23 = await call('github-import', {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization, content-type',
    },
  });
  const allowOrigin = c23.headers.get('access-control-allow-origin');
  const allowHeaders = c23.headers.get('access-control-allow-headers');
  record('C-23', 'CORS', '200 with `Access-Control-Allow-*` headers',
    `${c23.status}, allow-origin=${allowOrigin ?? 'missing'}, allow-headers=${allowHeaders ? 'present' : 'missing'}`,
    c23.status === 200 && !!allowOrigin && !!allowHeaders);

  // C-24 cache: same username twice
  const before = await cacheRow('octocat');
  const c24 = await call('github-import', { jwt, body: { username: 'octocat' } });
  const after = await cacheRow('octocat');
  const cacheNote = SERVICE
    ? `fetched_at before=${before}, after=${after}`
    : 'no service key, fetched_at not checked';
  const c24Pass = c24.status === 200 && (SERVICE ? before !== null && before === after : true);
  record('C-24', 'Cache', 'Second call answered from `github_cache`; `fetched_at` unchanged',
    `${c24.status}, ${c24.ms} ms (first call ${c19.ms} ms), ${cacheNote}`, c24Pass);

  // C-25 rate limit (opt-in: needs GITHUB_TOKEN unset on the server)
  if (RUN_RATE_LIMIT) {
    let hit = null;
    for (let i = 0; i < 70 && !hit; i++) {
      // Different usernames so the cache does not answer. Non-existent names still count against GitHub's limit.
      const r = await call('github-import', { jwt, body: { username: `pg-rl-${Date.now().toString(36)}-${i}` } });
      if (errCode(r) === 'RATE_LIMITED') hit = { i: i + 1, status: r.status };
    }
    record('C-25', 'Rate limit', '`RATE_LIMITED`',
      hit ? `RATE_LIMITED (${hit.status}) after ${hit.i} calls` : 'not reached after 70 calls', !!hit);
  }

  // AI smoke tests (member D's functions; deploy check only)
  const e1 = await call('ai-enhance', {
    jwt,
    body: { projectName: 'Todo App', description: 'a todo app with react where you add and remove tasks', techStack: ['React'] },
  });
  record('AI-1', 'ai-enhance deployed', '200 `{ suggestion }`',
    `${e1.status}, ${e1.json?.suggestion ? `suggestion of ${e1.json.suggestion.length} chars` : errCode(e1)}, ${e1.ms} ms`,
    e1.status === 200 && typeof e1.json?.suggestion === 'string');

  const e2 = await call('ai-enhance', { jwt, body: { description: '   ' } });
  record('AI-2', 'ai-enhance deployed', 'Empty description → 400 `BAD_REQUEST`', `${e2.status} ${errCode(e2)}`,
    e2.status === 400 && errCode(e2) === 'BAD_REQUEST');

  const e3 = await call('ai-enhance', { body: { description: 'x' } });
  record('AI-3', 'ai-enhance deployed', 'No JWT → 401', `${e3.status} ${errCode(e3)}`, e3.status === 401);

  const a1 = await call('ai-about', {
    jwt,
    body: { profile: { fullName: 'Test User', title: 'Frontend developer' }, skills: ['React', 'CSS'], projects: [{ name: 'Todo App' }] },
  });
  record('AI-4', 'ai-about deployed', '200 with generated About text',
    `${a1.status}, ${a1.json ? Object.keys(a1.json).join(',') : 'not JSON'} ${errCode(a1) !== '—' ? errCode(a1) : ''}`.trim(),
    a1.status === 200 && !a1.json?.error);

  console.log('\n| ID | Feature | Expected result | Actual result | Status | Tester | Date |');
  console.log('|---|---|---|---|---|---|---|');
  rows.forEach((r) => console.log(r));
  console.log(`\n${rows.length - failures}/${rows.length} passed`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(2);
});

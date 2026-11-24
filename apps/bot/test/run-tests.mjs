// Offline tests for the bot: no Discord, no GitHub, no network. Run with `npm test`.
import { generateKeyPairSync, sign } from 'node:crypto';
import assert from 'node:assert/strict';
import { setBackgroundRunner } from '../lib/background.js';

// Test keys and environment
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');
process.env.DISCORD_PUBLIC_KEY = rawPub;
process.env.ALLOWED_USER_IDS = '111';
process.env.GITHUB_TOKEN = 'test-token';
process.env.GITHUB_REPO = 'sahir/sahir-fyi';

const { POST, GET } = await import('../api/interactions.js');

// Capture background work and outgoing HTTP calls
let pending = [];
setBackgroundRunner((p) => pending.push(p));
const flush = async () => { await Promise.all(pending); pending = []; };

let calls = [];
let routes = {};
globalThis.fetch = async (url, init = {}) => {
  const call = { url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null };
  calls.push(call);
  for (const [pattern, handler] of Object.entries(routes)) {
    if (call.url.includes(pattern)) {
      const { status = 200, body = {} } = handler(call);
      return new Response(JSON.stringify(body), { status });
    }
  }
  return new Response('{}', { status: 200 });
};
const reset = () => { calls = []; routes = {}; pending = []; };

function signed(body, { badSig = false } = {}) {
  const raw = JSON.stringify(body);
  const ts = String(Math.floor(Date.now() / 1000));
  let sig = sign(null, Buffer.from(ts + raw), privateKey).toString('hex');
  if (badSig) sig = sig.replace(/^./, (c) => (c === 'a' ? 'b' : 'a'));
  return new Request('https://bot.test/api/interactions', {
    method: 'POST',
    headers: { 'x-signature-ed25519': sig, 'x-signature-timestamp': ts, 'content-type': 'application/json' },
    body: raw,
  });
}
const base = { application_id: 'app1', token: 'tok1', member: { user: { id: '111' } } };
const cmd = (sub, options = [], resolved) => ({
  ...base, type: 2, data: { name: 'site', options: [{ type: 1, name: sub, options }], ...(resolved ? { resolved } : {}) },
});

let passed = 0;
async function test(name, fn) {
  reset();
  await fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

await test('health check answers GET', async () => {
  assert.equal(GET().status, 200);
});

await test('rejects a bad signature', async () => {
  const res = await POST(signed({ type: 1 }, { badSig: true }));
  assert.equal(res.status, 401);
});

await test('answers Discord PING with PONG', async () => {
  const res = await POST(signed({ type: 1 }));
  assert.deepEqual(await res.json(), { type: 1 });
});

await test('refuses anyone who is not the owner', async () => {
  const res = await POST(signed({ ...cmd('help'), member: { user: { id: '999' } } }));
  const body = await res.json();
  assert.equal(body.type, 4);
  assert.equal(body.data.flags, 64);
  assert.match(body.data.content, /only takes instructions from the site owner/);
  assert.equal(calls.length, 0);
});

await test('/site help replies privately', async () => {
  const body = await (await POST(signed(cmd('help')))).json();
  assert.equal(body.type, 4);
  assert.equal(body.data.flags, 64);
  assert.match(body.data.content, /How to use the site bot/);
});

await test('/site edit dispatches a new change with a bot branch', async () => {
  const res = await POST(signed(cmd('edit', [{ name: 'request', value: 'Add the December news post' }])));
  assert.equal((await res.json()).type, 5);
  await flush();
  const dispatch = calls.find((c) => c.url.endsWith('/repos/sahir/sahir-fyi/dispatches'));
  assert.ok(dispatch, 'dispatch was sent');
  assert.equal(dispatch.body.event_type, 'site-edit');
  const p = dispatch.body.client_payload;
  assert.equal(p.mode, 'new');
  assert.equal(p.request, 'Add the December news post');
  assert.match(p.branch, /^bot\/[a-z0-9-]{1,40}$/);
  assert.ok(Object.keys(p).length <= 10, 'GitHub allows at most 10 payload keys');
  const edit = calls.find((c) => c.method === 'PATCH' && c.url.includes('/webhooks/app1/tok1/messages/@original'));
  assert.match(edit.body.content, /Working on it/);
});

await test('/site edit passes an attached image through', async () => {
  const resolved = { attachments: { a1: { url: 'https://cdn.discordapp.com/x/photo.jpg', filename: 'photo.jpg', content_type: 'image/jpeg' } } };
  await POST(signed(cmd('edit', [{ name: 'request', value: 'Use this photo on About' }, { name: 'image', value: 'a1' }], resolved)));
  await flush();
  const p = calls.find((c) => c.url.endsWith('/dispatches')).body.client_payload;
  assert.equal(p.image_url, 'https://cdn.discordapp.com/x/photo.jpg');
  assert.equal(p.image_name, 'photo.jpg');
});

await test('/site edit rejects a non image attachment', async () => {
  const resolved = { attachments: { a1: { url: 'https://cdn.discordapp.com/x/a.pdf', filename: 'a.pdf', content_type: 'application/pdf' } } };
  const body = await (await POST(signed(cmd('edit', [{ name: 'request', value: 'x' }, { name: 'image', value: 'a1' }], resolved)))).json();
  assert.match(body.data.content, /has to be an image/);
  assert.equal(calls.length, 0);
});

const button = (custom_id) => ({ ...base, type: 3, data: { custom_id }, message: { content: 'Change ready (PR #7)' } });

await test('Tweak opens a form', async () => {
  const body = await (await POST(signed(button('tweak:7:bot/abc123')))).json();
  assert.equal(body.type, 9);
  assert.equal(body.data.custom_id, 'tweakmodal:7:bot/abc123');
});

await test('submitting the Tweak form dispatches a tweak on the same branch', async () => {
  const modal = { ...base, type: 5, data: { custom_id: 'tweakmodal:7:bot/abc123', components: [{ type: 1, components: [{ custom_id: 'request', value: 'Shorter heading' }] }] } };
  await POST(signed(modal));
  await flush();
  const p = calls.find((c) => c.url.endsWith('/dispatches')).body.client_payload;
  assert.deepEqual([p.mode, p.branch, p.pr, p.request], ['tweak', 'bot/abc123', '7', 'Shorter heading']);
});

await test('buttons with tampered ids are ignored', async () => {
  const body = await (await POST(signed(button('approve:7:main')))).json();
  assert.match(body.data.content, /out of date/);
  assert.equal(calls.length, 0);
});

const prRoute = (overrides = {}) => () => ({ body: { number: 7, state: 'open', merged: false, title: 'Site edit: x', base: { ref: 'dev' }, head: { ref: 'bot/abc123', sha: 'sha7' }, ...overrides } });

await test('Approve does not merge while checks are pending', async () => {
  routes['/pulls/7/merge'] = () => { throw new Error('should not merge'); };
  routes['/pulls/7'] = prRoute();
  routes['/commits/sha7/check-runs'] = () => ({ body: { check_runs: [{ name: 'Site checks', status: 'in_progress', conclusion: null }] } });
  const res = await POST(signed(button('approve:7:bot/abc123')));
  assert.equal((await res.json()).type, 6);
  await flush();
  const edit = calls.find((c) => c.method === 'PATCH' && c.url.includes('@original'));
  assert.match(edit.body.content, /still running/);
  assert.equal(edit.body.components, undefined, 'buttons stay so it can be retried');
});

await test('Approve does not merge when checks failed', async () => {
  routes['/pulls/7/merge'] = () => { throw new Error('should not merge'); };
  routes['/pulls/7'] = prRoute();
  routes['/commits/sha7/check-runs'] = () => ({ body: { check_runs: [{ name: 'Site checks', status: 'completed', conclusion: 'failure' }] } });
  await POST(signed(button('approve:7:bot/abc123')));
  await flush();
  assert.match(calls.find((c) => c.url.includes('@original')).body.content, /checks failed/);
});

await test('Approve merges into dev once checks pass and removes the buttons', async () => {
  routes['/pulls/7/merge'] = () => ({ body: { merged: true } });
  routes['/pulls/7'] = prRoute();
  routes['/commits/sha7/check-runs'] = () => ({ body: { check_runs: [{ name: 'Site checks', status: 'completed', conclusion: 'success' }, { name: 'Bot tests', status: 'completed', conclusion: 'success' }] } });
  await POST(signed(button('approve:7:bot/abc123')));
  await flush();
  const merge = calls.find((c) => c.url.endsWith('/pulls/7/merge'));
  assert.equal(merge.method, 'PUT');
  assert.equal(merge.body.sha, 'sha7');
  const edit = calls.find((c) => c.url.includes('@original'));
  assert.match(edit.body.content, /\*\*Approved\.\*\*/);
  assert.deepEqual(edit.body.components, []);
});

await test('Approve refuses a PR that is not a bot change into dev', async () => {
  routes['/pulls/7'] = prRoute({ base: { ref: 'main' } });
  await POST(signed(button('approve:7:bot/abc123')));
  await flush();
  assert.ok(!calls.some((c) => c.url.endsWith('/merge')));
  assert.match(calls.find((c) => c.url.includes('@original')).body.content, /will not merge/);
});

await test('Discard closes the PR and deletes the branch', async () => {
  routes['/pulls/7'] = prRoute();
  routes['/git/refs/heads/bot/abc123'] = () => ({ status: 204, body: {} });
  await POST(signed(button('discard:7:bot/abc123')));
  await flush();
  assert.ok(calls.some((c) => c.method === 'PATCH' && c.url.endsWith('/pulls/7') && c.body.state === 'closed'));
  assert.ok(calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/git/refs/heads/bot/abc123')));
});

await test('/site golive waits for green checks before merging dev into main', async () => {
  routes['/pulls?state=open&base=main'] = () => ({ body: [] });
  routes['/compare/main...dev'] = () => ({ body: { ahead_by: 2 } });
  routes['/repos/sahir/sahir-fyi/pulls'] = (c) => (c.method === 'POST' ? { body: { number: 9, html_url: 'https://github.com/x/9', head: { sha: 'sha9' } } } : { body: [] });
  routes['/commits/sha9/check-runs'] = () => ({ body: { check_runs: [] } });
  await POST(signed(cmd('golive')));
  await flush();
  assert.ok(calls.some((c) => c.method === 'POST' && c.url.endsWith('/pulls') && c.body.head === 'dev' && c.body.base === 'main'));
  assert.ok(!calls.some((c) => c.url.endsWith('/merge')));
  assert.match(calls.find((c) => c.url.includes('@original')).body.content, /not started yet/);
});

await test('/site golive says so when there is nothing to release', async () => {
  routes['/pulls?state=open&base=main'] = () => ({ body: [] });
  routes['/compare/main...dev'] = () => ({ body: { ahead_by: 0 } });
  await POST(signed(cmd('golive')));
  await flush();
  assert.match(calls.find((c) => c.url.includes('@original')).body.content, /Nothing to release/);
});

await test('/site status lists waiting bot changes', async () => {
  routes['/pulls?state=open&base=dev'] = () => ({ body: [
    { number: 7, title: 'Site edit: news', html_url: 'https://github.com/x/7', head: { ref: 'bot/abc' } },
    { number: 8, title: 'Manual change', html_url: 'https://github.com/x/8', head: { ref: 'feature' } },
  ] });
  routes['/compare/main...dev'] = () => ({ body: { ahead_by: 1 } });
  await POST(signed(cmd('status')));
  await flush();
  const content = calls.find((c) => c.url.includes('@original')).body.content;
  assert.match(content, /#7 Site edit: news/);
  assert.doesNotMatch(content, /Manual change/);
  assert.match(content, /1 commit ahead/);
});

console.log(`\n${passed} tests passed`);

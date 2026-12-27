import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { memoryDB, fixture } from './simulation.mjs';
import worker from '../src/worker.mjs';
import { one, run } from '../src/ledger.mjs';
import { deliver } from '../src/operations.mjs';

function setup(t) {
  const site = JSON.parse(readFileSync(new URL('../sites/example.json', import.meta.url)));
  const inbox = [];
  const env = {
    ...fixture(site),
    MODE: 'prod',
    PAYMENTS: 'paused',
    DB: memoryDB(),
    OWNER: 'owner@example.org',
    LINK_SECRET: crypto.randomUUID(),
    SENDER: 'support@example.org',
    EMAIL: {
      send(message) {
        inbox.push(message);
        return { messageId: 'ok' };
      },
    },
  };
  t.after(() => env.DB.close());
  const post = (path, data = {}, headers = {}) =>
    worker.fetch(
      new Request(site.origin + '/partners/api/' + path, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'content-type': 'application/json', origin: site.origin, ...headers },
      }),
      env,
    );
  const apply = (overrides = {}) =>
    post('apply', {
      category: 'video',
      kind: 'sponsored',
      email: 'user@example.net',
      url: 'https://example.net/',
      name: 'Editor',
      tagline: 'Edit your short',
      pricing: 'Free',
      consent: true,
      acceptTerms: true,
      ...overrides,
    });
  const signIn = async () => {
    await post('auth/start', { email: env.OWNER });
    const token = inbox.at(-1).text.match(/#([a-f0-9]{64})/)[1];
    const res = await post('auth/finish', { token });
    assert.equal(res.status, 200);
    const header = res.headers.get('set-cookie');
    assert.match(header, /HttpOnly; Secure; SameSite=Strict/);
    return { token, headers: { cookie: header.split(';')[0] } };
  };
  return { post, env, inbox, apply, signIn };
}
test('only a single-use owner link can start a production review session', async (t) => {
  const { post, env, inbox, signIn } = setup(t);
  assert.equal((await post('admin/list', {}, { authorization: 'Bearer ' + env.ADMIN_KEY })).status, 403);
  await post('auth/start', { email: 'unrelated@example.net' });
  assert.equal(inbox.length, 0);
  const { headers, token } = await signIn();
  assert.equal((await post('auth/finish', { token })).status, 403);
  assert.equal((await post('admin/list', {}, headers)).status, 200);
  assert.equal(
    (await post('admin/list', {}, { ...headers, origin: 'https://foreign.example.net' })).status,
    403,
  );
  await post('auth/logout', {}, headers);
  assert.equal((await post('admin/list', {}, headers)).status, 403);
});
test('no invitations or holds during payment review, editorial stays independent', async (t) => {
  const { apply, post, env, inbox, signIn } = setup(t);
  assert.equal((await apply({ acceptTerms: false })).status, 400);
  const { id, token } = await (await apply()).json();
  assert.equal(inbox.length, 2);
  assert.ok(inbox[1].text.includes('/status/#' + token));
  assert.ok(!inbox[0].text.includes(token));
  await deliver(env, Math.floor(Date.now() / 1000));
  assert.equal(inbox.length, 2);
  const { headers } = await signIn();
  const act = (id) => post('admin/change', { id, action: 'approve' }, headers);
  assert.equal((await act(id)).status, 409);
  assert.equal((await one(env.DB, 'SELECT deadline FROM applications WHERE id=?', id)).deadline, null);
  assert.equal((await post('checkout', {}, { 'x-application-key': token })).status, 403);
  const editorial = await (await apply({ kind: 'editorial' })).json();
  assert.equal((await act(editorial.id)).status, 200);
  assert.equal(
    (await one(env.DB, 'SELECT status FROM applications WHERE id=?', editorial.id)).status,
    'editorial',
  );
  env.PAYMENTS = 'enabled';
  env.WAFFO_MODE = 'test';
  env.WAFFO_PRIVATE_KEY = 'mock';
  assert.equal((await act(id)).status, 409);
  env.WAFFO_MODE = 'prod';
  assert.equal((await act(id)).status, 200);
  assert.equal(inbox.filter((m) => m.subject.includes('Placement approved')).length, 1);
});
test('production receipt only once after confirmed delivery and opt-in', async (t) => {
  const { apply, post, env } = setup(t);
  const { id, token } = await (await apply()).json();
  const receipt = async (analytics = true) =>
    (await post('receipt', { analytics }, { 'x-application-key': token })).json();
  assert.deepEqual(await receipt(), {});
  await run(
    env.DB,
    "UPDATE applications SET status='live',order_id='paid',ends=unixepoch()+500 WHERE id=?",
    id,
  );
  assert.deepEqual(await receipt(), {});
  await run(env.DB, "INSERT INTO events VALUES('order.completed','ev',?,'paid',unixepoch())", id);
  assert.deepEqual(await receipt(false), {});
  const sale = await receipt();
  assert.match(sale.transaction, /^[a-f0-9]{64}$/);
  assert.equal(sale.amount, 990);
  assert.deepEqual(await receipt(), {});
});
test('real UI pages inject analytics once, use no-store and contain no account secrets', async (t) => {
  const { env } = setup(t);
  Object.assign(env, {
    ANALYTICS_PATH: '/site-analytics.js',
    GA_ID: 'G-EXAMPLE',
    ASSETS: {
      fetch: () => new Response(readFileSync(new URL('../public/index.html', import.meta.url))),
    },
  });
  env.SITE = { ...env.SITE, name: 'OpenSourceAdobe' };
  for (const path of ['', 'pricing/', 'terms/', 'admin/', 'status/']) {
    const response = await worker.fetch(new Request(env.SITE.origin + '/partners/' + path), env);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(html.split('site-analytics.js').length, 2);
    assert.ok(html.includes('id="brand" href="/"'));
    assert.ok(html.includes('OpenSource<span>Adobe</span>'));
    assert.ok(html.includes('href="/partners/?kind=sponsored">Sponsor a tool</a>'));
    assert.match(response.headers.get('content-security-policy'), /font-src 'self'/);
    assert.ok(!html.includes(env.LINK_SECRET) && !html.includes(env.OWNER));
    if (path === 'pricing/') {
      assert.match(html, /\$9\.90 USD/);
      assert.ok(html.indexOf('Sponsored placement ·') < html.indexOf('Editorial suggestion · Free'));
      assert.match(html, /We may not be able to respond to every submission/);
      assert.match(html, /href="\/partners\/\?kind=editorial"/);
    }
    if (path === '') {
      assert.match(html, /value="sponsored" checked/);
      assert.doesNotMatch(html, /value="editorial" checked/);
      assert.match(html, /No guarantee of a reply, timeline or publication/);
    }
    if (path === 'terms/') assert.match(html, /Cancellations and refunds/);
  }
});

test('only verified live sponsor payments can be sent, retries share a transaction, browser cannot duplicate', async (t) => {
  const { attribute, flush } = await import('../src/measurement.mjs');
  const { env, apply, post } = setup(t);
  Object.assign(env, { GA_ID: 'G-EXAMPLE', GA_API_SECRET: 'dummy' });
  const { id, token } = await (await apply()).json();
  const now = Math.floor(Date.now() / 1000);
  const row = { id, status: 'approved', deadline: now + 3600, kind: 'sponsored' };
  const info = { client: '123.1712345678', session: String(now), consent: true };
  const lookup = () => one(env.DB, 'SELECT 1 FROM ga_checkout WHERE app=?', id);
  await attribute({ ...env, MODE: 'sandbox' }, row, info, now);
  assert.ok(!(await lookup()));
  await attribute(env, row, info, now);
  assert.ok(await lookup());
  await attribute(env, row, { ...info, consent: false }, now);
  assert.ok(!(await lookup()));
  await attribute(env, row, { ...info, client: 'x@example.net' }, now);
  assert.ok(!(await lookup()));
  await attribute(env, row, info, now);
  const sent = [];
  const deliverMock = async (url, req) => {
    sent.push(JSON.parse(req.body));
    return new Response(null, { status: sent.length === 1 ? 503 : 204 });
  };
  await run(
    env.DB,
    "UPDATE applications SET status='live',starts=?,ends=?,order_id='test-order' WHERE id=?",
    now,
    now + 2000,
    id,
  );
  await flush(env, now, deliverMock);
  assert.equal(sent.length, 0);
  await run(env.DB, "INSERT INTO events VALUES('order.completed','ev',?,'test-order',?)", id, now);
  const receipt = async () =>
    (await post('receipt', { analytics: true }, { 'x-application-key': token })).json();
  assert.deepEqual(await receipt(), {});
  for (const offset of [0, 60, 901, 1900]) await flush(env, now + offset, deliverMock);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[0], sent[1]);
  assert.equal(sent[0].events[0].name, 'purchase');
  assert.match(sent[0].events[0].params.transaction_id, /^[a-f0-9]{64}$/);
  assert.equal(sent[0].events[0].params.value, 9.9);
  assert.doesNotMatch(JSON.stringify(sent), /example.net|test-order|Editor|dummy/);
  assert.ok(!(await lookup()));
  assert.deepEqual(await receipt(), {});
  const pvuv = async () =>
    (await post('receipt', { analytics: true, destination: 'pvuv' }, { 'x-application-key': token })).json();
  assert.deepEqual(await pvuv(), { amount: 990, currency: 'USD' });
  assert.deepEqual(await pvuv(), {});
  assert.deepEqual(await receipt(), {});
});

test('a PVUV claim requires an authorized, confirmed live sale and cannot consume the GA receipt', async (t) => {
  const { env, apply, post } = setup(t);
  const { id, token } = await (await apply()).json();
  const headers = { 'x-application-key': token };
  const pvuv = async (analytics = true) =>
    (await post('receipt', { analytics, destination: 'pvuv' }, headers)).json();
  assert.equal((await post('receipt', { analytics: true, destination: 'pvuv' })).status, 403);
  assert.deepEqual(await pvuv(), {});
  await run(env.DB, "UPDATE applications SET status='live',ends=unixepoch()+600,order_id='paid' WHERE id=?", id);
  await run(env.DB, "INSERT INTO events VALUES('order.completed','ev',?,'wrong-order',unixepoch())", id);
  assert.deepEqual(await pvuv(), {});
  await run(env.DB, "INSERT INTO events VALUES('order.completed','matched',?,'paid',unixepoch())", id);
  assert.deepEqual(await pvuv(false), {});
  const claims = await Promise.all([pvuv(), pvuv()]);
  assert.deepEqual(claims.filter(r => r.amount), [{ amount: 990, currency: 'USD' }]);
  const ga = await (await post('receipt', { analytics: true }, headers)).json();
  assert.match(ga.transaction, /^[a-f0-9]{64}$/);
  assert.deepEqual(await pvuv(), {});
});

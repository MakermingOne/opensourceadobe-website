import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { memoryDB, fixture, simulate, payment } from './simulation.mjs';
import { handler } from '../src/worker.mjs';
import { record, one, run, expire } from '../src/ledger.mjs';
import { checkSite } from '../src/config.mjs';
import { validPayment } from '../src/waffo.mjs';

const site = (name) =>
  checkSite(JSON.parse(readFileSync(new URL('../sites/' + name + '.json', import.meta.url))));
function setup(t, name = 'directory') {
  const env = { ...fixture(site(name)), DB: memoryDB() };
  t.after(() => env.DB.close());
  const origin = 'http://127.0.0.1:8812',
    db = env.DB;
  const admin = { authorization: 'Bearer ' + env.ADMIN_KEY };
  const api = async (path, data, extra = {}, actor = env) => {
    const res = await handler(simulate)(
      new Request(origin + '/partners/api/' + path, {
        headers: { origin, 'content-type': 'application/json', ...extra },
        method: data ? 'POST' : 'GET',
        body: data ? JSON.stringify(data) : undefined,
      }),
      actor,
    );
    return {
      code: res.status,
      ...(res.ok && path.startsWith('cards') ? { cards: await res.json() } : await res.json()),
    };
  };
  const submit = (more = {}) =>
    api('apply', {
      name: 'Proof',
      email: 'review@example.com',
      tagline: 'Crop a proof',
      url: 'https://proof.example.org',
      pricing: 'Freemium',
      category: env.SITE.categories[0].id,
      kind: 'sponsored',
      consent: true,
      ...more,
    });
  const decide = (id, action = 'approve') => api('admin/change', { id, action }, admin);
  const row = (id) => one(db, 'SELECT * FROM applications WHERE id=?', id);
  const start = async () => {
    const { token, id } = await submit();
    const auth = { 'x-application-key': token };
    assert.equal((await decide(id)).code, 200);
    assert.equal((await api('checkout', {}, auth)).code, 200);
    return { auth, id, app: await row(id) };
  };
  return { env, db, api, submit, decide, row, start, admin };
}
test('no checkout before approval, no public disclosure of contacts or bearer secrets', async (t) => {
  const { api, submit, decide } = setup(t);
  const { token, id } = await submit({ price: 1, days: 100 });
  const headers = { 'x-application-key': token };
  assert.equal((await api('checkout', {}, headers)).code, 409);
  assert.equal((await api('status', {})).code, 403);
  assert.equal((await api('admin/change', { id, action: 'approve' })).code, 403);
  assert.equal((await api('admin/list', {})).code, 403);
  assert.equal((await api('admin/list', {}, { origin: 'https://other.example.org' })).code, 403);
  await decide(id);
  const status = await api('status', {}, headers);
  assert.equal(status.price, 990);
  assert.equal(status.days, 30);
  assert.equal(status.email, undefined);
  assert.equal(status.checkout_url, undefined);
  assert.equal(status.token_hash, undefined);
  assert.deepEqual((await api('cards?page=/alternatives/')).cards, []);
});
test('editorial review never grants a sponsor slot or accepts checkout', async (t) => {
  const { submit, api, decide, row } = setup(t);
  const { id, token } = await submit({ kind: 'editorial' });
  await decide(id);
  assert.equal((await row(id)).status, 'editorial');
  assert.equal((await api('checkout', {}, { 'x-application-key': token })).code, 403);
  assert.equal((await decide((await submit()).id)).code, 200);
});
test('duplicate domain, untrusted link, invalid group, hidden spam field and missing consent', async (t) => {
  const { submit } = setup(t);
  for (const fields of [
    { url: 'javascript:void(0)' },
    { url: 'https://a:b@example.org' },
    { category: 'ads' },
    { fax: 'spam' },
    { consent: false },
  ])
    assert.equal((await submit(fields)).code, 400);
  assert.equal((await submit()).code, 201);
  assert.equal((await submit({ url: 'https://www.proof.example.org/2' })).code, 409);
});
test('one reservation per category, expired hold releases slot, late payment never displaces another', async (t) => {
  const { env, submit, decide, db, row, api } = setup(t);
  const a = await submit(),
    b = await submit({ url: 'https://different.example.org' });
  const results = await Promise.all([decide(a.id), decide(b.id)]);
  assert.deepEqual(results.map((x) => x.code).sort(), [200, 409]);
  const [winner, other] = results[0].code === 200 ? [a, b] : [b, a];
  await api('checkout', {}, { 'x-application-key': winner.token });
  const app = await row(winner.id),
    { order, event } = payment(app, env);
  await run(db, 'UPDATE applications SET deadline=0 WHERE id=?', winner.id);
  assert.equal((await decide(other.id)).code, 200);
  assert.equal(await record(db, event, app, order, env, 123), 'attention');
  assert.equal((await row(other.id)).status, 'approved');
});
test('verified launch, public fields, route targeting, counts, expiry and receipt replay', async (t) => {
  const { api, start, db, env, row } = setup(t);
  const { id, auth, app } = await start(),
    { order, event } = payment(app, env),
    now = Math.floor(Date.now() / 1000);
  assert.equal((await api('status', {}, auth)).status, 'checkout');
  await record(db, event, app, order, env, now);
  await record(db, event, app, order, env, now + 1);
  await record(db, { ...event, eventId: 'retry' }, app, order, env, now + 2);
  assert.equal((await row(id)).ends, now + 30 * 86400);
  const { cards } = await api('cards?page=/apps/document/');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].email, undefined);
  assert.equal((await api('cards?page=/apps/image/')).cards.length, 0);
  await api('count', { type: 'views', page: '/apps/document/', id });
  assert.equal((await api('status', {}, auth)).stats[0].views, 1);
  assert.equal((await api('count', { type: 'clicks', page: '/', id })).code, 404);
  await expire(db, now + 30 * 86400);
  await record(db, event, app, order, env, now + 31 * 86400);
  assert.equal((await row(id)).status, 'expired');
  assert.deepEqual((await api('cards?page=/apps/document/')).cards, []);
});
for (const reversal of ['refund.succeeded', 'chargeback.filed'])
  test('out of order ' + reversal + ' cannot reactivate', async (t) => {
    const { start, db, env, row } = setup(t);
    const { id, app } = await start(),
      { event, order } = payment(app, env, reversal);
    await record(db, event, app, order, env, 100);
    await record(db, payment(app, env).event, app, order, env, 101);
    assert.equal((await row(id)).status, 'reversed');
  });
test('wrong merchant, currency, tier, amount, status, mode or signature rejected', async (t) => {
  const { start, env, api } = setup(t);
  const { app } = await start(),
    { order, event } = payment(app, env);
  for (const change of [
    { currency: 'EUR' },
    { paymentStatus: 'failed' },
    { chargedAmount: '1.99' },
    { orderMerchantExternalId: 'other' },
    { orderStatus: 'pending' },
  ])
    assert.equal(validPayment({ ...event, data: { ...event.data, ...change } }, app, order, env), false);
  for (const change of [
    { store: { id: 'other' } },
    { testMode: true },
    { onetimeProduct: { id: 'other' } },
  ])
    assert.equal(validPayment(event, app, { ...order, ...change }, env), false);
  assert.equal(validPayment(event, app, order, { ...env, WAFFO_MERCHANT: 'other' }), false);
  const forged = new Request(env.SITE.origin + '/partners/api/webhook', {
    method: 'POST',
    body: JSON.stringify(event),
    headers: { 'x-waffo-signature': 'invalid' },
  });
  assert.equal((await handler()(forged, { ...env, MODE: 'test', DB: memoryDB() })).status, 401);
  assert.equal((await api('simulate', {})).code, 403);
});
test('same workflow with a second site and database isolation', async (t) => {
  const { api, start, env } = setup(t, 'example');
  const { auth } = await start();
  assert.equal((await api('simulate', {}, auth)).status, 'live');
  assert.equal((await api('cards?page=/video/')).cards.length, 1);
  assert.equal(
    (await api('cards?page=/video/', null, {}, { ...env, SITE: site('directory') })).code,
    503,
  );
  assert.equal((await api('simulate', {}, auth, { ...env, MODE: 'prod' })).code, 403);
});
test('only the standalone loopback preview can simulate checkout', async (t) => {
  const { env } = setup(t);
  const result = await handler()(new Request('http://127.0.0.1/partners/api/site'), env);
  assert.equal(result.status, 403);
});

test('checkout pause blocks renewals and invalidates no existing records', async (t) => {
  const { env, start, api } = setup(t);
  const { auth } = await start();
  env.PAYMENTS = 'paused';
  assert.equal((await api('checkout', {}, auth)).code, 403);
  assert.equal((await api('status', {}, auth)).status, 'checkout');
});
test('valid tax does not change the base amount or allow a discount', async (t) => {
  const { env, start } = setup(t);
  const { app } = await start();
  const { event, order } = payment(app, env);
  event.data.listPrice = { subtotal: '9.90', taxAmount: '0.99', total: '10.89' };
  event.data.chargedAmount = '10.89';
  assert.equal(validPayment(event, app, order, env), true);
  event.data.listPrice.discountAmount = '0.01';
  assert.equal(validPayment(event, app, order, env), false);
});
test('a configured host must explicitly select analytics for all production UI pages', async () => {
  const env = {
    MODE: 'prod',
    SITE: site('directory'),
    ASSETS: { fetch: () => new Response('<!--metrics-->') },
  };
  for (const path of ['', 'status/', 'admin/']) {
    const request = new Request(env.SITE.origin + '/partners/' + path);
    assert.equal((await handler()(request, env)).status, 503);
    const response = await handler()(request, {
      ...env,
      ANALYTICS_PATH: '/site-analytics.js',
      GA_ID: 'G-EXAMPLE',
    });
    assert.equal(response.status, 200);
    assert.equal((await response.text()).match(/site-analytics.js/g).length, 1);
  }
});

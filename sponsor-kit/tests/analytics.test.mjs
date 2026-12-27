import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
async function openStatus(status, { sandbox = false, optOut = false, confirmed = true } = {}) {
  const buttons = [], ga = [], pvuv = [], receipts = [];
  const sessionStorage = { getItem: () => 'private-key' };
  const location = { pathname: '/partners/status/', assign() {} };
  const document = {
    querySelector: () => null,
    getElementById: id => id === '__gaOptOutExtension' ? null : { replaceChildren() {}, append() {} },
    createElement(tag) {
      const element = { append() {} };
      if (tag === 'button') buttons.push(element);
      return element;
    },
  };
  const window = {
    sitePrivacy: {
      get: () => optOut ? 'rejected' : 'accepted',
      withPVUV: fn => fn((...args) => pvuv.push(args)),
    },
    gtag: (...args) => { ga.push(args); args[2]?.event_callback?.(); },
  };
  window.self = window.top = window;
  const fetch = async (path, req) => {
    const data = req.body && JSON.parse(req.body);
    if (path.endsWith('/receipt')) receipts.push(data.destination || 'ga');
    const result = {
      site: { payments: true, sandbox, currency: 'USD', price: 990 },
      status: { status, kind: 'sponsored', price: 990, pages: '{}', name: 'private-name' },
      checkout: { url: 'https://pancake.waffo.ai/secret' },
      receipt: data?.destination === 'pvuv' && confirmed ? { amount: 990, currency: 'USD' } : {},
    }[path.split('/').pop()];
    return { ok: true, json: async () => result };
  };
  await runInNewContext(app, { window, location, sessionStorage, document, fetch, URL, setTimeout, clearTimeout });
  return { buttons, ga, pvuv, receipts };
}

test('approval, checkout and redirect send only event names to PVUV', async () => {
  const { buttons, pvuv, ga } = await openStatus('approved');
  await buttons.find(b => b.textContent === 'Pay $9.90').onclick();
  const names = ['partner_status_approved', 'sponsor_checkout', 'sponsor_redirect'];
  assert.deepEqual(pvuv, names.map(name => ['event', name]));
  assert.deepEqual(ga.map(event => event[1]), names);
});

test('PVUV reports a verified $9.90 once even when GA has already handled the order', async () => {
  const { ga, pvuv, receipts } = await openStatus('live');
  assert.deepEqual(receipts.sort(), ['ga', 'pvuv']);
  assert.deepEqual(ga.map(event => event[1]), ['partner_status_live']);
  assert.deepEqual(JSON.parse(JSON.stringify(pvuv)), [
    ['event', 'partner_status_live'],
    ['event', 'purchase', { revenue: 9.9, currency: 'USD' }],
  ]);
  const unconfirmed = await openStatus('live', { confirmed: false });
  assert.deepEqual(unconfirmed.pvuv, [['event', 'partner_status_live']]);
  for (const settings of [{ optOut: true }, { sandbox: true }]) {
    const skipped = await openStatus('live', settings);
    assert.deepEqual([skipped.pvuv, skipped.ga, skipped.receipts], [[], [], []]);
  }
});

import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { record, one } from '../src/ledger.mjs';

export function memoryDB(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec(readFileSync(new URL('../migrations/0001.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0002.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0003.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/0004.sql', import.meta.url), 'utf8'));
  function prepare(sql, args = []) {
    const q = db.prepare(sql);
    return {
      bind: (...values) => prepare(sql, values),
      first: () => q.get(...args) ?? null,
      all: () => ({ results: q.all(...args) }),
      run: () => {
        const changes = () => db.prepare('SELECT total_changes() AS n').get().n;
        const before = changes();
        const meta = q.run(...args);
        return { meta: { ...meta, changes: changes() - before } };
      },
    };
  }
  return {
    prepare,
    close: () => db.close(),
    batch(list) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = list.map((x) => x.run());
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
export const fixture = (site) => ({
  SITE: site,
  MODE: 'demo',
  ADMIN_KEY: crypto.randomUUID(),
  PAYMENTS: 'enabled',
  WAFFO_STORE: 'TEST_STORE',
  WAFFO_MERCHANT: 'TEST_MERCHANT',
  WAFFO_PRODUCT: 'TEST_PRODUCT',
});
export function payment(row, env, kind = 'order.completed') {
  const id = 'local-' + row.id,
    amount = (row.price / 100).toFixed(2);
  const order = {
    id,
    store: { id: env.WAFFO_STORE },
    currency: 'USD',
    onetimeProduct: { id: env.WAFFO_PRODUCT },
    status: 'completed',
    testMode: env.MODE === 'test',
  };
  const event = {
    eventId: crypto.randomUUID(),
    mode: env.MODE,
    storeId: env.WAFFO_STORE,
    eventType: kind,
    data: {
      orderId: id,
      orderMerchantExternalId: row.id,
      currency: 'USD',
      orderStatus: 'completed',
      paymentStatus: 'succeeded',
      listPrice: { total: amount, subtotal: amount, taxAmount: '0.00' },
      chargedAmount: amount,
    },
  };
  return { event, order };
}
export async function simulate(db, id, env, now) {
  const row = await one(db, 'SELECT * FROM applications WHERE id=?', id);
  const { event, order } = payment(
    row,
    env,
    row.status === 'live' ? 'refund.succeeded' : 'order.completed',
  );
  return Response.json({ status: await record(db, event, row, order, env, now) });
}

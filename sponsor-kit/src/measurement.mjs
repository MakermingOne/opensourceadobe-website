import { createHash } from 'node:crypto';
import { all, one, run } from './ledger.mjs';

export const enabled = (env) =>
  env.MODE === 'prod' && !!env.GA_API_SECRET && /^G-[A-Z0-9]+$/.test(env.GA_ID);
export const transaction = (id) =>
  createHash('sha256')
    .update('sponsor|' + id)
    .digest('hex');

export async function attribute(env, row, info, now) {
  if (
    !enabled(env) ||
    row.kind !== 'sponsored' ||
    !['approved', 'checkout'].includes(row.status) ||
    row.deadline <= now
  )
    return;
  if (
    !info?.consent ||
    info.consent !== true ||
    typeof info.client !== 'string' ||
    !/^\d{1,12}\.\d{8,12}$/.test(info.client) ||
    typeof info.session !== 'string' ||
    !/^\d{9,11}$/.test(info.session) ||
    Number(info.session) > now + 300 ||
    Number(info.session) < now - 86400
  ) {
    await run(env.DB, 'DELETE FROM ga_checkout WHERE app=?', row.id);
    return;
  }
  await run(
    env.DB,
    `INSERT INTO ga_checkout (app,client,session,expires) VALUES(?,?,?,?)
 ON CONFLICT(app) DO UPDATE SET client=excluded.client,session=excluded.session,expires=excluded.expires WHERE attempts=0`,
    row.id,
    info.client,
    Number(info.session),
    row.deadline + 86400,
  );
}

export function payload(row) {
  const params = {
    transaction_id: transaction(row.app),
    currency: row.currency,
    value: row.price / 100,
    session_id: row.session,
    engagement_time_msec: 1,
    items: [
      {
        item_id: 'sponsored_tool',
        item_name: 'Sponsored tool placement',
        price: row.price / 100,
        quantity: 1,
      },
    ],
  };
  return {
    client_id: row.client,
    timestamp_micros: row.starts * 1000000,
    consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
    events: [{ name: 'purchase', params }],
  };
}

// A signed payment and authenticated order check are the only source of a live order.
// Lease sends, reuse one transaction_id after uncertain responses and expire identifiers.
export async function flush(env, now, send = fetch) {
  if (!enabled(env)) return;
  const db = env.DB;
  await run(
    db,
    "DELETE FROM ga_checkout WHERE expires<=? OR app IN (SELECT app FROM purchases) OR app IN (SELECT id FROM applications WHERE status IN ('reversed','declined','withdrawn','expired'))",
    now,
  );
  const due = await all(
    db,
    `SELECT g.app,g.client,g.session,a.starts,a.price,a.currency FROM ga_checkout g
 JOIN applications a ON a.id=g.app WHERE a.status='live' AND a.order_id IS NOT NULL AND a.starts>? AND g.next_try<=? AND g.attempts<8
 AND EXISTS(SELECT 1 FROM events e WHERE e.app=g.app AND e.kind='order.completed' AND e.order_id=a.order_id) LIMIT 10`,
    now - 48 * 3600,
    now,
  );
  for (const row of due) {
    const lock = await one(
      db,
      `UPDATE ga_checkout SET next_try=?+900,attempts=attempts+1 WHERE app=? AND next_try<=? AND NOT EXISTS(SELECT 1 FROM purchases WHERE app=?) RETURNING attempts`,
      now,
      row.app,
      now,
      row.app,
    );
    if (!lock) continue;
    try {
      const res = await send(
        'https://www.google-analytics.com/mp/collect?measurement_id=' +
          env.GA_ID +
          '&api_secret=' +
          encodeURIComponent(env.GA_API_SECRET),
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload(row)),
          signal: AbortSignal.timeout(5500),
          redirect: 'error',
        },
      );
      if (!res.ok) throw Error('delivery');
      await run(db, 'INSERT OR IGNORE INTO purchases VALUES(?,?)', row.app, now);
      await run(db, 'DELETE FROM ga_checkout WHERE app=?', row.app);
    } catch {
      console.error({ event: 'ga_delivery_unconfirmed', attempt: lock.attempts });
    }
  }
}

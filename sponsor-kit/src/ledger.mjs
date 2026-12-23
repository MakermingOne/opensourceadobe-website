import { paid, validPayment } from './waffo.mjs';
export const stmt = (db, sql, ...args) =>
  args.length ? db.prepare(sql).bind(...args) : db.prepare(sql);
export const one = (db, sql, ...args) => stmt(db, sql, ...args).first();
export const run = (db, sql, ...args) => stmt(db, sql, ...args).run();
export const all = async (db, sql, ...args) => (await stmt(db, sql, ...args).all()).results;

export async function expire(db, now) {
  await run(
    db,
    `UPDATE applications SET status='expired',checkout_url=NULL
    WHERE (status IN ('approved','checkout','creating') AND deadline<=?)
       OR (status='live' AND ends<=?)`,
    now,
    now,
  );
}

// D1 batch commits the receipt and the guarded state change together.
// Reversals are terminal even if they precede the matching completion.
export async function record(db, event, app, order, env, now) {
  if (!validPayment(event, app, order, env)) throw Error('Unmatched payment');
  const { eventType: kind, eventId } = event;
  const change =
    kind === paid
      ? stmt(
          db,
          `UPDATE applications SET order_id=?,checkout_url=NULL,
        status=CASE WHEN status IN ('creating','checkout') AND deadline>? THEN 'live' ELSE 'attention' END,
        starts=?,ends=?+days*86400
        WHERE id=? AND order_id IS NULL AND status IN ('creating','checkout','expired','withdrawn')`,
          order.id,
          now,
          now,
          now,
          app.id,
        )
      : stmt(
          db,
          `UPDATE applications SET order_id=?,status='reversed',checkout_url=NULL
        WHERE id=? AND (order_id IS NULL OR order_id=?) AND status!='reversed'`,
          order.id,
          app.id,
          order.id,
        );
  await db.batch([
    stmt(
      db,
      'INSERT OR IGNORE INTO events(kind,event_id,app,order_id,time) VALUES (?,?,?,?,?)',
      kind,
      eventId,
      app.id,
      order.id,
      now,
    ),
    change,
  ]);
  const result = await one(db, 'SELECT status,order_id FROM applications WHERE id=?', app.id);
  if (result.order_id !== order.id) throw Error('Payment conflict');
  return result.status;
}

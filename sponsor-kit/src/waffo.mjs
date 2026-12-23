import { WaffoPancake, verifyWebhook } from '@waffo/pancake-ts';
import { root } from './config.mjs';

export function credentials(env) {
  return { store: env.WAFFO_STORE, merchant: env.WAFFO_MERCHANT, product: env.WAFFO_PRODUCT };
}
export function matchStore(row, env) {
  return Object.entries(credentials(env)).every(([key, v]) => v && row[key] === v);
}
function client(env) {
  return new WaffoPancake({
    merchantId: env.WAFFO_MERCHANT,
    privateKey: env.WAFFO_PRIVATE_KEY.replaceAll('\\n', '\n'),
  });
}
export async function openSession(row, env, origin, ttl) {
  if (!matchStore(row, env)) throw Error('Wrong store');
  const result = await client(env).checkout.createSession(
    {
      orderMerchantExternalId: row.id,
      productId: row.product,
      currency: row.currency,
      buyerEmail: row.email,
      lockBuyerEmail: true,
      expiresInSeconds: ttl,
      successUrl: origin + root + 'status/',
      allowPromotionCodes: false,
    },
    { idempotencyKey: 'sponsor-' + row.id },
  );
  const target = new URL(result.checkoutUrl);
  if (target.origin !== 'https://pancake.waffo.ai' || target.username || target.password)
    throw Error('Unexpected checkout host');
  return { url: target.href, expiry: Math.floor(Date.parse(result.expiresAt) / 1000) };
}

export function parseEvent(raw, signature, env) {
  if (!signature || !['test', 'prod'].includes(env.MODE)) throw Error('Webhook unavailable');
  const event = verifyWebhook(raw, signature, { environment: env.MODE });
  if (event.mode !== env.MODE || event.storeId !== env.WAFFO_STORE) throw Error('Wrong environment');
  return event;
}

export async function getOrder(env, orderId) {
  const result = await client(env).graphql.query({
    query:
      'query ($id: String!) { onetimeOrder(id: $id) { id status currency testMode store { id } onetimeProduct { id } } }',
    variables: { id: orderId },
  });
  if (result.errors?.length || !result.data?.onetimeOrder) throw Error('Cannot reconcile');
  return result.data.onetimeOrder;
}

export const paid = 'order.completed';
export const reversed = ['refund.succeeded', 'chargeback.filed'];
function cents(s) {
  if (typeof s !== 'string' || !/^\d{1,9}(\.\d{1,2})?$/.test(s)) return NaN;
  const [units, frac = ''] = s.split('.');
  return Number(units) * 100 + Number(frac.padEnd(2, '0'));
}
// Only called after signature verification and a merchant-authenticated order lookup.
export function validPayment(event, row, order, env) {
  const d = event.data;
  if (
    !row ||
    row.kind !== 'sponsored' ||
    !matchStore(row, env) ||
    !event.eventId ||
    event.mode !== env.MODE ||
    event.storeId !== row.store ||
    !d.orderId ||
    d.orderMerchantExternalId !== row.id ||
    (row.order_id && row.order_id !== d.orderId) ||
    order.id !== d.orderId ||
    order.testMode !== (env.MODE === 'test') ||
    order.store?.id !== row.store ||
    order.onetimeProduct?.id !== row.product ||
    row.currency !== d.currency ||
    row.currency !== order.currency
  )
    return false;
  if (reversed.includes(event.eventType)) return true; // even a partial refund suspends delivery
  if (
    event.eventType !== paid ||
    d.orderStatus !== 'completed' ||
    d.paymentStatus !== 'succeeded' ||
    order.status !== 'completed' ||
    !d.listPrice
  )
    return false;
  const p = d.listPrice,
    total = cents(p.total);
  return (
    cents(p.subtotal ?? (cents(p.taxAmount) === 0 ? p.total : undefined)) === row.price &&
    total === row.price + cents(p.taxAmount) &&
    cents(d.chargedAmount) === total &&
    (!p.discountAmount || cents(p.discountAmount) === 0)
  );
}

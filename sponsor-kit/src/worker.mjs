import { attribute, flush, enabled as gaEnabled } from './measurement.mjs';
import { brandLink, publicCopy } from './pages.mjs';
import { checkSite, root, local } from './config.mjs';
import { stmt, one, all, run, expire, record } from './ledger.mjs';
import { openSession, parseEvent, getOrder, credentials, paid, reversed } from './waffo.mjs';
import { isAdmin, login, ticket, within, deliver, cleanup } from './operations.mjs';

class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function requireThat(ok, code = 400, message = 'Check the submitted details.') {
  if (!ok) throw new Problem(code, message);
}
const enc = new TextEncoder();
const hash = async (s) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('');
const json = (value, status = 200) =>
  Response.json(value, { status, headers: { 'cache-control': 'no-store' } });
const clean = (v, max, min = 1) => {
  requireThat(
    typeof v === 'string' &&
      v.trim().length >= min &&
      v.length <= max &&
      !/[\u0000-\u001f\u202a-\u202e]/.test(v),
  );
  return v.trim();
};
async function body(request, limit) {
  requireThat(request.body && Number(request.headers.get('content-length') || 0) <= limit, 413);
  const chunks = [];
  let length = 0;
  for await (const piece of request.body) {
    length += piece.length;
    requireThat(length <= limit, 413);
    chunks.push(piece);
  }
  return new Blob(chunks).text();
}
async function application(db, site, input, now, env) {
  const category = site.categories.find((c) => c.id === input.category);
  const name = clean(input.name, 60),
    tagline = clean(input.tagline, 140, 8),
    email = clean(input.email, 180).toLowerCase();
  requireThat(
    category && !input.fax && input.consent === true && ['editorial', 'sponsored'].includes(input.kind),
  );
  requireThat(
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && ['Free', 'Freemium', 'Paid'].includes(input.pricing),
  );
  const raw = clean(input.url, 320);
  requireThat(URL.canParse(raw), 400, 'Enter a valid HTTPS link.');
  const u = new URL(raw);
  requireThat(
    u.protocol === 'https:' &&
      /^[a-z0-9.-]+\.[a-z]{2,}$/.test(u.hostname) &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.hash &&
      !u.search &&
      !u.hostname.endsWith('.local'),
    400,
    'Use a public HTTPS link without tracking parameters.',
  );
  const id = crypto.randomUUID(),
    token = env.MODE === 'demo' ? crypto.randomUUID() + crypto.randomUUID() : ticket(env, id);
  requireThat(env.MODE === 'demo' || input.acceptTerms === true, 400, 'Please accept the terms.');
  requireThat(
    await within(db, 'applicant|' + email, now, 86400, 6),
    429,
    'Too many submissions. Please contact us.',
  );
  requireThat(await within(db, 'all-submissions', now, 3600, 60), 429, 'Please try again later.');
  // D1 change counts include history triggers. Match the affected application directly.
  const result = await one(
    db,
    `INSERT OR IGNORE INTO applications
    (id,token_hash,kind,name,url,domain,email,tagline,pricing,category,pages,created,price,currency,days,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'review') RETURNING id`,
    id,
    await hash(token),
    input.kind,
    name,
    u.href,
    u.hostname.replace(/^www\./, ''),
    email,
    tagline,
    input.pricing,
    category.id,
    JSON.stringify(category.pages),
    now,
    input.kind === 'editorial' ? 0 : site.price,
    site.currency,
    site.days,
  );
  requireThat(result?.id === id, 409, 'This website already has an open submission in that category.');
  return json({ id, token }, 201);
}
function paymentsReady(env) {
  return (
    env.PAYMENTS === 'enabled' &&
    (env.MODE === 'demo' ||
      Boolean(
        env.WAFFO_PRIVATE_KEY &&
        env.WAFFO_PRODUCT &&
        env.WAFFO_STORE &&
        env.WAFFO_MERCHANT &&
        env.MODE === env.WAFFO_MODE,
      ))
  );
}
async function moderate(db, site, input, now, env) {
  const { id, action } = input;
  requireThat(typeof id === 'string');
  const current = await one(db, 'SELECT kind FROM applications WHERE id=?', id);
  requireThat(current, 404);
  requireThat(
    action !== 'approve' || current.kind === 'editorial' || paymentsReady(env),
    409,
    'Paid approvals are paused until checkout is available.',
  );
  let change;
  if (action === 'approve') {
    change = await one(
      db,
      `UPDATE OR IGNORE applications SET
        status=CASE WHEN kind='editorial' THEN 'editorial' ELSE 'approved' END,deadline=?
        WHERE id=? AND status='review' RETURNING id`,
      now + site.holdHours * 3600,
      id,
    );
  } else if (action === 'decline') {
    change = await one(
      db,
      "UPDATE applications SET status='declined' WHERE id=? AND status='review' RETURNING id",
      id,
    );
  } else if (action === 'withdraw') {
    change = await one(
      db,
      "UPDATE applications SET status='withdrawn',checkout_url=NULL WHERE id=? AND status IN ('approved','checkout','live','creating') RETURNING id",
      id,
    );
  }
  requireThat(change?.id === id, 409, 'Spot already reserved or request changed. Refresh the queue.');
  await run(
    db,
    'INSERT INTO audit(actor,app,action,at) VALUES(?,?,?,?)',
    env.MODE === 'demo' ? 'demo' : 'owner',
    id,
    action,
    now,
  );
  return json({ ok: true });
}

async function checkout(db, row, env, origin, now, simulation) {
  requireThat(paymentsReady(env) && row.kind === 'sponsored', 403, 'Checkout is paused.');
  if (row.status === 'checkout' && row.session_expiry > now) return json({ url: row.checkout_url });
  requireThat(row.status === 'approved' && row.deadline > now + 60, 409, 'No available payment window.');
  const { product, store, merchant } = credentials(env);
  requireThat(
    product && store && merchant && (simulation || env.WAFFO_PRIVATE_KEY),
    503,
    'Checkout is unavailable.',
  );
  const updated = await one(
    db,
    `UPDATE applications SET status='creating',product=?,store=?,merchant=?
    WHERE id=? AND status='approved' AND deadline>? RETURNING *`,
    product,
    store,
    merchant,
    row.id,
    now + 60,
  );
  requireThat(updated, 409, 'Checkout already in progress.');
  // Unknown provider outcomes stay locked for reconciliation instead of risking two charges.
  const session = simulation
    ? { url: origin + root + 'status/', expiry: row.deadline }
    : await openSession(updated, env, origin, row.deadline - now);
  const done = await one(
    db,
    `UPDATE applications SET status='checkout',checkout_url=?,session_expiry=?
    WHERE id=? AND status='creating' RETURNING id`,
    session.url,
    session.expiry,
    row.id,
  );
  requireThat(done?.id === row.id, 409, 'Request has changed.');
  return json({ url: session.url });
}

async function processWebhook(request, env, db, now) {
  const raw = await body(request, 131072);
  let ev;
  try {
    ev = parseEvent(raw, request.headers.get('x-waffo-signature'), env);
  } catch {
    throw new Problem(401, 'Invalid notification.');
  }
  if (ev.eventType === paid || reversed.includes(ev.eventType)) {
    const d = ev.data;
    const app = await one(
      db,
      'SELECT * FROM applications WHERE id=? OR order_id=? LIMIT 1',
      d.orderMerchantExternalId || '',
      d.orderId,
    );
    requireThat(app, 409, 'Unknown order.');
    const order = await getOrder(env, d.orderId);
    await record(db, ev, app, order, env, now);
  }
  return new Response('OK');
}

const summary =
  'id,kind,name,url,tagline,pricing,category,pages,status,price,currency,days,deadline,starts,ends,created';
async function router(request, env, simulate) {
  requireThat(env.SITE && env.MODE !== 'disabled', 503, 'Site not configured.');
  const url = new URL(request.url),
    site = checkSite(env.SITE),
    db = env.DB;
  const simulation = !!simulate && local(url) && env.MODE === 'demo';
  requireThat(
    simulation || (['test', 'prod'].includes(env.MODE) && url.origin === site.origin),
    403,
    'Incorrect deployment.',
  );
  const path = url.pathname.slice(root.length),
    now = Math.floor(Date.now() / 1000);
  requireThat(url.pathname.startsWith(root), 404);
  if (!path.startsWith('api/')) {
    requireThat(request.method === 'GET', 405);
    if (path === 'admin' || path === 'status' || path === 'terms' || path === 'pricing')
      return Response.redirect(url.origin + url.pathname + '/', 308);
    const asset = ['', 'admin/', 'status/', 'pricing/', 'terms/'].includes(path) ? 'index.html' : path;
    requireThat(['index.html', 'site.css', 'app.js', 'embed.js'].includes(asset), 404);
    const resource = await env.ASSETS.fetch(new Request(new URL('/' + asset, url.origin)));
    let content = resource.body;
    if (asset === 'index.html') {
      const analytics =
        env.MODE === 'prod' &&
        env.ANALYTICS_PATH === '/site-analytics.js' &&
        /^G-[A-Z0-9]+$/.test(env.GA_ID || '');
      requireThat(env.MODE !== 'prod' || analytics, 503, 'Missing site analytics.');
      content = (await resource.text()).replace(
        '<!--metrics-->',
        analytics
          ? '<script defer src="/site-analytics.js" data-ga-id="' + env.GA_ID + '"></script>'
          : '',
      );
    }
    if (asset === 'index.html') {
      const title =
        {
          '': 'Submit a tool',
          'admin/': 'Partner desk',
          'status/': 'Submission status',
          'terms/': 'Terms and refunds',
          'pricing/': 'Sponsorship pricing',
        }[path] || 'Partners';
      content = content
        .replace('<!--brand-->', () => brandLink(site, simulation))
        .replace(
          'Tool submissions</title>',
          title + ' | ' + site.name.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</title>',
        )
        .replace(
          '<!--server-copy-->',
          publicCopy(site, path, { PAYMENTS: paymentsReady(env) ? 'enabled' : 'paused' }),
        );
    }
    return new Response(content, {
      status: resource.status,
      headers: {
        'content-type': resource.headers.get('content-type') || 'text/plain',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
        'referrer-policy': 'no-referrer',
        'x-content-type-options': 'nosniff',
        'content-security-policy':
          "default-src 'none'; style-src 'self'; font-src 'self'; script-src 'self' https://www.googletagmanager.com https://www.pvuv.ai; connect-src 'self' https://*.google-analytics.com https://in.pvuv.ai; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      },
    });
  }
  if (path === 'api/site')
    return json({ ...site, simulation, sandbox: env.MODE === 'test', payments: paymentsReady(env) });
  const scope = site.id + '|' + site.origin + '|' + env.MODE;
  let registry = await one(db, 'SELECT scope FROM registry');
  if (!registry) {
    await run(db, 'INSERT OR IGNORE INTO registry VALUES(1,?)', scope);
    registry = await one(db, 'SELECT scope FROM registry');
  }
  requireThat(registry.scope === scope, 503, 'Wrong database.');
  if (path === 'api/cards') {
    const page = url.searchParams.get('page');
    const cards = await all(
      db,
      `SELECT id,name,url,tagline,pricing,pages,ends FROM applications WHERE status='live' AND starts<=? AND ends>? ORDER BY category`,
      now,
      now,
    );
    return json(
      cards
        .filter((c) => Object.hasOwn(JSON.parse(c.pages), page))
        .map((c) => ({
          id: c.id,
          name: c.name,
          url: c.url,
          tagline: c.tagline,
          pricing: c.pricing,
          ends: c.ends,
        })),
    );
  }
  requireThat(request.method === 'POST', 405);
  if (path === 'api/webhook') return processWebhook(request, env, db, now);
  requireThat(
    request.headers.get('origin') === url.origin &&
      request.headers.get('content-type')?.split(';')[0] === 'application/json',
    403,
  );

  let input;
  try {
    input = JSON.parse(await body(request, 4096));
  } catch {
    throw new Problem(400, 'Invalid form.');
  }
  requireThat(input && typeof input === 'object');
  if (path.startsWith('api/auth/')) return login(request, env, path, input, now);
  if (path.startsWith('api/admin/') || (env.MODE === 'test' && path === 'api/apply'))
    requireThat(await isAdmin(request, env, now), 403, 'Sign in to the partner desk first.');
  if (path === 'api/apply' || path === 'api/count') {
    const bucket = await hash(
      path + '|' + Math.floor(now / 3600) + '|' + (request.headers.get('cf-connecting-ip') || 'local'),
    );
    const limit = await one(
      db,
      `INSERT INTO limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n`,
      bucket,
      now + 3600,
    );
    requireThat(limit.n <= (path === 'api/apply' ? 10 : 250), 429, 'Please try again later.');
    if (path === 'api/count') {
      requireThat(
        ['views', 'clicks'].includes(input.type) &&
          typeof input.id === 'string' &&
          typeof input.page === 'string',
      );
      const active = await one(
        db,
        "SELECT pages FROM applications WHERE id=? AND status='live' AND ends>?",
        input.id,
        now,
      );
      requireThat(active && Object.hasOwn(JSON.parse(active.pages), input.page), 404);
      const field = input.type;
      await run(
        db,
        'INSERT INTO metrics(app,page,day,' +
          field +
          ') VALUES(?,?,?,1) ON CONFLICT(app,page,day) DO UPDATE SET ' +
          field +
          '=' +
          field +
          '+1',
        input.id,
        input.page,
        Math.floor(now / 86400),
      );
      return json({ ok: true });
    }
  }
  await expire(db, now);
  if (path === 'api/apply') return application(db, site, input, now, env);
  if (path === 'api/admin/list')
    return json(
      await all(
        db,
        'SELECT ' +
          summary +
          ",email,order_id,(SELECT count(*) FROM mail_log m JOIN history h ON h.seq=m.seq WHERE h.app=applications.id AND m.state='check') AS mail_issues FROM applications WHERE email!='' ORDER BY (status IN ('review','attention','creating')) DESC,created DESC,rowid DESC LIMIT 200",
      ),
    );
  if (path === 'api/admin/change') return moderate(db, site, input, now, env);
  const key = request.headers.get('x-application-key');
  requireThat(key?.length === 72, 403, 'Open the private status link provided after submission.');
  const row = await one(
    db,
    'SELECT ' + summary + ',checkout_url,session_expiry FROM applications WHERE token_hash=?',
    await hash(key),
  );
  requireThat(row, 404, 'Application not found.');
  if (path === 'api/receipt') {
    if (env.MODE !== 'prod' || row.status !== 'live' || input.analytics !== true) return json({});
    const pvuv = input.destination === 'pvuv';
    if (!pvuv && gaEnabled(env) && (await one(db, 'SELECT 1 FROM ga_checkout WHERE app=?', row.id)))
      return json({});
    // A queued or delivered GA purchase must never consume PVUV's independent claim.
    const claimed = await run(
      db,
      `INSERT OR IGNORE INTO ${pvuv ? 'pvuv_purchases' : 'purchases'} (app,reported)
      SELECT a.id,? FROM applications a JOIN events e ON a.id=e.app AND a.order_id=e.order_id
      WHERE a.id=? AND a.status='live' AND e.kind='order.completed'`,
      now,
      row.id,
    );
    if (!claimed.meta.changes) return json({});
    if (pvuv) return json({ amount: row.price, currency: row.currency });
    return json({ transaction: await hash('sponsor|' + row.id), amount: row.price });
  }
  if (path === 'api/status') {
    delete row.checkout_url;
    row.stats = await all(
      db,
      'SELECT page,sum(views) AS views,sum(clicks) AS clicks FROM metrics WHERE app=? GROUP BY page',
      row.id,
    );
    return json(row);
  }
  if (path === 'api/checkout') {
    if (paymentsReady(env))
      await attribute(env, row, input.measurement, now).catch(() =>
        console.error({ event: 'attribution_unavailable' }),
      );
    return checkout(db, row, env, url.origin, now, simulation);
  }
  if (simulation && path === 'api/simulate') {
    requireThat(['checkout', 'live'].includes(row.status), 409);
    return simulate(db, row.id, env, now);
  }
  throw new Problem(404, 'Not found.');
}

export function handler(simulate) {
  return async (request, env, ctx) => {
    try {
      const result = await router(request, env, simulate);
      if (
        result.ok &&
        env.EMAIL &&
        /\/api\/(apply|admin\/change|webhook)$/.test(new URL(request.url).pathname)
      ) {
        const job = deliver(env, Math.floor(Date.now() / 1000)).catch(() =>
          console.error({ event: 'delivery_queue_failed' }),
        );
        if (ctx?.waitUntil) ctx.waitUntil(job);
        else await job;
      }
      if (result.ok && new URL(request.url).pathname.endsWith('/api/webhook') && gaEnabled(env)) {
        const task = flush(env, Math.floor(Date.now() / 1000)).catch(() =>
          console.error({ event: 'analytics_queue_failed' }),
        );
        if (ctx?.waitUntil) ctx.waitUntil(task);
        else await task;
      }
      return result;
    } catch (err) {
      if (err instanceof Problem) return json({ error: err.message }, err.status);
      console.error({ event: 'partner_request_failed', type: err.name });
      return json({ error: 'Unable to complete this request. Please contact support.' }, 500);
    }
  };
}
const worker = {
  fetch: handler(),
  async scheduled(_, env) {
    const now = Math.floor(Date.now() / 1000);
    if (!['test', 'prod'].includes(env.MODE)) return;
    const site = checkSite(env.SITE);
    if (
      (await one(env.DB, 'SELECT scope FROM registry'))?.scope !==
      site.id + '|' + site.origin + '|' + env.MODE
    )
      return;
    await expire(env.DB, now);
    await deliver(env, now);
    await cleanup(env.DB, now);
    await flush(env, now);
    await stmt(env.DB, 'DELETE FROM limits WHERE until_time<?', now).run();
  },
};

export default worker;

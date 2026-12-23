import { Buffer } from 'node:buffer';
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { one, run, all } from './ledger.mjs';

const digest = (value) => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('hex');
const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
export function ticket(env, id) {
  if (!env.LINK_SECRET || env.LINK_SECRET.length < 32) throw Error('Missing link signing key');
  return createHmac('sha384', env.LINK_SECRET)
    .update(env.MODE + '|' + env.SITE.origin + '|' + id)
    .digest('hex')
    .slice(0, 72);
}
export async function within(db, tag, now, seconds, max) {
  const bucket = digest(tag + '|' + Math.floor(now / seconds));
  return !!(await one(
    db,
    `INSERT INTO limits VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<? RETURNING n`,
    bucket,
    now + seconds,
    max,
  ));
}
async function mail(env, to, title, text) {
  if (env.MODE === 'test' && to !== env.OWNER) return;
  const html = text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(
      /https:\/\/[^\s]+/g,
      (url) => '<a href="' + url + '">' + (url.includes('#') ? 'Open secure link' : url) + '</a>',
    )
    .replaceAll('\n', '<br>');
  const r = await env.EMAIL.send({
    from: { email: env.SENDER, name: env.SITE.name },
    replyTo: env.SITE.support,
    to,
    subject: env.SITE.name + ' · ' + title,
    text,
    html: '<div style="font:16px/1.6 Arial,sans-serif">' + html + '</div>',
  });
  if (!r.messageId) throw Error('Unknown mail delivery');
}

export function bearer(req, env) {
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 32 || env.MODE === 'prod') return false;
  const a = Buffer.from(req.headers.get('authorization') || ''),
    b = Buffer.from('Bearer ' + env.ADMIN_KEY);
  return a.length === b.length && timingSafeEqual(a, b);
}
export async function isAdmin(req, env, now) {
  if (bearer(req, env)) return true;
  const ses = (req.headers.get('cookie') || '').match(
    /(?:^|;\s*)__Host-osaSession=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  return (
    !!ses &&
    !!(await one(
      env.DB,
      "SELECT 1 FROM auth_tokens WHERE digest=? AND purpose='session' AND expires>?",
      digest(ses),
      now,
    ))
  );
}
const cookie = '; HttpOnly; Secure; SameSite=Strict; Path=/';
export async function login(req, env, path, input, now) {
  const db = env.DB;
  if (path === 'api/auth/start') {
    const email = typeof input.email === 'string' ? input.email.toLowerCase().trim() : '';
    if (
      email &&
      email === env.OWNER &&
      env.EMAIL &&
      (await within(db, 'auth-ip-' + req.headers.get('cf-connecting-ip'), now, 900, 3)) &&
      (await within(db, 'owner-login', now, 600, 4))
    ) {
      const key = secret();
      await run(db, "INSERT INTO auth_tokens VALUES(?,'link',?)", digest(key), now + 600);
      await mail(
        env,
        env.OWNER,
        'Sign in to review submissions',
        'Open this link to sign in to the review queue. It expires in 10 minutes and works once.\n\n' +
          env.SITE.origin +
          '/partners/admin/#' +
          key +
          '\n\nIf you didn’t request this, ignore this email.',
      );
    }
    return json({ ok: true });
  }
  if (path === 'api/auth/finish') {
    const taken =
      typeof input.token === 'string' &&
      (await one(
        db,
        "DELETE FROM auth_tokens WHERE purpose='link' AND expires>? AND digest=? RETURNING digest",
        now,
        digest(input.token),
      ));
    if (!taken) return json({ error: 'Sign-in link expired or already used.' }, 403);
    const session = secret();
    await run(db, "INSERT INTO auth_tokens VALUES(?,'session',?)", digest(session), now + 28800);
    return json({ ok: true }, 200, {
      'set-cookie': '__Host-osaSession=' + session + cookie + '; Max-Age=28800',
    });
  }
  if (path === 'api/auth/logout') {
    const ses = (req.headers.get('cookie') || '').match(
      /(?:^|;\s*)__Host-osaSession=([a-f0-9]{64})/,
    )?.[1];
    if (ses) await run(db, "DELETE FROM auth_tokens WHERE purpose='session' AND digest=?", digest(ses));
    return json({ ok: true }, 200, { 'set-cookie': '__Host-osaSession=' + cookie + '; Max-Age=0' });
  }
  return json({ error: 'Unknown action' }, 404);
}

const subjects = {
  review: 'Submission received',
  editorial: 'Saved for editorial consideration',
  approved: 'Placement approved',
  declined: 'Submission declined',
  withdrawn: 'Placement withdrawn',
  expired: 'Placement window ended',
  live: 'Your placement is live',
  reversed: 'Placement suspended',
  attention: 'Payment under review',
};
export async function deliver(env, now) {
  if (!env.EMAIL || !env.OWNER || !env.LINK_SECRET) return;
  const db = env.DB;
  const queue = await all(
    db,
    `SELECT h.seq,h.state,a.id,a.email,a.deadline,a.ends,a.kind FROM history h JOIN applications a ON a.id=h.app
    WHERE h.state IN ('review','editorial','approved','declined','withdrawn','expired','live','reversed','attention')
      AND a.status=h.state AND h.changed>?
      AND (SELECT count(*) FROM mail_log m WHERE m.seq=h.seq)<2 ORDER BY h.seq LIMIT 10`,
    now - 86400,
  );
  for (const row of queue)
    for (const audience of ['owner', 'applicant']) {
      const owner = audience === 'owner';
      const claimed = await run(
        db,
        "INSERT OR IGNORE INTO mail_log VALUES(?,?,'sending',?)",
        row.seq,
        audience,
        now,
      );
      if (!claimed.meta.changes) continue;
      let state = 'sent';
      try {
        const title = owner ? 'Partner desk / ' + row.state : subjects[row.state];
        const note =
          row.state === 'approved'
            ? 'Complete payment before ' +
              new Date(row.deadline * 1000).toUTCString() +
              '. No automatic renewal.'
            : row.state === 'live'
              ? 'Your placement is scheduled until ' +
                new Date(row.ends * 1000).toUTCString() +
                '. Your report is available through your private link.'
              : row.state === 'review'
                ? 'You will hear from us after review. Nothing has been charged.'
                : 'Open the private status page for details.';
        const url =
          env.SITE.origin + '/partners/' + (owner ? 'admin/' : 'status/#' + ticket(env, row.id));
        if (env.MODE === 'test' && (owner || row.email !== env.OWNER)) state = 'skipped';
        else
          await mail(
            env,
            owner ? env.OWNER : row.email,
            title,
            title +
              '\nReference ' +
              row.id +
              '\n' +
              (owner ? 'Check the review queue.' : note) +
              '\n\n' +
              url +
              '\n\nKeep this link private. Contact ' +
              env.SITE.support +
              ' if you have questions or did not request this.',
          );
      } catch (err) {
        state = 'check';
        console.error({ event: 'mail_delivery_uncertain', code: err.code || 'unknown' });
      }
      await run(
        db,
        'UPDATE mail_log SET state=?, updated=? WHERE seq=? AND audience=?',
        state,
        now,
        row.seq,
        audience,
      );
    }
}
export async function cleanup(db, now) {
  await run(db, 'DELETE FROM auth_tokens WHERE expires<=?', now);
  await run(
    db,
    `UPDATE applications SET email='',tagline='',name='Archived',url='',domain=id,token_hash=id
    WHERE status IN ('expired','declined','withdrawn','editorial','reversed') AND email!=''
      AND (SELECT max(changed) FROM history WHERE app=applications.id)<?`,
    now - 90 * 86400,
  );
  await run(db, 'DELETE FROM metrics WHERE day<?', Math.floor(now / 86400) - 365);
}

'use strict';
const root = '/partners/';
const by = (id) => document.getElementById(id);
const show = (id) => {
  by(id).hidden = false;
};
const money = (cents) => '$' + (cents / 100).toFixed(2);
const date = (t) =>
  new Date(t * 1000).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const flash = (e) => {
  by('message').textContent = e.message;
  show('message');
  by('message').scrollIntoView({ block: 'center' });
};
let site;
function analyticsEnabled() {
  return (
    !site?.sandbox &&
    !site?.simulation &&
    window.sitePrivacy?.get() === 'accepted' &&
    window.self === window.top
  );
}
function allowed() {
  return (
    analyticsEnabled() &&
    !!window.gtag &&
    !window._gaUserPrefs?.ioo?.() &&
    !document.getElementById('__gaOptOutExtension')
  );
}
function trackGA(event, extra = {}) {
  try {
    if (allowed()) window.gtag('event', event, extra);
  } catch {
    /* Analytics must never interrupt the form. */
  }
}
async function withPVUV(send) {
  try {
    if (analyticsEnabled()) await window.sitePrivacy.withPVUV?.(send);
  } catch {
    /* A missing or blocked analytics script must never interrupt checkout. */
  }
}
function track(event, extra = {}) {
  trackGA(event, extra);
  // Only fixed event names go to PVUV. Redirect callbacks are GA-only.
  void withPVUV((pvuv) => pvuv('event', event));
}
function reportPVUVPurchase() {
  // Claim a separate, verified receipt only after the SDK has loaded.
  void withPVUV(async (pvuv) => {
    const receipt = await api('receipt', { analytics: true, destination: 'pvuv' });
    if (analyticsEnabled() && receipt.amount === site.price && receipt.currency === site.currency)
      pvuv('event', 'purchase', { revenue: receipt.amount / 100, currency: receipt.currency });
  });
}
function leaving(event) {
  return new Promise((resolve) => {
    const timeout = setTimeout(resolve, 350);
    track(event, {
      event_timeout: 300,
      event_callback: () => {
        clearTimeout(timeout);
        resolve();
      },
    });
  });
}
async function measurement() {
  try {
    if (!allowed()) return;
    const id = document.querySelector('script[data-ga-id]')?.dataset.gaId;
    if (!id || window['ga-disable-' + id]) return;
    const read = (field) =>
      new Promise((resolve) => {
        const timeout = setTimeout(resolve, 450);
        window.gtag('get', id, field, (x) => {
          clearTimeout(timeout);
          resolve(String(x));
        });
      });
    const [client, session] = await Promise.all([read('client_id'), read('session_id')]);
    if (allowed() && client && session) return { client, session, consent: true };
  } catch {
    /* Payment is independent of measurement. */
  }
}
let signIn = '';
if (location.pathname === root + 'admin/' && location.hash) {
  signIn = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
}
const statusPage = location.pathname === root + 'status/';
const adminPage = location.pathname === root + 'admin/';
if (statusPage && location.hash) {
  const key = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  if (/^[a-z0-9-]{72}$/.test(key)) sessionStorage.setItem('partner-request', key);
}
function node(parent, tag, text, className) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (className) n.className = className;
  parent.append(n);
  return n;
}
function action(parent, label, fn, css) {
  const b = node(parent, 'button', label, css);
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    by('message').hidden = true;
    try {
      await fn(b);
    } catch (e) {
      flash(e);
    } finally {
      b.disabled = false;
    }
  };
}
async function api(path, input) {
  const headers = { 'content-type': 'application/json' };

  if (statusPage && input)
    headers['x-application-key'] = sessionStorage.getItem('partner-request') || '';
  const response = await fetch(
    root + 'api/' + path,
    input ? { headers, method: 'POST', body: JSON.stringify(input) } : {},
  );
  const result = await response.json();
  if (!response.ok) throw Object.assign(Error(result.error), { status: response.status });
  return result;
}
function application() {
  by('opening')?.remove();
  show('apply');
  by('submit').setAttribute('aria-current', 'page');
  const form = by('form'),
    f = form.elements;
  by('intro').textContent = site.description + ' Request a sponsored placement for a defined display period and private performance reporting.';
  by('price').textContent = money(site.price);
  by('offer').textContent =
    'One payment for ' + site.days + ' days. Pay after approval. No auto-renewal.';
  site.categories.forEach((c) => f.category.add(new Option(c.title, c.id)));
  function update() {
    const sponsor = f.kind.value === 'sponsored',
      cat = site.categories.find((c) => c.id === f.category.value);
    by('badge').textContent = sponsor ? 'Sponsored' : 'Editorial suggestion';
    by('preview-name').textContent = f.name.value.trim() || 'Your tool';
    by('preview-copy').textContent =
      f.tagline.value.trim() || 'A short description of what your tool helps people do.';
    by('preview-price').textContent = f.pricing.value;
    by('placements').hidden = !sponsor;
    by('pending').hidden = !sponsor || site.payments;
    if (sponsor && !site.payments)
      by('offer').textContent =
        'One payment for ' + site.days + ' days. Request a spot now. Payment is on hold.';
    by('pages').replaceChildren();
    Object.values(cat.pages).forEach((label) => node(by('pages'), 'li', label));
    by('next').textContent = sponsor
      ? 'Once approved, you have ' +
        site.holdHours +
        ' hours to pay. Your card runs for ' +
        site.days +
        ' days after payment is confirmed. Views and clicks are reported, not guaranteed.'
      : 'Editorial suggestions are considered selectively, subject to relevance and editorial availability. We may not be able to respond to every submission. Publication and review timelines are not guaranteed.';
    by('send').textContent = sponsor ? 'Request a placement →' : 'Send editorial suggestion →';
  }
  track('partner_form_view');
  const requestedKind = new URLSearchParams(location.search).get('kind');
  if (requestedKind === 'editorial') f.kind.value = 'editorial';
  if (requestedKind === 'sponsored') {
    f.kind.value = 'sponsored';
    track('sponsor_selected');
  }
  const seen = new Set();
  function once(name) {
    if (!seen.has(name)) {
      seen.add(name);
      track(name);
    }
  }
  form.oninput = (e) => {
    update();
    if (['url', 'name', 'email', 'pricing', 'tagline', 'category'].includes(e.target.name))
      once('partner_form_start');
  };
  form.addEventListener(
    'invalid',
    (e) => {
      if (['url', 'name', 'email', 'tagline', 'consent', 'acceptTerms'].includes(e.target.name))
        once('partner_invalid_' + (e.target.name === 'acceptTerms' ? 'terms' : e.target.name));
    },
    true,
  );

  form.onchange = (e) => {
    if (e.target.name === 'category' && ['pdf', 'image'].includes(f.category.value))
      track('partner_category_' + f.category.value);
    if (e.target.name === 'kind')
      track(e.target.value === 'sponsored' ? 'sponsor_selected' : 'editorial_selected');
  };
  update();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (by('send').disabled) return;
    by('send').disabled = true;
    track(f.kind.value === 'sponsored' ? 'sponsor_submit' : 'editorial_submit');
    try {
      const data = Object.fromEntries(new FormData(form));
      data.consent = f.consent.checked;
      data.acceptTerms = f.acceptTerms.checked;
      const result = await api('apply', data);
      await leaving(data.kind === 'sponsored' ? 'sponsor_applied' : 'editorial_applied');
      sessionStorage.setItem('partner-request', result.token);
      window.location.href = new URL(root + 'status/', location.origin).href;
    } catch (err) {
      track(
        err.status === 409
          ? 'partner_duplicate'
          : err.status === 429
            ? 'partner_limited'
            : 'partner_submit_error',
      );
      by('notice').textContent = err.message;
      by('send').disabled = false;
    }
  };
}
const labels = {
  review: 'In review',
  editorial: 'Saved for editorial consideration',
  declined: 'Declined',
  approved: 'Ready for payment',
  creating: 'Confirming checkout',
  checkout: 'Awaiting payment',
  live: 'Live',
  expired: 'Ended',
  reversed: 'Placement suspended',
  attention: 'Payment needs review',
  withdrawn: 'Withdrawn',
};
function detail(parent, row, privateView) {
  const el = node(parent, 'article');
  const statusLabel = !privateView && row.kind === 'editorial' && row.status === 'review'
    ? 'Suggestion received'
    : labels[row.status];
  node(el, 'div', statusLabel + ' · ' + row.category + ' · ' + row.kind, 'badge');
  node(el, 'h2', row.name);
  node(el, 'p', row.tagline);
  const a = node(el, 'a', row.url + ' ↗');
  a.href = row.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer nofollow';
  if (privateView) node(el, 'p', row.email + ' · ' + row.pricing + ' · ' + date(row.created));
  if (row.kind === 'sponsored') {
    node(el, 'p', money(row.price) + ' USD · ' + row.days + ' days · One time');
    node(el, 'small', Object.values(JSON.parse(row.pages)).join(' · '));
    if (row.deadline && ['approved', 'checkout'].includes(row.status))
      node(el, 'p', 'Payment window closes ' + date(row.deadline));
    if (row.starts && row.status !== 'attention')
      node(el, 'p', 'Scheduled dates: ' + date(row.starts) + ' – ' + date(row.ends));
  }
  for (const m of row.stats || [])
    node(
      el,
      'p',
      m.page +
        ' · ' +
        m.views +
        (m.views === 1 ? ' view · ' : ' views · ') +
        m.clicks +
        (m.clicks === 1 ? ' click' : ' clicks'),
    );
  node(el, 'small', 'Reference ' + row.id);
  if (privateView && row.order_id) node(el, 'small', 'Order ' + row.order_id);
  return node(el, 'div', undefined, 'actions');
}
async function status() {
  show('status');
  by('status-name').textContent = 'Your submission';
  const row = await api('status', {}),
    box = by('status-body');
  box.replaceChildren();
  const buttons = detail(box, row, false);
  if (row.kind === 'editorial')
    node(box, 'p', 'Editorial suggestions are considered selectively, subject to relevance and editorial availability. We may not be able to respond to every submission. Publication and review timelines are not guaranteed.');
  if (
    ['review', 'approved', 'checkout', 'live', 'declined', 'expired', 'reversed', 'editorial'].includes(
      row.status,
    )
  )
    track('partner_status_' + row.status);
  if (site.payments && ['approved', 'checkout'].includes(row.status)) {
    if (site.simulation && row.status === 'checkout')
      action(buttons, 'Simulate successful payment', async () => {
        await api('simulate', {});
        await status();
      });
    else
      action(buttons, site.simulation ? 'Start test checkout' : 'Pay ' + money(row.price), async () => {
        track('sponsor_checkout');
        const result = await api('checkout', { measurement: await measurement() }).catch((e) => {
          track('sponsor_failed');
          throw e;
        });
        if (!site.simulation && new URL(result.url).origin !== 'https://pancake.waffo.ai') {
          track('sponsor_failed');
          throw Error('Checkout is unavailable.');
        }
        await leaving('sponsor_redirect');
        if (site.simulation) await status();
        else location.assign(result.url);
      });
  }
  if (row.status === 'live') reportPVUVPurchase();
  if (row.status === 'live' && allowed()) {
    const receipt = await api('receipt', { analytics: true }).catch(() => ({}));
    if (receipt.transaction)
      trackGA('purchase', {
        transaction_id: receipt.transaction,
        currency: 'USD',
        value: receipt.amount / 100,
      });
  }
  if (site.simulation && row.status === 'live') {
    const preview = node(buttons, 'a', 'Preview placement ↗');
    preview.href = Object.keys(JSON.parse(row.pages))[0];
  }
  if (site.simulation && row.status === 'live')
    action(buttons, 'Simulate refund', async () => {
      await api('simulate', {});
      await status();
    });
  action(buttons, 'Refresh status', status, 'text');
  node(
    box,
    'p',
    'Save this private link to check the decision and return to your submission. Anyone with the link can view the status.',
  );
  action(box, 'Copy private link', async (b) => {
    await navigator.clipboard.writeText(
      location.origin + root + 'status/#' + sessionStorage.getItem('partner-request'),
    );
    b.textContent = 'Copied';
  });
}
async function list() {
  const rows = await api('admin/list', {});
  by('login').hidden = true;
  by('message').hidden = true;
  const box = by('list');
  box.replaceChildren();
  const n = rows.filter((r) => r.status === 'review').length;
  node(box, 'p', n + ' awaiting review · ' + rows.filter((r) => r.status === 'live').length + ' live');
  action(box, 'Refresh queue', list, 'text');
  if (!site.simulation)
    action(
      box,
      'Sign out',
      async () => {
        await api('auth/logout', {});
        location.reload();
      },
      'text',
    );
  if (!rows.length) node(box, 'article', 'New submissions will appear here.');
  for (const row of rows) {
    const actions = detail(box, row, true);
    if (row.mail_issues)
      node(actions, 'small', 'Email delivery needs verification. Check the provider before resending.');
    if (row.kind === 'sponsored' && row.status === 'review' && !site.payments)
      node(actions, 'small', 'Paid approvals are on hold.');
    function change(label, act, style) {
      action(
        actions,
        label,
        async () => {
          if (act === 'withdraw' && !confirm('Stop this placement? This does not issue a refund.'))
            return;
          await api('admin/change', { id: row.id, action: act });
          await list();
        },
        style,
      );
    }
    if (row.status === 'review') {
      if (row.kind === 'editorial' || site.payments)
        change(row.kind === 'sponsored' ? 'Approve & reserve' : 'Save for editorial review', 'approve');
      change('Decline', 'decline', 'text');
    }
    if (['live', 'creating', 'checkout', 'approved'].includes(row.status))
      change('Withdraw', 'withdraw', 'text');
  }
}
async function start() {
  site = await api('site');
  by('footer').textContent = site.name + ' / ' + site.support;
  if (site.sandbox) {
    show('demo');
    by('demo').textContent = 'Test store · No real payments';
  }
  if (!adminPage && !statusPage && location.pathname !== root)
    document.title = location.pathname.endsWith('/pricing/')
      ? 'Placement pricing | ' + site.name
      : 'Terms & refunds | ' + site.name;
  by('contact').href = 'mailto:' + site.support;
  if (!statusPage && sessionStorage.getItem('partner-request')) show('mine');
  if (site.simulation) {
    show('demo');
    if (!adminPage) show('queue');
  } else {
    show('privacy');
    if (window.sitePrivacy) {
      const button = by('stats');
      show('stats');
      const refresh = () => {
        button.textContent =
          window.sitePrivacy.get() === 'accepted' ? 'Turn analytics off' : 'Turn analytics on';
      };
      button.onclick = () => {
        window.sitePrivacy.set(window.sitePrivacy.get() === 'accepted' ? 'rejected' : 'accepted');
        refresh();
      };
      refresh();
    }
  }
  if (adminPage) {
    show('admin');
    if (site.simulation) return list();
    if (signIn) {
      try {
        await api('auth/finish', { token: signIn });
      } catch (e) {
        flash(e);
      }
      signIn = '';
    }
    try {
      await list();
      return;
    } catch (e) {
      if (!e.message.includes('Sign in')) flash(e);
    }
    show('login');
    by('login').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api('auth/start', { email: e.target.elements.email.value });
        by('sent').textContent = 'If this is the owner email, check your inbox for a one-time link.';
      } catch (err) {
        flash(err);
      }
    };
  } else if (statusPage) await status();
  else if (location.pathname === root) application();
}
start().catch(flash);

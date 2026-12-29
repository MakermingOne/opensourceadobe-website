import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = readFileSync('public/site-analytics.js', 'utf8');
function browser(saved?: string, embedded = false, storageAvailable = true) {
  const scripts: Array<Record<string, unknown>> = [];
  const storage = new Map(saved ? [['osa-analytics-consent-v1', saved]] : []);
  let reloads = 0;
  const location = { pathname: '/apps/', origin: 'https://opensourceadobe.com', href: 'https://opensourceadobe.com/apps/?email=private@example.com#secret', reload: () => reloads++ };
  const sent: string[] = [];
  const window: Record<string, any> = { dispatchEvent: () => {}, fetch: async (url: string) => { sent.push(url); return new Response(null,{status:204}); } }; // eslint-disable-line @typescript-eslint/no-explicit-any
  window.self = window; window.top = embedded ? {} : window;
  const context = { window, location, URL, URLSearchParams, Response, Event, Date, navigator: {sendBeacon: (...args: unknown[]) => Boolean(args)}, localStorage: {
      getItem: (k: string) => storage.get(k),
      setItem: (k: string, v: string) => {
        if (!storageAvailable) throw new Error('Storage unavailable');
        storage.set(k, v);
      },
    },
    document: { currentScript: { dataset: { gaId: 'G-KRT8VCTFXX' } }, title: 'Apps', referrer: 'https://example.org/?key=private#secret',
      createElement: () => ({setAttribute(name: string, value: string) { Object.assign(this, {[name]: value}); }}), head: {appendChild: (s: Record<string, unknown>) => scripts.push(s)} } };
  runInNewContext(source, context);
  return {window, scripts, storage, location, context, sent, reloads: () => reloads, events: () => (window.dataLayer ?? []).map((e: ArrayLike<unknown>) => Array.from(e))};
}

describe('privacy and analytics boundaries', () => {
  it('starts analytics on the first visit and honors an existing opt-out', () => {
    const b = browser();
    expect(b.scripts.map(s => s.src)).toEqual([
      'https://www.googletagmanager.com/gtag/js?id=G-KRT8VCTFXX', '/pvuv-privacy.js',
    ]);
    expect(b.storage.size).toBe(0);
    const rejected = browser(JSON.stringify({choice:'rejected',at:Date.now()}));
    expect(rejected.scripts).toEqual([]);
    expect(rejected.window.dataLayer).toBeUndefined();
  });
  it('starts once, sanitizes URLs, and deduplicates route views', () => {
    const b = browser();
    b.window.sitePrivacy.set('accepted');
    b.window.sitePrivacy.set('accepted');
    b.window.sitePrivacy.pageView();
    runInNewContext(source, b.context);
    expect(b.scripts.filter(s => String(s.src).includes('gtag/js'))).toHaveLength(1);
    expect(b.events().filter((e: unknown[]) => e[1] === 'page_view')).toHaveLength(1);
    b.location.pathname = '/about/';
    b.window.sitePrivacy.pageView();
    b.window.sitePrivacy.pageView();
    expect(b.events().filter((e: unknown[]) => e[1] === 'page_view')).toHaveLength(2);
    expect(JSON.stringify(b.events())).not.toMatch(/private|secret|email=/);
    expect(JSON.stringify(b.events())).toContain('G-KRT8VCTFXX');
    expect(b.events().find((e: unknown[]) => e[0] === 'config')?.[2]).toMatchObject({send_page_view:false,allow_google_signals:false});
  });
  it('loads PVUV only after its privacy filter, and never loads advertising', () => {
    const b = browser();
    expect(b.scripts.some(s => String(s.src).includes('pvuv.ai'))).toBe(false);
    (b.scripts.find(s => s.src === '/pvuv-privacy.js')?.onload as () => void)();
    expect(b.scripts.find(s => String(s.src).includes('pvuv.ai'))).toMatchObject({'data-site':'XZ339XbH','data-downloads':'off'});
    expect(b.scripts.some(s => String(s.src).includes('googlesyndication'))).toBe(false);
  });
  it('uses the default for expired choices and suppresses iframe page views', () => {
    const frame = browser(undefined, true);
    expect(frame.scripts).toHaveLength(2);
    expect(frame.events().some((e: unknown[]) => e[1] === 'page_view')).toBe(false);
    expect(browser(JSON.stringify({choice:'rejected',at:0})).scripts).toHaveLength(2);
    expect(browser('corrupt').scripts).toHaveLength(2);
  });
  it('disables analytics before reloading to stop the loaded SDKs', () => {
    const b = browser(); b.window.sitePrivacy.set('rejected');
    expect(b.window['ga-disable-G-KRT8VCTFXX']).toBe(true);
    expect(JSON.parse(b.storage.get('osa-analytics-consent-v1')!).choice).toBe('rejected');
    expect(b.reloads()).toBe(1);
  });
  it('applies the setting to the current page if browser storage is unavailable', () => {
    const b = browser(undefined, false, false);
    b.window.sitePrivacy.set('rejected');
    expect(b.reloads()).toBe(0);
    expect(b.window['ga-disable-G-KRT8VCTFXX']).toBe(true);
    b.window.sitePrivacy.set('accepted');
    expect(b.window['ga-disable-G-KRT8VCTFXX']).toBe(false);
    expect(b.scripts.filter(s => String(s.src).includes('gtag/js'))).toHaveLength(1);
  });
  it('filters real GA transports, including automatic duplicates and batched sensitive fields', async () => {
    const b = browser(); b.window.sitePrivacy.set('accepted');
    const endpoint = 'https://region1.google-analytics.com/g/collect?tid=G-KRT8VCTFXX&cid=123&dl=https%3A%2F%2Fopensourceadobe.com%2F%3Ftoken%3Dsecret';
    await b.window.fetch(endpoint + '&en=page_view&dr=https%3A%2F%2Fexample.org%2F%3Femail%3Dprivate');
    b.context.navigator.sendBeacon(endpoint + '&en=page_view', undefined);
    b.context.navigator.sendBeacon(endpoint, 'en=contact_email_click&ep.contact_type=support&ep.link_url=mailto%3Aprivate%40example.org\nen=file_download&ep.file_name=secret.pdf');
    expect(b.sent).toHaveLength(2);
    expect(b.sent.join(' ')).not.toMatch(/secret|private|file_name|link_url|file_download/);
    expect(b.sent[1]).toContain('ep.contact_type=support');
    b.window.sitePrivacy.set('rejected');
    await b.window.fetch(endpoint + '&en=page_view');
    expect(b.sent).toHaveLength(2);
  });
});

it('strips unknown data from sponsorship events and accepts only opaque transaction identifiers', async () => {
  const b=browser();
  const endpoint='https://www.google-analytics.com/g/collect?tid=G-KRT8VCTFXX';
  await b.window.fetch(endpoint+'&en=sponsor_applied&ep.email=private');
  await b.window.fetch(endpoint+'&en=purchase&ep.transaction_id=private');
  await b.window.fetch(endpoint+'&en=purchase&ep.transaction_id='+'a'.repeat(64)+'&epn.value=9.9&ep.currency=USD&ep.email=private');
  expect(b.sent).toHaveLength(2);
  expect(b.sent[1]).toContain('epn.value=9.9');
  expect(b.sent.join(' ')).not.toContain('private');
});

it('permits only named partner events and drops submitted values and status fragments', async () => {
  const { window, sent } = browser();
  for (const name of ['partner_form_view', 'sponsor_selected', 'sponsor_applied', 'sponsor_checkout', 'sponsor_redirect', 'partner_invalid_email', 'partner_unknown']) {
    await window.fetch('https://www.google-analytics.com/g/collect?tid=G-KRT8VCTFXX&en=' + name + '&ep.email=private@example.com&dl=https%3A%2F%2Fopensourceadobe.com%2Fpartners%2Fstatus%2F%23secret');
  }
  expect(sent).toHaveLength(6);
  expect(sent.join(' ')).not.toMatch(/private|secret|unknown|ep\.email/);
});

it('waits for the filtered PVUV SDK and checks consent again when it becomes ready', async () => {
  for (const optOut of [false, true]) {
    const b = browser();
    const events: string[] = [];
    const ready = b.window.sitePrivacy.withPVUV((send: (s: string) => void) => send('sponsor_checkout'));
    (b.scripts.find(s => s.src === '/pvuv-privacy.js')?.onload as () => void)();
    expect(events).toEqual([]);
    if (optOut) b.window.sitePrivacy.set('rejected');
    b.window.pvuv = (s: string) => events.push(s);
    (b.scripts.find(s => String(s.src).includes('pvuv.ai'))?.onload as () => void)();
    await ready;
    expect(events).toEqual(optOut ? [] : ['sponsor_checkout']);
  }
});

it('keeps only USD sponsorship revenue on PVUV purchase events, for fetch and beacon', async () => {
  const b = browser();
  const sent: string[] = [];
  const url = 'https://in.pvuv.ai/in';
  b.window.location = { pathname: '/partners/status/' };
  b.window.fetch = async (_url: string, options: RequestInit) => {
    expect(options.referrerPolicy).toBe('no-referrer');
    sent.push(String(options.body));
  };
  runInNewContext(readFileSync('public/pvuv-privacy.js', 'utf8'), b.context);
  const purchase = { s: 'XZ339XbH', e: 'purchase', u: 'https://opensourceadobe.com/partners/status/?q=secret#key',
    p: { currency: 'USD', revenue: 9.9, email: 'private@example.com', transaction_id: 'secret' } };
  await b.window.fetch(url, { body: JSON.stringify([purchase, { ...purchase, e: 'sponsor_checkout' },
    { ...purchase, p: { ...purchase.p, currency: 'GBP' } }, { ...purchase, p: { ...purchase.p, revenue: 990 } }]) });
  b.context.navigator.sendBeacon(url, JSON.stringify(purchase));
  b.window.location.pathname = '/partners/';
  b.context.navigator.sendBeacon(url, JSON.stringify(purchase));
  b.window.sitePrivacy.set('rejected');
  b.context.navigator.sendBeacon(url, JSON.stringify(purchase));
  expect(sent).toHaveLength(3);
  const props = { revenue: 9.9, currency: 'USD' };
  expect(JSON.parse(sent[0]).map((e: {p?: unknown}) => e.p)).toEqual([props, undefined, undefined, undefined]);
  expect(JSON.parse(sent[1]).p).toEqual(props);
  expect(JSON.parse(sent[2]).p).toBeUndefined();
  expect(sent.join('')).not.toMatch(/secret|key|email|private|transaction_id/);
});

it('keeps only the tutorial action and fixed entry point in GA event data', async () => {
  const { window, sent } = browser();
  const endpoint = 'https://www.google-analytics.com/g/collect?tid=G-KRT8VCTFXX';
  for (const event of ['tutorial_prompt_copy', 'tutorial_stl_check', 'tutorial_source_download', 'tutorial_unknown']) {
    await window.fetch(endpoint + '&en=' + event + '&ep.entry_point=claude_3d_builds&ep.file_name=secret.stl&ep.prompt=secret&epn.width=14.7');
  }
  expect(sent).toHaveLength(3);
  expect(sent.join(' ')).not.toMatch(/secret|unknown|14.7/);
  expect(sent.every(hit => hit.includes('ep.entry_point=claude_3d_builds'))).toBe(true);
});

/* One analytics entry point for every production HTML document. */
(() => {
  if (window.sitePrivacy) return;
  const id = document.currentScript.dataset.gaId;
  const key = 'osa-analytics-consent-v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  let enabled = true;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && saved.choice === 'rejected' && Date.now() - saved.at < lifetime) enabled = false;
  } catch (ignored) { /* Use the default when the browser cannot read a preference. */ }
  let started = false;
  let previousPath;
  const clean = (value) => {
    try { const u = new URL(value); return /^https?:$/.test(u.protocol) ? u.origin + u.pathname : ''; }
    catch (ignored) { return ''; }
  };
  // Enhanced measurement can emit its own history events even when the config
  // disables the initial page view. Sanitize and deduplicate the actual wire
  // payload, including batched events, before either GA transport can send it.
  const isGA = (value) => {
    try { const u = new URL(value); return /(^|\.)google-analytics\.com$/.test(u.hostname) && /\/g\/collect$/.test(u.pathname); }
    catch (ignored) { return false; }
  };
  let lastSentPage;
  const partnerEvents = new Set(['partner_form_view', 'partner_form_start', 'partner_duplicate', 'partner_limited', 'partner_submit_error', 'partner_category_image', 'partner_category_pdf', 'sponsor_submit', 'editorial_submit', 'partner_pricing_view', 'partner_terms_view', 'partner_entry_footer', 'partner_entry_contact', 'partner_entry_pricing', 'partner_price_click', 'partner_terms_click', 'partner_contact_click', 'partner_invalid_name', 'partner_invalid_email', 'partner_invalid_url', 'partner_invalid_tagline', 'partner_invalid_consent', 'partner_invalid_terms', 'partner_status_review', 'partner_status_approved', 'partner_status_checkout', 'partner_status_live', 'partner_status_declined', 'partner_status_expired', 'partner_status_reversed', 'partner_status_editorial']);
  const sanitizeGA = (url, body = '') => {
    if (!enabled || window.self !== window.top) return null;
    const base = new URL(url);
    const safe = (params) => {
      for (const name of [...params.keys()]) {
        if (['dl', 'dr'].includes(name)) params.set(name, clean(params.get(name)));
        // Only our enumerated interaction properties are permitted.
        if (params.get('en') === 'purchase') {
          if (name === 'ep.transaction_id' && /^[a-f0-9]{64}$/.test(params.get(name))) continue;
          if (name === 'epn.value' && /^9[.]9(?:0)?$/.test(params.get(name))) continue;
          if (name === 'ep.currency' && params.get(name) === 'USD') continue;
        }
        if (/^(ep|epn|up|upn)\./.test(name) && !['ep.contact_type', 'ep.entry_point', 'epn.percent_scrolled'].includes(name)) params.delete(name);
      }
    };
    const lines = (body || '').split('\n');
    const accepted = [];
    for (const line of lines) {
      const params = new URLSearchParams(base.search);
      for (const [key, value] of new URLSearchParams(line)) params.set(key, value);
      safe(params);
      if (!partnerEvents.has(params.get('en')) && !['page_view', 'contact_email_click', 'tutorial_source_download', 'tutorial_prompt_copy', 'tutorial_stl_check', 'editorial_selected', 'sponsor_selected', 'sponsor_applied', 'editorial_applied', 'sponsor_checkout', 'sponsor_redirect', 'sponsor_failed', 'purchase', 'scroll', 'user_engagement'].includes(params.get('en'))) continue;
      if (params.get('en') === 'purchase' && !params.has('ep.transaction_id')) continue;
      if (params.get('en') === 'page_view') {
        const path = params.get('dl');
        if (path === lastSentPage) continue;
        lastSentPage = path;
      }
      accepted.push(params);
    }
    if (!accepted.length) return null;
    // Normalize batches to one query per event so every event is checked.
    return accepted.map(params => base.origin + base.pathname + '?' + params.toString());
  };
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input.url || String(input);
    if (!isGA(url)) return fetchOriginal(input, init);
    const urls = sanitizeGA(url, typeof (init && init.body) === 'string' ? init.body : '');
    if (!urls) return Promise.resolve(new Response(null, {status: 204}));
    return Promise.all(urls.map(url => fetchOriginal(url, {...init, body: undefined, referrerPolicy: 'no-referrer'}))).then(results => results[0]);
  };
  const beaconOriginal = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (url, body) => {
    if (!isGA(url)) return beaconOriginal(url, body);
    const send = (text) => {
      for (const endpoint of sanitizeGA(url, text) || []) {
        void fetchOriginal(endpoint, {method:'POST', keepalive:true, referrerPolicy:'no-referrer'}).catch(() => {});
      }
    };
    if (typeof body === 'string' || !body) send(body || '');
    else if (typeof body.text === 'function') void body.text().then(send);
    // Unknown binary payloads are dropped rather than bypassing filtering.
    return true;
  };
  const script = (src, attributes = {}) => {
    const element = document.createElement('script');
    element.src = src;
    element.async = true;
    element.referrerPolicy = 'no-referrer';
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    document.head.appendChild(element);
    return element;
  };
  const pageView = () => {
    const path = location.pathname;
    if (!started || !enabled || window.self !== window.top || path === previousPath) return;
    window.gtag('set', {page_location: location.origin + path, page_referrer: previousPath ? location.origin + previousPath : clean(document.referrer)});
    window.gtag('event', 'page_view', {
      page_location: location.origin + path,
      page_referrer: previousPath ? location.origin + previousPath : clean(document.referrer),
      page_title: document.title,
    });
    previousPath = path;
  };
  let pvuvFilterReady = false;
  let pvuvStarted = false;
  let resolvePVUV;
  const pvuvReady = new Promise(resolve => { resolvePVUV = resolve; });
  // The form can render before either of the two async scripts has loaded.
  const withPVUV = async (send) => {
    if (!enabled || window.self !== window.top) return;
    try {
      await pvuvReady;
      if (enabled && window.self === window.top && typeof window.pvuv === 'function') {
        await send(window.pvuv);
      }
    } catch { /* Analytics must not block navigation or checkout. */ }
  };
  const startPVUV = () => {
    if (!enabled || !pvuvFilterReady || pvuvStarted) return;
    pvuvStarted = true;
    script('https://www.pvuv.ai/f.js', { 'data-site': 'XZ339XbH', 'data-api': 'https://in.pvuv.ai', 'data-downloads': 'off' }).onload = () => resolvePVUV();
  };
  const start = () => {
    if (started || !enabled) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: clean(location.href), page_referrer: clean(document.referrer) });
    script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id));
    pageView();
    // Install the privacy filter before the PVUV SDK can send anything.
    script('/pvuv-privacy.js').onload = () => {
      pvuvFilterReady = true;
      startPVUV();
    };
  };
  window.sitePrivacy = {
    get: () => enabled ? 'accepted' : 'rejected',
    pageView,
    withPVUV,
    set: (next) => {
      if (!['accepted', 'rejected'].includes(next)) return;
      const wasEnabled = enabled;
      enabled = next === 'accepted';
      let saved = false;
      try {
        localStorage.setItem(key, JSON.stringify({ choice: next, at: Date.now() }));
        saved = true;
      } catch (ignored) { /* Apply the choice for this document. */ }

      if (enabled === wasEnabled) return;
      window.dispatchEvent(new Event('site-privacy-change'));
      if (!started) {
        start();
        return;
      }

      window['ga-disable-' + id] = !enabled;
      window.gtag('consent', 'update', { analytics_storage: enabled ? 'granted' : 'denied' });
      if (enabled) {
        pageView();
        startPVUV();
      } else if (saved) {
        // Unload the SDKs only after the preference will survive the reload.
        location.reload();
      }
    },
  };
  const partnerEvent = (name) => {
    void withPVUV(pvuv => pvuv('event', name));
    if (window.gtag) window.gtag('event', name);
  };
  // Fixed labels only. Ignore external destinations, form values and private status links.
  if (document.addEventListener) document.addEventListener('click', (e) => {
    if(!enabled || window.self !== window.top) return;
    const link=e.target.closest && e.target.closest('a[href]');
    if(!link)return;
    const here=location.pathname;
    let name;
    if(link.protocol==='mailto:' && here.startsWith('/partners/'))name='partner_contact_click';
    else if(link.origin===location.origin){
      if(link.pathname==='/partners/')name=link.closest('.partner-links') && link.closest('footer') ? 'partner_entry_footer' :
        here==='/contact/' ? 'partner_entry_contact' : here==='/partners/pricing/' ? 'partner_entry_pricing' : '';
      if(link.pathname==='/partners/pricing/')name='partner_price_click';
      if(link.pathname==='/partners/terms/')name='partner_terms_click';
    }
    if(name)partnerEvent(name);
  },true);
  start();
  if(enabled && window.self===window.top){
    if(location.pathname==='/partners/pricing/')partnerEvent('partner_pricing_view');
    if(location.pathname==='/partners/terms/')partnerEvent('partner_terms_view');
  }
  window.dispatchEvent(new Event('site-privacy-change'));
})();

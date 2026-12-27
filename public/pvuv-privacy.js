/* Scope privacy filtering to this site's PVUV collector. Keep SDK SPA tracking. */
(() => {
  const endpoint = "https://in.pvuv.ai/in";
  const cleanUrl = (value) => {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? url.origin + url.pathname : undefined;
    } catch (ignored) { return undefined; }
  };
  const sanitize = (body) => {
    // Embedded pages and visitors who have opted out do not send events.
    if (window.self !== window.top || (window.sitePrivacy && window.sitePrivacy.get() === "rejected")) return null;
    try {
      const input = JSON.parse(body);
      const events = (Array.isArray(input) ? input : [input]).map((event) => {
        const result = {};
        for (const key of ["s", "e", "vid", "sid", "sw", "sh", "lang", "hi", "hp", "x", "ts", "d", "sd", "er", "rg", "dc", "wv"]) {
          if (event[key] !== undefined) result[key] = event[key];
        }
        result.u = cleanUrl(event.u);
        result.r = cleanUrl(event.r);
        // Only the confirmed sponsorship amount can leave the private status page.
        if (event.s === "XZ339XbH" && event.e === "purchase" &&
            window.location?.pathname === "/partners/status/" &&
            event.p?.revenue === 9.9 && event.p.currency === "USD") {
          result.p = { revenue: event.p.revenue, currency: event.p.currency };
        }
        // Discard free-text properties, click labels, errors and campaign values.
        if (event.e === "outbound_click" && !(window.location && window.location.pathname && window.location.pathname.startsWith("/partners/"))) result.p = { href: cleanUrl(event.p && event.p.href) };
        if (event.ft) result.ft = { r: cleanUrl(event.ft.r) };
        return result;
      });
      return JSON.stringify(Array.isArray(input) ? events : events[0]);
    } catch (ignored) { return null; }
  };
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (input !== endpoint) return fetchOriginal(input, init);
    const body = sanitize((init && init.body));
    if (!body) return Promise.resolve(new Response(null, { status: 204 }));
    return fetchOriginal(input, { ...init, body, referrerPolicy: "no-referrer" });
  };
  const beaconOriginal = navigator.sendBeacon.bind(navigator);
  navigator.sendBeacon = (url, data) => {
    if (url !== endpoint) return beaconOriginal(url, data);
    const body = sanitize(data);
    if (body) void fetchOriginal(endpoint, {
      method: "POST", body, keepalive: true, referrerPolicy: "no-referrer",
      headers: { "content-type": "text/plain" },
    }).catch(() => {});
    return true;
  };
})();

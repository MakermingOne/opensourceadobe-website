// Mount into a host-owned block on a matching guide. No third-party scripts.
(() => {
  const el = document.currentScript && document.currentScript.parentElement;
  if (!el || !el.hasAttribute('data-sponsor-slot')) return;
  const page = location.pathname,
    base = '/partners/api/';
  function count(id, type) {
    if (
      !window.sitePrivacy ||
      window.sitePrivacy.get() !== 'accepted' ||
      window.top !== window.self ||
      location.pathname !== page
    )
      return;
    fetch(base + 'count', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ page, id, type }),
      keepalive: true,
    }).catch(() => {});
  }
  function render(item) {
    const card = document.createElement('article');
    const label = document.createElement('small'),
      name = document.createElement('h3'),
      copy = document.createElement('p'),
      link = document.createElement('a');
    label.textContent = 'Sponsored · ' + item.pricing;
    name.textContent = item.name;
    copy.textContent = item.tagline;
    const url = new URL(item.url);
    if (url.protocol !== 'https:') return;
    link.href = url.href;
    link.rel = 'sponsored noopener noreferrer';
    link.target = '_blank';
    link.textContent = 'Visit website ↗';
    link.onclick = () => count(item.id, 'clicks');
    card.append(label, name, copy, link);
    el.append(card);
    let visible = false,
      timer;
    const arm = () => {
      clearTimeout(timer);
      if (visible && document.visibilityState === 'visible')
        timer = setTimeout(() => {
          if (card.isConnected && visible && document.visibilityState === 'visible') {
            count(item.id, 'views');
            stop();
          }
        }, 1000);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].intersectionRatio >= 0.5;
        arm();
      },
      { threshold: 0.5 },
    );
    function stop() {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('visibilitychange', arm);
    }
    document.addEventListener('visibilitychange', arm);
    observer.observe(card);
    let timeout;
    el.addEventListener(
      'partner-dispose',
      () => {
        stop();
        clearTimeout(timeout);
      },
      { once: true },
    );
    const expiry = () => {
      const left = item.ends * 1000 - Date.now();
      if (left <= 0) {
        stop();
        card.remove();
      } else timeout = setTimeout(expiry, Math.min(left, 2147483647));
    };
    expiry();
  }
  fetch(base + 'cards?page=' + encodeURIComponent(page))
    .then((res) => (res.ok ? res.json() : []))
    .then((items) => {
      if (el.isConnected && location.pathname === page) items.forEach(render);
    })
    .catch(() => {});
})();

export function checkSite(site) {
  const slug = (s) => typeof s === 'string' && /^[a-z][a-z0-9-]{1,30}$/.test(s);
  if (
    !slug(site.id) ||
    !site.name ||
    !site.support?.includes('@') ||
    !site.origin.startsWith('https://') ||
    new URL(site.origin).origin !== site.origin ||
    site.currency !== 'USD' ||
    !Number.isSafeInteger(site.price) ||
    site.price < 50 ||
    !Number.isInteger(site.days) ||
    site.days < 1 ||
    site.days > 365 ||
    !Number.isInteger(site.holdHours) ||
    site.holdHours < 1 ||
    site.holdHours > 168 ||
    !site.categories?.length ||
    new Set(site.categories.map((x) => x.id)).size !== site.categories.length
  )
    throw Error('Invalid site settings');
  for (const c of site.categories) {
    if (
      !slug(c.id) ||
      !c.title ||
      !Object.keys(c.pages).length ||
      Object.keys(c.pages).some((p) => !/^\/(?:[a-z0-9_-]+\/)*$/.test(p))
    )
      throw Error('Invalid placement');
  }
  return site;
}
export const root = '/partners/';
export function local(url) {
  return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
}

const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
export function brandLink(site, preview) {
  const mark = site.name === 'OpenSourceAdobe'
    ? '<span class="wordmark">OpenSource<span>Adobe</span></span>'
    : esc(site.name);
  return `<a id="brand" href="${preview ? '/partners/' : '/'}" aria-label="${esc(site.name)} home">${mark}</a>`;
}

export function publicCopy(site, path, env) {
  if (!['', 'pricing/', 'terms/'].includes(path)) return '';
  const name = esc(site.name),
    cost = '$' + (site.price / 100).toFixed(2) + ' USD',
    email = esc(site.support);
  const operator = esc(site.operator || site.name);
  const contact = '<a href="mailto:' + email + '">' + email + '</a>';
  const price = cost + ' once for ' + site.days + ' days, with no automatic renewal';
  if (path === 'terms/')
    return `<article class="paper"><p class="eyebrow">Updated December 27, 2026</p>
    <h1>Terms of service</h1>
    <p>${operator} operates ${name}. By submitting a tool, you accept these terms. Contact ${contact} for help, cancellations or refunds.</p>
    <h2>What we offer</h2><p>Free suggestions are considered at our discretion; replies, review timelines and publication are not guaranteed. Payment never influences independent reviews or rankings. A sponsored placement costs ${price}. Any applicable tax is shown before payment. Our online reseller and merchant of record, Waffo.com Limited, processes checkout and handles order inquiries and returns.</p>
    <p>We review submissions for relevance, legality and available space before inviting payment. The approved card includes a tool name, description, price type and one sponsored link on the pages in your confirmation. Display begins on confirmed payment. We report recorded views and clicks. Blocking, consent settings and network failures can affect totals. We cannot promise clicks, search visibility, revenue or uninterrupted access.</p>
    <h2>Cancellations and refunds</h2>
    <p>You may cancel before payment at no cost. If payment is taken but we cannot start your placement, we will arrange a full refund to the original method. If we interrupt a placement, we will restore the missing time or refund the unused portion. Ask us to remove a live placement at any time. Time already delivered is generally non-refundable. Include your reference when contacting us. These terms do not limit rights under applicable law or the reseller’s terms.</p>
    <h2>Your submission</h2>
    <p>Provide accurate information and keep the destination safe. You must have the right to submit the material and grant us permission to display it for the requested purpose. Do not submit confidential data, deceptive claims, tracking links, illegal content, malware or material that infringes others’ rights. We may reject, suspend or remove a listing for a violation, payment reversal or security risk.</p>
    <p>We link to independent third-party sites. You are responsible for evaluating their products and protecting your private status link. See our <a href="/privacy/">privacy policy</a> for how to access, correct or delete personal data.</p></article>`;
  const groups = site.categories
    .map(
      (c) =>
        '<li><strong>' +
        esc(c.title) +
        '</strong> — ' +
        Object.entries(c.pages)
          .map(([url, label]) => '<a href="' + esc(url) + '">' + esc(label) + '</a>')
          .join(', ') +
        '</li>',
    )
    .join('');
  const paused =
    env.PAYMENTS !== 'enabled'
      ? '<p><strong>Applications are open. Payment invitations are on hold.</strong> You will not be charged when you submit.</p>'
      : '';
  if (!path)
    return `<div id="opening"><h1>Submit a tool</h1><p>Request a sponsored placement at ${price}. <a href="/partners/pricing/">View placement details</a>. Editorial suggestions are also welcome, with no guarantee of a reply, timeline or publication. Contact ${contact}.</p></div>`;
  return `<article class="paper"><p class="eyebrow">${name} / Partnerships</p>
    <h1>Tool sponsorships</h1><p>${esc(site.description)}</p>
    <h2>Sponsored placement · ${cost}</h2><p>Pay ${price}. Applicable tax appears at checkout. Once confirmed, your sponsored card appears on the following pages for your category. Each category has one spot. See your recorded views and clicks through a private link.</p>
    <ul>${groups}</ul>${paused}
    <p>Submit your tool and contact email. We check relevance and availability, then send a private payment invitation valid for ${site.holdHours} hours. Payment never changes editorial rankings. We do not guarantee traffic or sales.</p>
    <p><a class="primary" href="/partners/?kind=sponsored">Request a sponsored placement →</a></p>
    <h2>Editorial suggestion · Free</h2><p>Editorial suggestions are considered selectively, subject to relevance and editorial availability. We may not be able to respond to every submission. Publication and review timelines are not guaranteed. <a href="/partners/?kind=editorial">Suggest a tool</a>.</p>
    <p>Questions? Contact ${contact}. See <a href="/partners/terms/">terms and refunds</a>.</p>
    <p>Waffo.com Limited acts as our online reseller and merchant of record for payments and handles order-related inquiries and returns.</p></article>`;
}

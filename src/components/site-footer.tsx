import Link from "next/link";
import { pageUpdateDates } from "@/content/page-dates";
import { FooterUpdatedDate } from "@/components/footer-updated-date";

import { dictionaries } from "@/i18n/dictionaries";
import { localePath, localizedPaths, type Locale } from "@/i18n/config";

export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const copy = dictionaries[locale];
  const footerGroups = copy.footerGroups;
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <p className="wordmark wordmark--footer">OpenSource<span>Adobe</span></p>
          <p className="footer-note">{copy.footerNote}</p>
          <a className="footer-findly" href="https://findly.tools/open-source-adobe?utm_source=open-source-adobe" target="_blank" rel="noopener noreferrer">
            {/* Official Findly embed: the link must stay on findly.tools so listing verification can see it. */}
            Featured on Findly.tools<span aria-hidden="true"> ↗</span>
          </a>
          <div className="partner-links" lang="en">
            <a href="https://opensourceadobe.com/partners/">Submit a tool</a>
            <a href="https://opensourceadobe.com/partners/pricing/">Sponsorship pricing</a>
            <a href="https://opensourceadobe.com/partners/terms/">Terms &amp; refunds</a>
          </div>
        </div>
        <nav aria-label={copy.footerNav} className="footer-links">
          {footerGroups.map((group, index) => <div className="footer-link-group" key={group.title}>
            <h2 id={`footer-group-${index}`}>{group.title}</h2>
            <ul aria-labelledby={`footer-group-${index}`}>{group.links.map((link) => <li key={link.href}>
              {link.href.endsWith(".xml") ? <a href={link.href}>{link.label}</a> : <Link href={localizedPaths(locale).includes(link.href) ? localePath(locale, link.href) : link.href}>{link.label}</Link>}
            </li>)}</ul>
          </div>)}
        </nav>
        <div className="footer-meta">
          {locale !== "en" ? <nav aria-label="About this site (English)"><Link href="/about/">About (English)</Link>{" · "}<Link href="/contact/">Contact (English)</Link>{" · "}<Link href="/privacy/">Privacy (English)</Link>{" · "}<Link href="/disclaimer/">Disclaimer (English)</Link></nav> : null}
          <span>{copy.evidence}</span>
          <FooterUpdatedDate dates={pageUpdateDates()} label={copy.updated} />
        </div>
      </div>
    </footer>
  );
}

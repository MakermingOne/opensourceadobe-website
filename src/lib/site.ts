import { resolveGoogleAnalyticsId } from "@/lib/deployment";
import { dailyUpdates, updatePath } from "@/content/updates";

export const siteConfig = {
  name: "OpenSourceAdobe",
  url: "https://opensourceadobe.com",
  description:
    "An independent guide to ArtCraft apps, open-source creative tools, and their current Adobe workflow boundaries.",
  github: "https://github.com/MakermingOne",
  contactEmail: "support@opensourceadobe.com",
  businessEmail: "business@opensourceadobe.com",
  analyticsId: resolveGoogleAnalyticsId(),
} as const;

export const publishedRoutes = [
  "/",
  "/apps/",
  "/vs-adobe/",
  "/vs/gimp-vs-photoshop/",
  "/vs/photopea-vs-photoshop/",
  "/download/",
  "/tutorials/",
  "/tutorials/claude-3d-builds/",
  "/tutorials/stencilcraft-svg/",
  "/tutorials/photocraft-data-sets/",
  "/tutorials/anicraft-vector-animation/",
  "/tutorials/hyperframes-title-template/",
  "/tutorials/creative-media-workflows/",
  "/tutorials/solidcraft-parametric-enclosure/",
  "/faq/",
  "/artcraft/",
  "/artcraft/pricing/",
  "/artcraft/safety/",
  "/artcraft/alternatives/",
  "/artcraft/photocraft-how-to-use/",
  "/apps/photocraft/",
  "/apps/vectorcraft/",
  "/apps/filmcraft/",
  "/apps/lightcraft/",
  "/apps/pdfcraft/",
  "/apps/effectcraft/",
  "/apps/designcraft/",
  "/apps/figcraft/",
  "/apps/wordcraft/",
  "/apps/soundcraft/",
  "/apps/deckcraft/",
  "/apps/cadcraft/",
  "/apps/gridcraft/",
  "/about/",
  "/brandon-thomas/",
  "/contact/",
  "/disclaimer/",
  "/privacy/",
  "/alternatives/",
  "/alternatives/photoshop/",
  "/alternatives/lightroom/",
  "/alternatives/illustrator/",
  "/alternatives/acrobat/",
  "/alternatives/after-effects/",
  "/alternatives/indesign/",
  "/alternatives/substance-painter/",
  "/alternatives/premiere/",
  "/github/",
  "/updates/",
  ...dailyUpdates.map((issue) => updatePath(issue.date)),
] as const;

export function canonicalPath(path: string): string {
  const withLeadingSlash = path.startsWith("/") ? path : `/${path}`;
  if (withLeadingSlash === "/") return "/";
  return withLeadingSlash.endsWith("/") ? withLeadingSlash : `${withLeadingSlash}/`;
}

export function absoluteUrl(path: string): string {
  return new URL(canonicalPath(path), siteConfig.url).toString();
}

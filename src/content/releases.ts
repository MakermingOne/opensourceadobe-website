// Baseline checked October 15; subsequent app-specific refreshes are dated below.
// This is an editorial snapshot, not a runtime API.
export const releaseCheckedAt = "2026-10-15";
const releaseCheckDates: Record<string, string> = {"filmcraft": "2026-12-16", "vectorcraft": "2026-12-23", "photocraft": "2026-12-16", "lightcraft": "2026-12-16", "pdfcraft": "2026-12-16", "effectcraft": "2026-12-24", "designcraft": "2026-12-24", "figcraft": "2026-12-24", "wordcraft": "2026-12-24", "soundcraft": "2026-12-16", "deckcraft": "2026-12-16", "cadcraft": "2026-12-24", "gridcraft": "2026-12-16", "craft-launcher": "2026-12-24"};
export function releaseCheckedOn(slug: string) {
  return releases.some((release) => release.slug === slug) ? releaseCheckDates[slug] ?? releaseCheckedAt : "Not verified";
}
export const releases = [
  {
    "slug": "photocraft",
    "version": "0.24.6",
    "publishedAt": "2026-12-10T22:33:27Z",
    "url": "https://github.com/storytold/photocraft/releases/tag/v0.24.6"
  },
  {
    "slug": "vectorcraft",
    "version": "0.27.0",
    "publishedAt": "2026-12-21T13:14:38Z",
    "url": "https://github.com/storytold/vectorcraft/releases/tag/v0.27.0"
  },
  {
    "slug": "filmcraft",
    "version": "0.21.1",
    "publishedAt": "2026-12-07T05:12:12Z",
    "url": "https://github.com/storytold/filmcraft/releases/tag/v0.21.1"
  },
  {
    "slug": "lightcraft",
    "version": "0.23.0",
    "publishedAt": "2026-12-13T22:58:14Z",
    "url": "https://github.com/storytold/lightcraft/releases/tag/v0.23.0"
  },
  {
    "slug": "pdfcraft",
    "version": "0.23.2",
    "publishedAt": "2026-12-02T11:09:44Z",
    "url": "https://github.com/storytold/pdfcraft/releases/tag/v0.23.2"
  },
  {
    "slug": "effectcraft",
    "version": "0.27.0",
    "publishedAt": "2026-12-20T14:17:33Z",
    "url": "https://github.com/storytold/effectcraft/releases/tag/v0.27.0"
  },
  {
    "slug": "designcraft",
    "version": "0.23.0",
    "publishedAt": "2026-12-20T02:06:11Z",
    "url": "https://github.com/storytold/designcraft/releases/tag/v0.23.0"
  },
  {
    "slug": "figcraft",
    "version": "0.21.0",
    "publishedAt": "2026-12-16T13:18:18Z",
    "url": "https://github.com/storytold/figcraft/releases/tag/v0.21.0"
  },
  {
    "slug": "wordcraft",
    "version": "0.22.0",
    "publishedAt": "2026-12-23T18:06:07Z",
    "url": "https://github.com/storytold/wordcraft/releases/tag/v0.22.0"
  },
  {
    "slug": "soundcraft",
    "version": "0.21.0",
    "publishedAt": "2026-11-29T07:39:09Z",
    "url": "https://github.com/storytold/soundcraft/releases/tag/v0.21.0"
  },
  {
    "slug": "deckcraft",
    "version": "0.20.0",
    "publishedAt": "2026-11-28T20:55:59Z",
    "url": "https://github.com/storytold/deckcraft/releases/tag/v0.20.0"
  },
  {
    "slug": "cadcraft",
    "version": "0.22.1",
    "publishedAt": "2026-12-17T08:05:23Z",
    "url": "https://github.com/storytold/cadcraft/releases/tag/v0.22.1"
  },
  {
    "slug": "gridcraft",
    "version": "0.20.0",
    "publishedAt": "2026-11-29T04:23:55Z",
    "url": "https://github.com/storytold/gridcraft/releases/tag/v0.20.0"
  },
  {
    "slug": "craft-launcher",
    "version": "0.21.2",
    "publishedAt": "2026-12-23T23:12:31Z",
    "url": "https://github.com/storytold/craft-launcher/releases/tag/v0.21.2"
  }
] as const;
export const releasesBySlug = new Map<string, (typeof releases)[number]>(releases.map((release) => [release.slug, release]));

// Official tools with checked releases and product pages; local full guides are not published yet.
export const additionalOfficialReleases = [
  {
    "slug": "stencilcraft",
    "version": "0.1.1",
    "publishedAt": "2026-12-23T23:05:24Z",
    "url": "https://github.com/storytold/stencilcraft/releases/tag/v0.1.1",
    "name": "StencilCraft",
    "checkedAt": "2026-12-24",
    "officialPage": "https://getartcraft.com/apps/stencilcraft"
  },
  {
    "slug": "materialcraft",
    "version": "0.5.0",
    "publishedAt": "2026-12-07T12:12:33Z",
    "url": "https://github.com/storytold/materialcraft/releases/tag/v0.5.0",
    "name": "MaterialCraft",
    "checkedAt": "2026-12-16",
    "officialPage": "https://getartcraft.com/apps/materialcraft"
  },
  {
    "slug": "texturecraft",
    "version": "0.7.4",
    "publishedAt": "2026-12-18T00:28:13Z",
    "url": "https://github.com/storytold/texturecraft/releases/tag/v0.7.4",
    "name": "TextureCraft",
    "checkedAt": "2026-12-24",
    "officialPage": "https://getartcraft.com/apps/texturecraft"
  },
  {
    "slug": "craft-anything",
    "version": "0.7.0",
    "publishedAt": "2026-12-08T17:40:00Z",
    "url": "https://github.com/storytold/craft-anything/releases/tag/v0.7.0",
    "name": "Craft Anything",
    "checkedAt": "2026-12-16",
    "officialPage": "https://getartcraft.com/apps/craft-anything"
  },
  {
    "slug": "anicraft",
    "version": "0.3.0",
    "publishedAt": "2026-11-28T08:56:06Z",
    "url": "https://github.com/storytold/anicraft/releases/tag/v0.3.0",
    "name": "AniCraft",
    "checkedAt": "2026-12-16",
    "officialPage": "https://getartcraft.com/apps/anicraft"
  }
] as const;

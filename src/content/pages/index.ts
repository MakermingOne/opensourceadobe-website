import { december30Digest } from "./december-30-notes";
import { december24Digest } from "./december-24-notes";
import { december16Digest } from "./december-16-notes";
import { november20Digest } from "./november-20-notes";
import { november17Digest } from "./november-17-notes";

import { november16Digest } from "./november-16-notes";
import { november14Digest } from "./november-14-notes";
import { november6Digest } from "./november-6-notes";
import { november5Digest } from "./november-5-notes";
import { november4Digest } from "./november-4-notes";
import { november3Digest } from "./november-3-notes";
import { november2Digest } from "./november-2-notes";
import { november1Digest } from "./november-1-notes";
import { october31Digest } from "./october-31-notes";
import { october30Digest } from "./october-30-notes";
import { october28Digest } from "./october-28-notes";
import { october27Digest } from "./october-27-notes";
import { october26Digest } from "./october-26-notes";
import { october25Digest } from "./october-25-notes";
import { october24Digest } from "./october-24-notes";
import { october23Digest } from "./october-23-notes";
import { october22Digest } from "./october-22-notes";
import { october20Digest } from "./october-20-notes";
import { zhHantPages } from "./zh-Hant";
import { plPages } from "./pl";
import { dePages } from "./de";
import { hiPages } from "./hi";
import { jaPages } from "./ja";
import { koPages } from "./ko";
import { frPages } from "./fr";
import { enAUPages } from "./en-AU";
import type { LocalizedPage } from "./types";
import type { Locale } from "@/i18n/config";

// Additional languages supply data here, never a second route tree.
export const pageContent: Partial<Record<Locale, Record<string, LocalizedPage>>> = { "zh-Hant": zhHantPages, pl: plPages, de: dePages, hi: hiPages, ja: jaPages, ko: koPages, fr: frPages, "en-AU": enAUPages };
export function getPageContent(locale: Locale, path: string): LocalizedPage | undefined {
  const page = pageContent[locale]?.[path];
  const digests = [december30Digest(locale), december24Digest(locale), december16Digest(locale), november20Digest(locale), november17Digest(locale), november16Digest(locale), november14Digest(locale), november6Digest(locale), november5Digest(locale), november4Digest(locale), november3Digest(locale), november2Digest(locale), november1Digest(locale), october31Digest(locale), october30Digest(locale), october28Digest(locale), october27Digest(locale), october26Digest(locale), october25Digest(locale), october24Digest(locale), october23Digest(locale), october22Digest(locale), october20Digest(locale)].filter((digest): digest is NonNullable<typeof digest> => !!digest);
  return page && digests.length ? { ...page, sections: [...digests, ...page.sections] } : page;
}

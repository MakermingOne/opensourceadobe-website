import type { Locale } from "@/i18n/config";
import type { LocalizedSection } from "./types";

const summaries: Record<Exclude<Locale, "en">, string> = {
  "en-AU": "PhotoCraft 0.24.6 and Launcher 0.21.0 are available. Back up your LightCraft library before opening it in 0.23.0. Earlier versions cannot read the upgraded library, and the web app keeps no backup.",
  "zh-Hant": "PhotoCraft 0.24.6 和 Launcher 0.21.0 已開放下載。使用 LightCraft 0.23.0 開啟相片圖庫前，請先備份。舊版無法開啟升級後的圖庫，網頁版也不會自動保留備份。",
  de: "PhotoCraft 0.24.6 und Launcher 0.21.0 sind verfügbar. Sichern Sie Ihre Mediathek vor dem Öffnen in LightCraft 0.23.0. Ältere Versionen können die aktualisierte Mediathek nicht lesen. Die Webversion legt keine Sicherung an.",
  pl: "Dostępne są PhotoCraft 0.24.6 i Launcher 0.21.0. Przed otwarciem biblioteki w LightCraft 0.23.0 utwórz kopię zapasową. Starsze wersje nie odczytają zaktualizowanej biblioteki, a wersja internetowa nie zapisuje kopii.",
  ja: "PhotoCraft 0.24.6 と Launcher 0.21.0 が公開されました。LightCraft 0.23.0 でライブラリを開く前にバックアップを取ってください。更新後のライブラリは旧版で開けず、ウェブ版にはバックアップが残りません。",
  ko: "PhotoCraft 0.24.6과 Launcher 0.21.0이 공개되었습니다. LightCraft 0.23.0에서 라이브러리를 열기 전에 백업하세요. 업데이트된 라이브러리는 이전 버전에서 열 수 없으며 웹 버전은 백업을 남기지 않습니다.",
  fr: "PhotoCraft 0.24.6 et Launcher 0.21.0 sont disponibles. Sauvegardez votre photothèque avant de l’ouvrir dans LightCraft 0.23.0. Les anciennes versions ne pourront plus la lire après la mise à niveau. La version web ne garde aucune copie.",
  hi: "PhotoCraft 0.24.6 और Launcher 0.21.0 उपलब्ध हैं। LightCraft 0.23.0 में लाइब्रेरी खोलने से पहले बैकअप लें। अपडेट के बाद पुराने संस्करण इसे नहीं खोल पाएँगे और वेब ऐप बैकअप नहीं रखता।",
};

export function december16Digest(locale: Locale): LocalizedSection | undefined {
  if (locale === "en") return;
  return {
    id: "update-2026-12-16", heading: "ArtCraft · 2026-12-16",
    paragraphs: [summaries[locale]],
    links: [["PhotoCraft", "11"], ["LightCraft", "14"], ["Launcher", "15"], ["ArtCraft", "16"]].map(([name, day]) => ({
      label: name + " · 2026-12-" + day + " (English)",
      href: "https://opensourceadobe.com/updates/2026-12-" + day + "/",
    })),
  };
}

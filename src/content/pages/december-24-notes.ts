import type { Locale } from "@/i18n/config";
import type { LocalizedSection } from "./types";

const summaries: Record<Exclude<Locale, "en">, string> = {
  "en-AU": "VectorCraft 0.27.0 fixes a bug that could delete unrelated folders. If you used the Desktop for recovery, back it up and update before opening VectorCraft. StencilCraft 0.1.1 has desktop installers and is still in development. Launcher 0.21.2 lets Linux users switch between Flatpak and AppImage.",
  "zh-Hant": "VectorCraft 0.27.0 修正了可能誤刪其他資料夾的問題。如果曾將桌面設為復原位置，請先備份並更新，再開啟程式。StencilCraft 0.1.1 已提供桌面安裝檔，仍在開發中。Linux 使用者可透過 Launcher 0.21.2 在 Flatpak 與 AppImage 之間切換。",
  pl: "VectorCraft 0.27.0 naprawia błąd, który mógł usuwać inne foldery. Jeśli miejscem odzyskiwania był Pulpit, zrób kopię zapasową i zainstaluj aktualizację przed uruchomieniem programu. StencilCraft 0.1.1 ma instalatory na komputery i jest nadal w fazie rozwoju. Launcher 0.21.2 pozwala przełączać się między formatami Flatpak i AppImage w Linuksie.",
  de: "VectorCraft 0.27.0 behebt einen Fehler, durch den andere Ordner gelöscht werden konnten. Falls der Schreibtisch als Wiederherstellungsordner diente, sichern Sie ihn und aktualisieren Sie das Programm vor dem Start. Für StencilCraft 0.1.1 gibt es Desktop-Installer. Die App ist noch in Entwicklung. Unter Linux können Sie mit Launcher 0.21.2 zwischen Flatpak und AppImage wechseln.",
  ja: "VectorCraft 0.27.0 では、無関係なフォルダーが削除される恐れのある不具合が修正されました。復旧先がデスクトップだった場合は、起動前にバックアップと更新を済ませてください。開発中の StencilCraft 0.1.1 にはデスクトップ用のインストーラーがあります。Linux では Launcher 0.21.2 で Flatpak と AppImage を切り替えられます。",
  ko: "VectorCraft 0.27.0은 다른 폴더까지 삭제할 수 있던 오류를 수정했습니다. 바탕 화면을 복구 위치로 지정했다면 실행 전에 백업하고 업데이트하세요. 개발 중인 StencilCraft 0.1.1은 데스크톱 설치 파일을 제공합니다. Linux에서는 Launcher 0.21.2로 Flatpak과 AppImage 간에 전환할 수 있습니다.",
  fr: "VectorCraft 0.27.0 corrige un défaut qui pouvait supprimer d’autres dossiers. Si le Bureau servait de dossier de récupération, sauvegardez-le et installez la mise à jour avant de relancer le logiciel. StencilCraft 0.1.1 propose des installateurs pour ordinateur et reste en développement. Sous Linux, Launcher 0.21.2 permet de passer de Flatpak à AppImage et inversement.",
  hi: "VectorCraft 0.27.0 में वह खामी ठीक की गई है जिससे दूसरे फ़ोल्डर भी मिट सकते थे। अगर आपने रिकवरी के लिए डेस्कटॉप चुना था, तो ऐप खोलने से पहले बैकअप लें और अपडेट करें। StencilCraft 0.1.1 के डेस्कटॉप इंस्टॉलर उपलब्ध हैं। ऐप अभी विकास में है। Linux पर Launcher 0.21.2 से Flatpak और AppImage के बीच बदलाव कर सकते हैं।",
};

export function december24Digest(locale: Locale): LocalizedSection | undefined {
  if (locale === "en") return;
  return {
    id: "update-2026-12-24",
    heading: "ArtCraft · 2026-12-24",
    paragraphs: [summaries[locale]],
    links: [["VectorCraft", "21"], ["StencilCraft", "23"], ["Launcher", "24"]].map(([name, day]) => ({
      label: name + " · 2026-12-" + day + " (English)",
      href: "https://opensourceadobe.com/updates/2026-12-" + day + "/",
    })),
  };
}

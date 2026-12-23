import type { Locale } from "@/i18n/config";

const notice: Record<Locale, { text: string; link: string }> = {
  en: { text: "Important: The publisher reports that VectorCraft v0.27.0 fixes a Data Recovery bug that could delete unrelated folders on startup if an older version used a shared location such as Desktop for recovery. If you used a shared recovery folder, back up its contents and update before opening the older version again.", link: "Official release notes" },
  "en-AU": { text: "Important: The publisher reports that VectorCraft v0.27.0 fixes a Data Recovery bug that could delete unrelated folders on startup if an older version used a shared location such as Desktop for recovery. If you used a shared recovery folder, back up its contents and update before opening the older version again.", link: "Official release notes" },
  "zh-Hant": { text: "重要：官方指出 VectorCraft v0.27.0 修正了資料復原錯誤：若舊版將桌面等共用資料夾設為復原目錄，啟動時可能誤刪無關的資料夾。若曾使用共用復原目錄，請先備份內容並更新，再開啟舊版。", link: "官方版本說明" },
  pl: { text: "Ważne: Według wydawcy VectorCraft v0.27.0 naprawia błąd odzyskiwania danych. Jeśli starsza wersja używała wspólnego folderu, np. Pulpitu, mogła przy uruchomieniu usunąć niezwiązane foldery. Zrób kopię zapasową zawartości takiego folderu i zaktualizuj program przed ponownym otwarciem starszej wersji.", link: "Oficjalne informacje o wydaniu" },
  de: { text: "Wichtig: Laut Herausgeber behebt VectorCraft v0.27.0 einen Fehler bei der Datenwiederherstellung. Wenn eine ältere Version einen gemeinsam genutzten Ordner wie den Desktop dafür verwendete, konnten beim Start fremde Ordner gelöscht werden. Sichern Sie dessen Inhalt und aktualisieren Sie das Programm, bevor Sie die ältere Version erneut öffnen.", link: "Offizielle Versionshinweise" },
  ja: { text: "重要：公式によると、VectorCraft v0.27.0 ではデータ復旧機能の不具合が修正されました。旧バージョンでデスクトップなどの共用フォルダーを復旧先にしていると、起動時に無関係なフォルダーが削除される可能性がありました。該当する場合はバックアップを取り、旧版を再度開く前に更新してください。", link: "公式リリースノート" },
  ko: { text: "중요: 개발사에 따르면 VectorCraft v0.27.0은 데이터 복구 오류를 수정했습니다. 이전 버전에서 바탕 화면 같은 공용 폴더를 복구 위치로 사용하면 시작 시 관련 없는 폴더가 삭제될 수 있었습니다. 해당 폴더의 내용을 백업하고 이전 버전을 다시 열기 전에 업데이트하세요.", link: "공식 릴리스 노트" },
  fr: { text: "Important : selon l’éditeur, VectorCraft v0.27.0 corrige un défaut de récupération des données. Si une ancienne version utilisait un dossier commun comme le Bureau pour la récupération, elle pouvait supprimer des dossiers sans rapport au démarrage. Sauvegardez le contenu de ce dossier et mettez à jour avant de rouvrir l’ancienne version.", link: "Notes de version officielles" },
  hi: { text: "महत्वपूर्ण: प्रकाशक के अनुसार VectorCraft v0.27.0 डेटा रिकवरी की एक त्रुटि ठीक करता है। यदि पुराने संस्करण में Desktop जैसे साझा फ़ोल्डर को रिकवरी स्थान बनाया गया था, तो शुरू करते समय असंबंधित फ़ोल्डर मिट सकते थे। ऐसे फ़ोल्डर की सामग्री का बैकअप लें और पुराना संस्करण दोबारा खोलने से पहले अपडेट करें।", link: "आधिकारिक रिलीज़ नोट्स" },
};

export function VectorCraftRecoveryNote({ locale = "en" }: { locale?: Locale }) {
  const copy = notice[locale];
  return <p className="safety-note" data-vectorcraft-recovery-note>{copy.text} <a href="https://github.com/storytold/vectorcraft/releases/tag/v0.27.0" target="_blank" rel="noreferrer">{copy.link} ↗</a>.</p>;
}

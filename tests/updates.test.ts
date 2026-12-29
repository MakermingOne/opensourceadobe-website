import { describe, expect, it } from "vitest";
import { dailyUpdates, latestUpdateDate, updatesForApp } from "@/content/updates";
import { publishedRoutes } from "@/lib/site";
import { guideBySlug } from "@/content/guides";
import { appsBySlug } from "@/content/apps";
import { sourcesById } from "@/content/sources";
import { pageUpdatedAt } from "@/content/page-dates";

describe("dated development journal", () => {
  it("preserves the daily archive through December 16 and groups subsequent events by Beijing date", () => {
    expect(latestUpdateDate).toBe("2026-12-30");
    const weekly = updatesForApp().filter(entry => entry.publishedDate === "2026-12-30");
    expect(weekly.filter(entry => entry.kind === "Official release")).toHaveLength(4);
    expect(new Set(weekly.map(entry => entry.sourceUrl)).size).toBe(weekly.length);
    for (const entry of weekly) {
      expect(entry.checkedDate).toBe("2026-12-30");
      expect(entry.sourceUrl).not.toContain("/releases/tag/nightly");
      expect(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date(entry.eventPublishedAt!))).toBe(entry.date);
    }
    const batch = updatesForApp().filter(entry => entry.publishedDate === "2026-12-24");
    const releases = batch.filter(entry => entry.kind === "Official release");
    expect(new Set(releases.map(entry => entry.sourceUrl)).size).toBe(12);
    expect(releases).toHaveLength(12);
    const beijing = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
    for (const entry of batch) {
      expect(entry.checkedDate).toBe("2026-12-24");
      expect(entry.eventDate).toBe(entry.eventPublishedAt!.slice(0, 10));
      expect(beijing.format(new Date(entry.eventPublishedAt!))).toBe(entry.date);
    }
    const amended = dailyUpdates.find(issue => issue.date === "2026-12-16")!;
    expect(amended.publishedDate).toBe("2026-12-16");
    expect(amended.modifiedDate).toBe("2026-12-24");
    expect(amended.entries.find(entry => entry.id === "photocraft-switching-from-cs6")?.checkedDate).toBe("2026-12-16");
    const dates = dailyUpdates.map((issue) => issue.date);
    expect(new Set(dates).size).toBe(dates.length);
    for (let day = 13; day <= 31; day++) expect(dates).toContain(`2026-10-${day}`);
    for (let day = 1; day <= 30; day++) expect(dates).toContain(`2026-11-${String(day).padStart(2, "0")}`);
    for (let day = 1; day <= 16; day++) expect(dates).toContain(`2026-12-${String(day).padStart(2, "0")}`);
    expect(publishedRoutes).toContain("/updates/2026-10-18/");
    expect(publishedRoutes).toContain("/updates/2026-10-19/");
  });
  it("retains attributed community news and product documentation", () => {
    expect(updatesForApp().some((entry) => entry.kind === "Community report")).toBe(true);
    for (const issue of dailyUpdates) {
      for (const entry of issue.entries) {
        expect(entry.sourceUrl).toMatch(/^https:\/\//);
        expect(publishedRoutes).toContain(entry.relatedPath);
        if (entry.sourceUrl.includes("reddit.com")) expect(entry.kind).toBe("Community report");
      }
    }
  });
  it("preserves release dates and keeps website maintenance out of the news", () => {
    const entry = updatesForApp("pdfcraft").find((item) => item.id === "pdfcraft-080")!;
    expect(entry.eventDate).toBe("2026-10-14");
    expect(entry.date).toBe("2026-10-15");
    const text = JSON.stringify(dailyUpdates);
    expect(text).not.toMatch(/Our (?:standalone )?download (?:guide|links)/);
  });
  it("records the VectorCraft RPM warning as documentation, not a shipped fix", () => {
    const entry = dailyUpdates.find((issue) => issue.date === "2026-10-16")!.entries.find((item) => item.id === "vectorcraft-rpm-runtime-limits");
    expect(entry).toBeDefined();
    expect(entry?.kind).toBe("Documentation update");
    expect(entry?.eventDate).toBe("2026-10-15");
    expect(entry?.summary).toContain("0.10.0");
    expect(entry?.summary).toContain("Rocky Linux 9");
    expect(entry?.impact).toContain("not a new release");
    expect(entry?.relatedPath).toBe("/apps/vectorcraft/");
    const source = sourcesById.get("vectorcraft-rpm-runtime-limits");
    expect(source?.url).toBe("https://github.com/storytold/vectorcraft/commit/e12a670c405b5c4a059de3be02920c0c6e05b0dc");
    expect(source?.accessedAt).toBe("2026-10-16");
    expect(appsBySlug.get("vectorcraft")?.sourceIds).toContain("vectorcraft-rpm-runtime-limits");
    expect(guideBySlug.vectorcraft.platformNotes.find(([platform]) => platform === "Linux")?.[1]).toContain("libm GLIBC_2.35");
    expect(pageUpdatedAt("/apps/vectorcraft/")).toBe("2026-12-23");
  });
});

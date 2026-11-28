"use client";

export function SourceDownload() {
  return (
    <a className="button" href="/examples/solidcraft/enclosure.sc" download
      data-pvuv-event="tutorial_source_download"
      onClick={() => {
        if (window.sitePrivacy?.get() === "accepted") {
          const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
          analytics.gtag?.("event", "tutorial_source_download", { entry_point: "solidcraft_tutorial" });
        }
      }}>
      Download the editable case (.sc)
    </a>
  );
}

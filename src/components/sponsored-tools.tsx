"use client";

import {useEffect, useRef} from "react";
import {usePathname} from "next/navigation";

const paths = new Set(["/alternatives/", "/alternatives/photoshop/", "/alternatives/acrobat/", "/apps/photocraft/", "/apps/pdfcraft/"]);

export function SponsoredTools() {
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!paths.has(path) || !ref.current || window.location.hostname !== "opensourceadobe.com") return;
    const container = ref.current;
    const mount = document.createElement("div");
    mount.dataset.sponsorSlot = "";
    const script = document.createElement("script");
    script.src = "/partners/embed.js";
    container.append(mount);
    mount.append(script);
    return () => {
      mount.dispatchEvent(new Event("partner-dispose"));
      mount.remove();
    };
  }, [path]);
  return paths.has(path) ? <div className="container sponsored-tools" ref={ref} /> : null;
}

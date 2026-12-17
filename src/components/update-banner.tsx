"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Adsterra units 31774608 (mobile) and 31774609 (desktop). Keep vendor code in an opaque origin with no
// popups, top navigation, storage access or access to the surrounding page.
const mobile = { key: "5c29f74b6bafd27d8752f040a4cafc79", width: 320, height: 50 } as const;
const desktop = { key: "b1ae531699b2c002e0db1a41aa4e6cdc", width: 728, height: 90 } as const;
type Slot = typeof mobile | typeof desktop;
const creative = ({ key, width, height }: Slot) => `<!doctype html><meta name="referrer" content="origin">
<style>body{margin:0;overflow:hidden}</style>
<script>
  function reportFill() {
    if (document.querySelector("iframe, img, video, canvas")) {
      parent.postMessage("osa-banner-rendered", "https://opensourceadobe.com");
      observer.disconnect();
    }
  }
  const observer = new MutationObserver(reportFill);
  observer.observe(document.documentElement, { childList: true, subtree: true });
</script>
<script>atOptions={key:"${key}",format:"iframe",height:${height},width:${width},params:{}}</script>
<script data-cfasync="false" src="https://bauval.org/22/${key}"></script>`;

const dismissKey = "osa-hide-update-ad";
const subscribe = () => () => {};
function eligible() {
  try {
    return window.top === window && location.origin === "https://opensourceadobe.com"
      && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
      && navigator.doNotTrack !== "1" && !localStorage.getItem(dismissKey);
  } catch {
    return false;
  }
}

export function UpdateBanner() {
  const [state, setState] = useState<"idle" | "allowed" | "closed">("idle");
  const visible = useSyncExternalStore(subscribe, eligible, () => false);
  const [slot, setSlot] = useState<Slot>(mobile);
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (state !== "allowed") return;
    // Empty or blocked responses should disappear without saving a dismissal.
    const timer = window.setTimeout(() => setState("closed"), 8000);
    function onMessage(event: MessageEvent) {
      if (frame.current && event.source === frame.current.contentWindow &&
          event.origin === "null" && event.data === "osa-banner-rendered") {
        window.clearTimeout(timer);
      }
    }
    const target = container.current;
    const observer = new ResizeObserver(() => {
      if (target && target.clientWidth < slot.width) setState("closed");
    });
    if (target) observer.observe(target);
    window.addEventListener("message", onMessage);
    return () => {
      observer.disconnect();
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [slot, state]);

  function allow(event: React.MouseEvent<HTMLButtonElement>) {
    const width = container.current?.clientWidth ?? 0;
    if (!event.nativeEvent.isTrusted || !eligible() || width < mobile.width) return;
    setSlot(width >= desktop.width ? desktop : mobile);
    setState("allowed");
  }

  function close() {
    setState("closed");
    try { localStorage.setItem(dismissKey, "1"); } catch { /* Closed for this visit. */ }
  }
  if (!visible || state === "closed") return null;

  return (
    <div ref={container} style={{ containerType: "inline-size" }}>
      <aside aria-label="Advertisement" className="update-banner" style={{ margin: "3rem auto", width: "100%", maxWidth: state === "allowed" ? slot.width : 360, textAlign: "center", fontSize: 14 }}>
        {state === "idle" ? (
          <>
            <p>Optional ad from Adsterra. Loading it shares your IP address and browser details and may use cookies. <Link href="/privacy/">Privacy</Link></p>
            <button type="button" className="text-link" onClick={allow}>Allow one ad</button>
            {" · "}
            <button type="button" className="text-link" onClick={close}>Dismiss</button>
          </>
        ) : (
          <>
            Advertisement · <button type="button" className="text-link" onClick={close}>Close ad</button>
            <iframe ref={frame} title="Adsterra advertisement" width={slot.width} height={slot.height} style={{ display: "block", border: 0, marginTop: 12 }}
              sandbox="allow-scripts" referrerPolicy="origin" srcDoc={creative(slot)} />
          </>
        )}
      </aside>
    </div>
  );
}

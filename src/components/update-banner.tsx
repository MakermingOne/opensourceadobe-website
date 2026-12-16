"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Adsterra unit 31774608. Keep vendor code in an opaque origin with no
// popups, top navigation, storage access or access to the surrounding page.
const creative = `<!doctype html><meta name="referrer" content="origin">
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
<script>atOptions={key:"5c29f74b6bafd27d8752f040a4cafc79",format:"iframe",height:50,width:320,params:{}}</script>
<script data-cfasync="false" src="https://bauval.org/22/5c29f74b6bafd27d8752f040a4cafc79"></script>`;

const dismissKey = "osa-hide-update-ad";
const subscribe = () => () => {};
function eligible() {
  try {
    return window.top === window && location.origin === "https://opensourceadobe.com"
      && !localStorage.getItem(dismissKey);
  } catch {
    return false;
  }
}

export function UpdateBanner() {
  const [state, setState] = useState<"idle" | "allowed" | "closed">("idle");
  const visible = useSyncExternalStore(subscribe, eligible, () => false);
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
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [state]);

  function close() {
    setState("closed");
    try { localStorage.setItem(dismissKey, "1"); } catch { /* Closed for this visit. */ }
  }
  if (!visible || state === "closed") return null;

  return (
    <div style={{ containerType: "inline-size" }}>
      <aside aria-label="Advertisement" className="update-banner" style={{ margin: "3rem auto", width: 320, textAlign: "center", fontSize: 14 }}>
        {state === "idle" ? (
          <>
            <p>Optional ad from Adsterra. Loading it shares your IP address and browser details and may use cookies. <Link href="/privacy/">Privacy</Link></p>
            <button type="button" className="text-link" onClick={() => setState("allowed")}>Allow one ad</button>
            {" · "}
            <button type="button" className="text-link" onClick={close}>Dismiss</button>
          </>
        ) : (
          <>
            Advertisement · <button type="button" className="text-link" onClick={close}>Close ad</button>
            <iframe ref={frame} title="Adsterra advertisement" width="320" height="50" style={{ display: "block", border: 0, marginTop: 12 }}
              sandbox="allow-scripts" referrerPolicy="origin" srcDoc={creative} />
          </>
        )}
      </aside>
    </div>
  );
}

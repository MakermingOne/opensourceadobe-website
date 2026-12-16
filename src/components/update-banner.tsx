"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

// Adsterra unit 31774608. Keep vendor code in an opaque origin with no
// popups, top navigation, storage access or access to the surrounding page.
const creative = `<!doctype html><meta name="referrer" content="no-referrer">
<style>body{margin:0;overflow:hidden}</style>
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
            <iframe title="Adsterra advertisement" width="320" height="50" style={{ display: "block", border: 0, marginTop: 12 }}
              sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={creative} />
          </>
        )}
      </aside>
    </div>
  );
}

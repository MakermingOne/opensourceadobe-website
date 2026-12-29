"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CaseDiagram } from "./case-diagram";
import { matchesOutside, maxFileSize, planCase, reference, stlBounds, type Dimensions, type Inputs } from "./geometry";
import styles from "./case.module.css";

const example = "/examples/solidcraft/enclosure-72";
const fields = [
  ["length", "Length"], ["width", "Width"], ["height", "Height"], ["wall", "Wall & floor"],
] as const;

function track(event: "tutorial_prompt_copy" | "tutorial_stl_check" | "tutorial_source_download") {
  if (window.self !== window.top || window.sitePrivacy?.get() !== "accepted") return;
  const analytics = window as Window & { gtag?: (...args: unknown[]) => void };
  analytics.gtag?.("event", event, { entry_point: "claude_3d_builds" });
  void window.sitePrivacy.withPVUV?.(send => send("event", event));
}

function Prompt({ text }: { text: string }) {
  const [feedback, setFeedback] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Copied. Paste it into a new Claude chat.");
    } catch {
      setFeedback("Select the prompt above and copy it manually.");
      return;
    }
    track("tutorial_prompt_copy");
  };
  return (
    <div className={styles.prompt}>
      <h3>Your Claude prompt</h3>
      <p>{text}</p>
      <div className="button-row">
        <button className="button" type="button" onClick={copy}>Copy prompt</button>
        <a className="text-link" href="https://claude.ai/new" target="_blank" rel="noreferrer">Open Claude ↗</a>
      </div>
      <p role="status" className={styles.note}>{feedback}</p>
    </div>
  );
}

function StlCheck({ target }: { target?: Dimensions }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mesh, setMesh] = useState<{ sizes: Dimensions; source: string }>();
  async function check(file?: File) {
    setMesh(undefined);
    setError("");
    if (file && file.size > maxFileSize) {
      setError("Choose an STL no larger than 8 MiB.");
      return;
    }
    setBusy(true);
    try {
      const input = file ?? await fetch(example + ".stl");
      if (input instanceof Response && !input.ok) throw new Error("Reference unavailable");
      const sizes = stlBounds(await input.arrayBuffer());
      if (!sizes) {
        setError("Couldn’t measure this file. Export a complete binary or ASCII STL and try again.");
        return;
      }
      setMesh({ sizes, source: file ? "Your STL" : "SolidCraft reference" });
      track("tutorial_stl_check");
    } catch {
      setError(file ? "Couldn’t read that file. Choose it again." : "Couldn’t load the reference. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.check} aria-labelledby="stl-check" id="check">
      <h2 id="stl-check">3. Check the STL dimensions</h2>
      <p>Use an axis-aligned model in millimetres. Choose a binary or ASCII STL up to 8 MiB. Your file stays in this browser.</p>
      <div className={styles.controls}>
        <label className="button">Choose your STL
          <input type="file" accept=".stl" disabled={busy} onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void check(file);
          }} />
        </label>
        <button type="button" className="button button--secondary" disabled={busy} onClick={() => void check()}>Try the reference STL</button>
      </div>
      <div className={styles.result} role="status" aria-live="polite">
        {target ? <p>Target outside <strong>{target.join(" × ")} mm</strong> · <a href="#plan">Edit dimensions</a></p> : <p>Correct the dimensions above to set a target.</p>}
        {busy && <p>Measuring…</p>}
        {error && <p className={styles.error}>{error}</p>}
        {mesh && <>
          <p>{mesh.source} (X × Y × Z) <strong>{mesh.sizes.map(n => +n.toFixed(3)).join(" × ")} mm</strong></p>
          {target && (matchesOutside(mesh.sizes, target)
            ? <p><strong>Outside dimensions match.</strong> Check the opening and floor in Section before printing.</p>
            : <p className={styles.error}><strong>Outside dimensions differ.</strong> Check the export units, orientation and selected version.</p>)}
        </>}
      </div>
      <p className={styles.note}>This compares the three outside spans in any axis order within 0.05 mm. A closed box can have the same spans as an open case. Inspect the cavity and preview the layers in your slicer.</p>
    </section>
  );
}

export function CasePlanner({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState<Inputs>(reference);
  const plan = planCase(inputs);
  return (
    <>
      <section className={styles.planner} aria-labelledby="size" id="plan">
        <div className={styles.heading}>
          <h2 id="size">1. Size the case</h2>
          <button type="button" className={styles.reset} onClick={() => setInputs(reference)}>Reset to 72 mm example</button>
        </div>
        <p>Enter the outside dimensions and thickness in millimetres.</p>
        <div className={styles.fields}>
          {fields.map(([name, label]) => (
            <label key={name}>{label}
              <input type="number" inputMode="decimal" value={inputs[name]} min="0.1" max="1000" step="0.1"
                aria-label={label + " in mm"} aria-describedby={plan.error ? "size-error" : undefined}
                onChange={event => setInputs({ ...inputs, [name]: event.target.value })} />
            </label>
          ))}
        </div>
        {plan.error ? <p className={styles.error} id="size-error" role="alert">{plan.error}</p> : (
          <div className={styles.workspace}>
            <figure>
              <CaseDiagram outside={plan.outside} thickness={plan.thickness} />
              <figcaption aria-live="polite">
                <span>Inside (L × W × D)<strong>{plan.inside.join(" × ")} mm</strong></span>
                <span>Solid volume<strong>{plan.volume.toLocaleString("en-US")} mm³</strong></span>
              </figcaption>
            </figure>
            <Prompt key={plan.prompt} text={plan.prompt} />
          </div>
        )}
        <noscript>Enable JavaScript to change the measurements or check a file. You can copy the example prompt above manually.</noscript>
      </section>
      {children}
      <StlCheck target={plan.outside} />
      <section className={styles.references} aria-labelledby="reference">
        <h2 id="reference">Compare with the SolidCraft case</h2>
        <p>These reference files come from our <Link href="/tutorials/solidcraft-parametric-enclosure/">SolidCraft enclosure tutorial</Link>. They always measure 72 × 40 × 20 mm. We checked the STL’s 564 triangles and measured a solid volume of 13,536 mm³. The prompt is an example. We haven’t tested it in Claude or printed the case.</p>
        <div className="button-row">
          <a href={example + ".step"} download onClick={() => track("tutorial_source_download")}>Download STEP</a>
          <a href={example + ".stl"} download onClick={() => track("tutorial_source_download")}>Download STL</a>
        </div>
        <h3>Why keep the parametric CAD file?</h3>
        <p>To make a longer case, open the <Link href="/tutorials/solidcraft-parametric-enclosure/">editable SolidCraft starter</Link>, change <code>caseLength</code> from 60 to 72 mm and save a copy. Export STEP and STL from that same copy. STL stores triangles. Converting those triangles to STEP won’t recover the original box, shell or named dimensions.</p>
      </section>
    </>
  );
}

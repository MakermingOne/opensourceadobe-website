import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageMetadata } from "@/lib/metadata";
import styles from "../solidcraft-parametric-enclosure/tutorial.module.css";
import preview from "./arrow.module.css";

const path = "/tutorials/anicraft-vector-animation/";
export const metadata = pageMetadata({
  path,
  title: "Make a vector animation in AniCraft",
  description: "Move a shape across twelve frames, fix a jump between poses and export a short animated image.",
});

export default function Lesson() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "AniCraft vector animation" }]} />
      <header className="page-intro">
        <h1>Make a vector animation in AniCraft</h1>
        <p className="lede">Move a shape across twelve frames, fix a jump between poses and export a short animated image.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
      </header>
      <div className={styles.lesson}>
        <section className="content-section">
          <h2>1. Draw an arrow on frame 1</h2>
          <p>Start with one layer. Draw a small arrow on the left of the stage and convert it to a symbol. Keep an instance on the stage. A filled dot alone only tells you the frame has content. The symbol instance stores the position and rotation that AniCraft needs to interpolate.</p>
          <p>Using artwork from <a href="https://www.recraft.ai/ai-models/recraft">Recraft V4 Vector</a>? Pick the SVG output and check its paths in a vector editor first. Keep the original SVG separate from the animation project.</p>
        </section>
        <section className="content-section">
          <h2>2. Make the second pose before moving the arrow</h2>
          <p>Select frame 12 and insert a keyframe. Now drag the arrow to the right. Scrub back to frame 1. If the arrow has moved there too, undo the move and add the second keyframe before dragging again.</p>
          <p>Select a frame between the two keys and choose Insert → Create Classic Tween. The timeline should show an arrow between the keys. Press Enter to play. Stop at frame 6 and check that the shape is partway across the stage.</p>
        </section>
        <section className="content-section">
          <h2>3. Check the loop outside the editor</h2>
          <p>AniCraft 0.3.0 adds animated PNG and WebP export. Save the project first, then open the exported animation in a browser. For a return trip, add a third key at frame 23 with the starting position and tween the second interval. Watch the join for a pause caused by repeating the starting pose.</p>
        </section>
        <section className="content-section">
          <h2>4. Make the arrow interactive on a web page</h2>
          <p>A looping image plays on its own. To give the reader control, use an inline SVG for the arrow and a checkbox for its two positions. This example runs in the browser, separately from the AniCraft export.</p>
          <label className={preview.track}>
            <input type="checkbox" /> Move the arrow to the right
            <svg viewBox="0 0 300 48" aria-hidden="true">
              <path fill="currentColor" d="M6 19h18v-9l16 14-16 14v-9H6z" />
            </svg>
          </label>
          <p>Click the label or tab to the checkbox and press Space. Toggle it again halfway through the move to reverse direction. Change 400ms to 800ms in the example to double the travel time.</p>
          <details>
            <summary>Copy the HTML and CSS for the interactive arrow</summary>
            <pre><code>{`<label class="track">
  <input type="checkbox"> Move the arrow to the right
  <svg viewBox="0 0 300 48" aria-hidden="true">
    <path fill="currentColor" d="M6 19h18v-9l16 14-16 14v-9H6z" />
  </svg>
</label>
<style>
  .track svg { display: block; width: 100%; max-width: 30rem; }
  .track input:checked + svg path { transform: translateX(254px); }
  @media (prefers-reduced-motion: no-preference) {
    .track path { transition: transform 400ms ease; }
  }
</style>`}</code></pre>
          </details>
        </section>
        <section className="content-section"><h2>5. Export a video with ffmpeg</h2><p>MP4 and WebM need a separately installed ffmpeg. Run <code>ffmpeg -encoders</code> and check <code>libx264</code> for MP4, plus <code>aac</code> when the animation has sound. WebM needs <code>libvpx-vp9</code>, plus <code>libopus</code> with sound. A successful <code>ffmpeg -version</code> check does not verify those encoders.</p><p>Quit and reopen AniCraft after installing. An app opened from the Dock or desktop may see a different PATH from Terminal. If necessary, set ANICRAFT_FFMPEG to the full executable path in the environment used to launch AniCraft. Host ffmpeg access from Flatpak remains unverified.</p><p><a href="https://craft.wiki/apps/anicraft/troubleshooting/#video-export-fails-mp4--webm">Follow the setup steps for your system</a>. Export a short silent animation first, then add your own sound and check the result in another player.</p></section>
      </div>
      <SourceList sources={[
  { id: "anicraft-ffmpeg", title: "AniCraft video export and encoder setup", type: "official-page", url: "https://craft.wiki/apps/anicraft/troubleshooting/", accessedAt: "2026-12-30" },
  {
    "id": "anicraft-vector-animation0",
    "title": "AniCraft keyframes and classic tweens",
    "url": "https://craft.wiki/apps/anicraft/keyframe-animation/",
    "type": "official-page",
    "accessedAt": "2026-12-16"
  },
  {
    "id": "anicraft-vector-animation1",
    "title": "AniCraft 0.3.0 export notes",
    "url": "https://github.com/storytold/anicraft/releases/tag/v0.3.0",
    "type": "official-repository",
    "accessedAt": "2026-12-16"
  }
]} />
    </article>
  );
}

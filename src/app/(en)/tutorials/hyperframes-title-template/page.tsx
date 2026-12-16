import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageMetadata } from "@/lib/metadata";
import styles from "../solidcraft-parametric-enclosure/tutorial.module.css";

const path = "/tutorials/hyperframes-title-template/";
export const metadata = pageMetadata({
  path,
  title: "Edit a HyperFrames title in two aspect ratios",
  description: "Download a four-second HTML title, edit the text once per layout and prepare wide and vertical cuts for a video timeline.",
});

export default function Lesson() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "HyperFrames title template" }]} />
      <header className="page-intro">
        <h1>Edit a HyperFrames title in two aspect ratios</h1>
        <p className="lede">Download a four-second HTML title, edit the text once per layout and prepare wide and vertical cuts for a video timeline.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
      </header>
      <div className={styles.lesson}>
        <section className="content-section">
          <h2>1. Pick a frame</h2>
          <p><a href="/examples/hyperframes-titles.zip" download>Download both editable titles (ZIP)</a>. Extract the archive. The wide folder uses 1920 × 1080 for a landscape edit. The vertical folder uses 1080 × 1920 and smaller type for a phone screen. Each contains its own index.html and loads GSAP from jsDelivr.</p>
        </section>
        <section className="content-section">
          <h2>2. Replace the two lines</h2>
          <p>In a text editor, change FIELD NOTES / 01 to your series name and The Coast Walk to your episode title in both files. Keep the tags around the words. The rule draws first, the headline settles at one second and the title fades over the last 0.4 seconds.</p>
          <p>From the folder containing the chosen index.html, use the HyperFrames CLI with Node.js installed.</p>
          <pre><code>{'npx hyperframes preview\nnpx hyperframes render'}</code></pre>
          <p>Use the preview timeline to check the first second, the hold and the fade. Opening the HTML directly can show a paused frame. If the headline wraps too far, reduce its font size in the vertical file only.</p>
        </section>
        <section className="content-section">
          <h2>3. Match the edit</h2>
          <p>Render each folder separately and name the outputs wide and vertical. Place the matching render before your first shot in FilmCraft. Check that the edges are intact and the last frame fades cleanly into the cut. Keep the HTML files for the next episode.</p>
        </section>
      </div>
      <SourceList sources={[
  {
    "id": "hyperframes-title-template0",
    "title": "HyperFrames HTML schema",
    "url": "https://github.com/heygen-com/hyperframes/blob/main/docs/reference/html-schema.mdx",
    "type": "official-repository",
    "accessedAt": "2026-12-16"
  },
  {
    "id": "hyperframes-title-template1",
    "title": "HyperFrames preview and rendering",
    "url": "https://github.com/heygen-com/hyperframes/blob/main/docs/quickstart.mdx",
    "type": "official-repository",
    "accessedAt": "2026-12-16"
  }
]} />
    </article>
  );
}

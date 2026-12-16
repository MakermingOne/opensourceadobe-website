import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageMetadata } from "@/lib/metadata";
import styles from "../solidcraft-parametric-enclosure/tutorial.module.css";

const path = "/tutorials/photocraft-data-sets/";
export const metadata = pageMetadata({
  path,
  title: "Batch export cards from CSV in PhotoCraft",
  description: "Make two cards from one layered design. Change the headline and show a badge on just one card using a two-row CSV.",
});

export default function Lesson() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "PhotoCraft data sets" }]} />
      <header className="page-intro">
        <h1>Batch export cards from CSV in PhotoCraft</h1>
        <p className="lede">Make two cards from one layered design. Change the headline and show a badge on just one card using a two-row CSV.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
      </header>
      <div className={styles.lesson}>
        <section className="content-section">
          <h2>1. Give each change its own layer</h2>
          <p>Save a copy of your design. Add a type layer for the headline and draw a small badge on another layer. Leave the background alone. In Image → Variables → Define, bind <code>Title</code> to the type layer as Text Replacement. Bind <code>Badge</code> to the badge layer as Visibility.</p>
          <p><a href="/examples/photocraft/cards.csv" download>Download the two sample rows (CSV)</a></p>
          <pre><code>{'DataSet,Title,Badge\ncoast,Coast Walk,true\nforest,Forest Trail,false'}</code></pre>
        </section>
        <section className="content-section">
          <h2>2. Import and check both rows</h2>
          <p>Choose File → Import → Variable Data Sets. Open the CSV, then inspect each row under Image → Variables → Data Sets. The first design should say Coast Walk with a badge. The second should say Forest Trail with no badge.</p>
          <p>If you see a missing-variable error, check that you defined both names before import. Use <code>true</code> for a visible badge. The wiki warns that <code>1</code> and <code>yes</code> can hide it. Its first-column rule is documented for 0.23.1. If your build offers a naming option, use the first column for names.</p>
        </section>
        <section className="content-section">
          <h2>3. Export to an empty folder</h2>
          <p>Use File → Export → Data Sets as Files and choose PNG. Open both results, compare the badge and check the longest headline for clipping. Keep the layered original for revisions. For a reversible photo cutout, follow <a href="https://www.youtube.com/watch?v=gaZOzjMmdU8">Abhishek Rai’s layer mask lesson</a> before importing the rows.</p>
        </section>
      </div>
      <SourceList sources={[
  {
    "id": "photocraft-data-sets0",
    "title": "PhotoCraft variables, CSV naming and export",
    "url": "https://craft.wiki/apps/photocraft/variables-and-data-sets/",
    "type": "official-page",
    "accessedAt": "2026-12-16"
  }
]} />
    </article>
  );
}

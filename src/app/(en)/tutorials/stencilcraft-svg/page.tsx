import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageMetadata } from "@/lib/metadata";
import styles from "../solidcraft-parametric-enclosure/tutorial.module.css";

const path = "/tutorials/stencilcraft-svg/";
const example = "https://github.com/storytold/stencilcraft/blob/9eb57890f80e713c59907e1fc31141cadec176b0/examples/botanical-stencil.stencilcraft";

export const metadata = pageMetadata({
  path,
  title: "Make a stencil SVG in StencilCraft without a cutter",
  description: "Open the botanical stencil, check its 33 paths and export an SVG. Learn how to spot a hidden shape or a change in scale.",
});

export default function StencilLesson() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "StencilCraft SVG" }]} />
      <header className="page-intro">
        <h1>Make a stencil SVG without a cutter</h1>
        <p className="lede">Start with three flowers and six diamonds. You’ll check the outlines in StencilCraft, export a separate SVG and open it again to catch missing shapes.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
      </header>
      <div className={styles.lesson}>
        <section className="content-section">
          <h2>Can I make this stencil online?</h2>
          <p>You can inspect the finished SVG in a browser. For the steps below, use the free <Link href="/download/#additional-tools-heading">StencilCraft desktop app</Link> on Windows, macOS or Linux. The project lists its browser build as planned. The desktop app is still in development.</p>
        </section>
        <section className="content-section">
          <h2>1. Open the botanical example</h2>
          <p>On the <a href={example}>botanical stencil file page</a>, choose <strong>Download raw file</strong>. In StencilCraft choose File → Open, select the <code>.stencilcraft</code> file and press <kbd>F</kbd> to fit the board to the window. Use File → Save As to work on a copy.</p>
          <p>The original board measures 480 × 420 mm. In Operations, expand the scissors row named <strong>Botanical cut paths</strong>. One operation groups 33 shapes. The number of flowers and diamonds is smaller because each flower contains several outlines.</p>
        </section>
        <section className="content-section">
          <h2>2. Find a missing outline</h2>
          <p>Open Make and select <strong>Design only</strong>. Check the sheet size and look for 33 visible paths. You can leave the cutter disconnected.</p>
          <p>For a quick check, hide one diamond on your copy and return to the preview. Expect 32 paths. Show it again before exporting. If the count is low, check visibility first. If a visible shape resists selection, check its lock in Geometry.</p>
        </section>
        <section className="content-section">
          <h2>3. Check the file outside StencilCraft</h2>
          <p>Choose Export SVG and name the file <code>botanical-proof.svg</code>. Open it in a browser and look for all six diamonds and the small gaps between petals. Then open it in a vector editor to compare dimensions in millimetres. Browser zoom can make a scaled drawing look correct.</p>
          <p>If the exported page hugs the flowers, check whether you used the artwork bounds or the whole board. Keep the editable project alongside the SVG so that you can change the operation later.</p>
        </section>
        <section className="content-section"><h2>4. Check the kerf before cutting</h2><p>Deselect the artwork and enter your measured kerf width in millimetres in the Kerf field. Turn on Preview Kerf and zoom in on a small corner. Closed cut outlines expand by half the kerf on each side; holes shrink. A hole narrower than the kerf stays on its drawn line and can come out wider than intended. Open paths and engrave operations stay unchanged.</p><p>SVG and DXF exports include the offset. If the cutter software also compensates for tool width, turn one compensation off. Start with a small test piece and measure it before sending a whole sheet.</p><p><a href="https://craft.wiki/apps/stencilcraft/compensate-for-kerf/">Follow the kerf guide and export checks</a></p></section>
      </div>
      <SourceList sources={[
        { id: "stencil-kerf", title: "Preview and export kerf compensation", type: "official-page", url: "https://craft.wiki/apps/stencilcraft/compensate-for-kerf/", accessedAt: "2026-12-30" },
        { id: "stencil-project", title: "Botanical example with board and path data", type: "official-repository", url: example, accessedAt: "2026-12-24" },
        { id: "stencil-guide", title: "StencilCraft first project", type: "official-page", url: "https://craft.wiki/apps/stencilcraft/getting-started/", accessedAt: "2026-12-24" },
        { id: "stencil-help", title: "Visibility and locking", type: "official-page", url: "https://craft.wiki/apps/stencilcraft/troubleshooting/", accessedAt: "2026-12-24" },
        { id: "stencil-platforms", title: "StencilCraft desktop and browser status", type: "official-repository", url: "https://github.com/storytold/stencilcraft", accessedAt: "2026-12-24" },
      ]} />
    </article>
  );
}

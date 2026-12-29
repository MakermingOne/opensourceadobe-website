import Image from "next/image";
import Link from "next/link";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageUpdatedAt } from "@/content/page-dates";
import { pageMetadata } from "@/lib/metadata";
import { SourceDownload } from "./source-download";
import styles from "./tutorial.module.css";

const path = "/tutorials/solidcraft-parametric-enclosure/";
const release = "https://github.com/tangency-labs/solidcraft/releases/tag/v0.51.2";
const image = "/images/og/solidcraft-enclosure.png";
const accessedAt = pageUpdatedAt(path);

export const metadata = pageMetadata({
  path,
  title: "SolidCraft Tutorial: Resize and Export a Parametric Enclosure",
  description: "Download an editable SolidCraft case, change its length from 60 to 72 mm, and export STEP and STL files. Check the cavity, wall thickness and volume at each size.",
});

export default function SolidCraftEnclosure() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "SolidCraft enclosure" }]} />
      <header className="page-intro">
        <h1>Resize a parametric enclosure in <span>SolidCraft.</span></h1>
        <p className="lede">A 56 mm cavity is too short for a 64 mm board. Lengthen this open-top case by 12 mm and you’ll have 2 mm of clearance at each end, with the same 2 mm walls and floor.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
        <SourceDownload />
      </header>

      <div className={`article-body ${styles.lesson}`}>
        <figure>
          <Image src={image} alt="Isometric view into the open rectangular case, showing its floor and four thin walls" width={1200} height={630} priority />
          <figcaption>The starter case measures 60 × 40 × 20 mm on the outside.</figcaption>
        </figure>

        <section>
          <h2>1. Open the starter case</h2>
          <p>Download <code>enclosure.sc</code> above. In SolidCraft, choose <strong>File → Open</strong> and select it. Look down into the case. The Box feature sets the outside dimensions. Shell removes the top face and takes material from the inside of the other five faces.</p>
          <p>For the commands below, download the <code>solidcraft-cli</code> archive for your operating system from the <a href={release}>0.51.2 release</a>. Extract the executable beside <code>enclosure.sc</code> and open a terminal in that folder. These commands use macOS or Linux syntax. In PowerShell use <code>.\solidcraft-cli.exe</code> in place of <code>./solidcraft-cli</code>.</p>
        </section>

        <section>
          <h2>2. Give the board more room</h2>
          <p>The model has four driving dimensions. <code>caseLength</code>, <code>caseWidth</code> and <code>caseHeight</code> size the box. <code>wall</code> controls the shell thickness. Change just <code>caseLength</code> from <strong>60 mm</strong> to <strong>72 mm</strong>. This command rebuilds the starter and saves the longer case as a second editable design.</p>
          <pre><code>{'./solidcraft-cli run enclosure.sc --param "caseLength=72 mm" --save enclosure-72.sc'}</code></pre>
          <p>Open <code>enclosure-72.sc</code> to inspect it. To make the same edit in the app, open the starter, use <strong>Manage → Parameters</strong>, set the expression for <code>caseLength</code> to <code>72 mm</code>, apply it, then use <strong>Save As</strong> for the longer copy.</p>
        </section>

        <section>
          <h2>3. Check the cavity</h2>
          <p>Subtract two wall thicknesses from the outside length and width. For the depth, subtract only the floor. Run these two measurements and compare the solid volumes with the values below.</p>
          <pre><code>{'./solidcraft-cli eval enclosure.sc\n./solidcraft-cli eval enclosure-72.sc'}</code></pre>
          <table>
            <caption>Dimensions in length × width × height order</caption>
            <thead><tr><th scope="col">Measure</th><th scope="col">Starter</th><th scope="col">Longer case</th></tr></thead>
            <tbody>
              <tr><th scope="row">Outside (mm)</th><td>60 × 40 × 20</td><td>72 × 40 × 20</td></tr>
              <tr><th scope="row">Cavity (mm)</th><td>56 × 36 × 18</td><td>68 × 36 × 18</td></tr>
              <tr><th scope="row">Solid volume (mm³)</th><td>11,712</td><td>13,536</td></tr>
            </tbody>
          </table>
          <p>If the outside length still reads 60 mm, check which file you opened. If the opening measures 68 mm but its depth has changed, check that <code>wall</code> is 2 mm and <code>caseHeight</code> is 20 mm.</p>
        </section>

        <section>
          <h2>4. Export the longer case</h2>
          <p>Run the export on the saved 72 mm design. STEP carries the solid into another CAD tool. STL supplies a triangle mesh for a slicer. Keep the .sc file for the next parameter change.</p>
          <pre><code>{'./solidcraft-cli run enclosure-72.sc --out enclosure-72.step --out enclosure-72.stl\n./solidcraft-cli eval enclosure-72.step'}</code></pre>
          <p>The reopened STEP should contain one solid with a volume of 13,536 mm³. When importing the STL into a slicer, use millimetres and check the 72 × 40 mm footprint before scaling. You can compare your output with the tested <a href="/examples/solidcraft/enclosure-72.step" download>STEP</a> and <a href="/examples/solidcraft/enclosure-72.stl" download>STL</a>.</p>
          <p>Want to compare the same design with an AI model? Use the <Link href="/tutorials/claude-3d-builds/">Claude 3D Builds prompt and STL checker</Link> to measure the outside of either export in your browser.</p>
        </section>
      </div>

      <section className="content-section">
        <h2>Size a removable lid for the 72 mm case</h2>
        <p>Make a separate 72 × 40 × 2 mm plate. The opening is 68 × 36 mm. For a locating lip, start with 0.25 mm clearance per side. Subtract twice that gap from each opening dimension to get a 67.5 × 35.5 mm rectangle. Centre it on the underside and extend it 1 mm towards the cavity.</p>
        <p>For a parametric fit, use caseLength − 2 × wall − 2 × gap for the lip length and repeat with caseWidth. Check clearance above the board and print a short corner sample first. The lid is a design exercise. The downloadable model contains the tray only.</p>
        <p>Looking for Forma or Sculta with Blender? <a href="https://github.com/wrong-nebula/sculta">Sculta</a> is a separate modelling engine with a command line and MCP server. Keep the SolidCraft source for dimension changes and compare exported geometry before moving between tools.</p>
      </section>
      <SourceList sources={[
        { id: "solidcraft-release", type: "official-repository", title: "SolidCraft 0.51.2 release and CLI downloads", url: release, accessedAt },
        { id: "solidcraft-parameters", type: "official-page", title: "SolidCraft guide to parameters and expressions", url: "https://docs.solidcraft.io/guide/parameters.html", accessedAt },
        { id: "solidcraft-files", type: "official-page", title: "SolidCraft file formats and export options", url: "https://docs.solidcraft.io/guide/files.html", accessedAt },
      ]} />
    </article>
  );
}

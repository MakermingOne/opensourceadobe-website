import Link from "next/link";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageUpdatedAt } from "@/content/page-dates";
import { pageMetadata } from "@/lib/metadata";
import { CasePlanner } from "./case-planner";
import styles from "./case.module.css";

const path = "/tutorials/claude-3d-builds/";
const help = "https://support.claude.com/en/articles/19151300-get-started-with-claude-3d-builds";
const announcement = "https://claude.com/changelog/design-3d-parts-in-claude";
const accessedAt = pageUpdatedAt(path);

export const metadata = {
  ...pageMetadata({
    path,
    title: "Claude 3D Builds for 3D Printing and STL Checks",
    description: "Make a Claude 3D Builds prompt for a custom case. Check the inside dimensions, export STEP or STL and compare your STL with a SolidCraft example in your browser.",
  }),
  keywords: ["Claude 3D Builds", "Claude 3D printing", "STL dimension checker", "STEP export", "SolidCraft enclosure"],
};

export default function ClaudeBuildsLesson() {
  return (
    <article className={`container page-shell tutorials-page ${styles.lesson}`}>
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "Claude 3D Builds" }]} />
      <header className="page-intro">
        <h1>Design a case with <span>Claude 3D Builds</span></h1>
        <p className="lede">Size an open-top case for 3D printing. Copy the prompt into Claude, then <a href="#check">check your STL</a> against your plan.</p>
        <p className="updated">Last updated <PageUpdated path={path} /></p>
      </header>
      <CasePlanner>
        <section className={styles.guide} aria-labelledby="export">
          <h2 id="export">2. Build in Claude and export</h2>
          <ol>
            <li><strong>Start a new chat.</strong> Paste the prompt and send it. Anthropic lists 3D Builds as a beta for Pro, Max and Ultra. If it’s missing, check <strong>Settings → Capabilities → Create and edit files</strong> in the <a href={help}>setup guide</a>.</li>
            <li><strong>Measure the opening.</strong> Use <strong>Measure</strong> across the inner faces. Use <strong>Section</strong> to check the floor. In the 72 mm example, subtract two 2 mm walls to get 68 mm inside. The top is open, so subtract just the floor from the 20 mm height to get 18 mm of depth.</li>
            <li><strong>Correct one dimension at a time.</strong> If the opening is 64 mm instead of 68 mm, try “Keep the outside length at 72 mm. Make both end walls 2 mm thick and measure the opening again.”</li>
            <li><strong>Choose Share → Export.</strong> Use STL for the check below, 3MF for print settings, or STEP to open the solid in <Link href="/tutorials/solidcraft-parametric-enclosure/">SolidCraft</Link>. STEP carries the shape without its feature history. Keep the original design for further edits.</li>
          </ol>
          <p>Already have a design? Attach the <a href="#reference">reference STEP</a> to a chat and ask Claude to open it in 3D Builds. You can also try the file checker below without a Claude account.</p>
        </section>
      </CasePlanner>
      <SourceList sources={[
        { id: "claude-3d-builds-help", type: "official-page", title: "Anthropic guide to creating, measuring and exporting 3D Builds", url: help, accessedAt },
        { id: "claude-3d-builds-beta", type: "official-page", title: "Anthropic’s Claude 3D Builds beta announcement", url: announcement, accessedAt },
        { id: "solidcraft-import", type: "official-page", title: "SolidCraft import and export formats", url: "https://docs.solidcraft.io/guide/files.html", accessedAt },
      ]} />
    </article>
  );
}

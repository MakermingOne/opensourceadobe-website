import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageUpdated } from "@/components/page-updated";
import { SourceList } from "@/components/source-list";
import { pageMetadata } from "@/lib/metadata";
import styles from "../solidcraft-parametric-enclosure/tutorial.module.css";

const path = "/tutorials/creative-media-workflows/";
export const metadata = pageMetadata({
  path,
  title: "Plan a HappyWan shot and an ACE Music soundtrack",
  description: "Price a five-second HappyWan shot, test continuity across a cut and prepare local audio with ACE Music V1 Flash.",
});

export default function Lesson() {
  return (
    <article className="container page-shell tutorials-page">
      <Breadcrumbs currentPath={path} items={[{ label: "Home", href: "/" }, { label: "Tutorials", href: "/tutorials/" }, { label: "Video and audio workflow" }]} />
      <header className="page-intro">
        <h1>Plan a HappyWan shot and an ACE Music soundtrack</h1>
        <p className="lede">Price a five-second HappyWan shot, test continuity across a cut and prepare local audio with ACE Music V1 Flash.</p>
        <p className="updated">Last updated: <PageUpdated path={path} /></p>
      </header>
      <div className={styles.lesson}>
        <section className="content-section">
          <h2>HappyWan prompt guide for a matching cut</h2>
          <p>Start with a shot you can describe precisely. Try “A locked camera faces a blue enamel mug on a pale oak table. Morning light comes from the left. A hand turns the handle towards the window.” For a second shot, change only the framing to a close-up. Compare the handle, table grain and direction of the shadow at the cut.</p>
          <p>If the mug changes shape, keep the wider shot and try a crop before paying for another generation. This exercise uses a hosted endpoint. It provides no local model download.</p>
        </section>
        <section className="content-section">
          <h2>HappyWan pricing on fal</h2>
          <p>On 16 December 2026, fal listed its standard text-to-video endpoint at $0.05 per second for 480p, $0.10 for 720p and $0.20 for 1080p. At those rates two five-second 720p clips cost $1.00 before discounts. A third attempt adds $0.50. Check the current rate and any promotion on the endpoint you actually use.</p>
        </section>
        <section className="content-section">
          <h2>Try a local music cue with ACE Music V1 Flash</h2>
          <p>Follow the project’s installer for your hardware. Its guide lists about 13 GB of disk space and configurations starting at 8 GB of GPU memory. Start with a built-in example so you can check audio output before writing a prompt.</p>
          <pre><code>{'acemusic examples\nacemusic run --example 009 -o duet.flac'}</code></pre>
          <p>Listen to the file, then try your own instrumental description. In your audio editor, mark a ten-second section and fade its end. Mute the source clip if it already carries music. Listen across the cut on headphones before exporting the edit.</p>
        </section>
      </div>
      <SourceList sources={[
  {
    "id": "creative-media-workflows0",
    "title": "fal HappyWan text-to-video rates",
    "url": "https://fal.ai/models/alibaba/happy-wan/text-to-video",
    "type": "official-page",
    "accessedAt": "2026-12-16"
  },
  {
    "id": "creative-media-workflows1",
    "title": "ACE Music V1 Flash installation and examples",
    "url": "https://github.com/ACE-Music/ACE-Music-V1-Flash",
    "type": "official-repository",
    "accessedAt": "2026-12-16"
  }
]} />
    </article>
  );
}

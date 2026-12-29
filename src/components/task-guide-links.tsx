import { taskGuides } from "@/content/task-guides";

export function TaskGuideLinks({ slug }: { slug: string }) {
  const guide = taskGuides.find((item) => item.slug === slug);
  if (!guide) return null;
  return <section className="landing-section" aria-labelledby="task-guide-heading">
    <h2 id="task-guide-heading">{guide.title}</h2>
    <p>{guide.summary}</p>
    {slug === "lightcraft" && <p>Before opening a library in 0.24.0, quit LightCraft and back up the whole library, including prefs.json. Earlier versions cannot open the upgraded catalog. The automatic desktop copies cover the catalog only; the web version keeps no upgrade backup.</p>}
    <p><a href={guide.url}>Choose a task in Craft Wiki →</a></p>
  </section>;
}

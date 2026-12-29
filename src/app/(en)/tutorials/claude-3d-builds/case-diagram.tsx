import type { Dimensions } from "./geometry";
import styles from "./case.module.css";

type Point = [number, number];

// Isometric projection of the outside box and the recessed floor.
export function CaseDiagram({ outside, thickness: t }: { outside: Dimensions; thickness: number }) {
  const [l, w, h] = outside;
  const cos = Math.sqrt(3) / 2;
  const scale = Math.min(340 / ((l + w) * cos), 198 / ((l + w) / 2 + h));
  const project = (x: number, y: number, z: number): Point => [
    222 + (x - y - (l - w) / 2) * scale * cos,
    134 + ((x + y) / 2 - z - ((l + w) / 2 - h) / 2) * scale,
  ];
  const loop = (inset: number, z: number) => [
    project(inset, inset, z), project(l - inset, inset, z),
    project(l - inset, w - inset, z), project(inset, w - inset, z),
  ];
  const base = loop(0, 0);
  const rim = loop(0, h);
  const opening = loop(t, h);
  const floor = loop(t, t);
  const polygon = (...points: Point[]) => "M" + points.join("L") + "Z";

  function dimension(a: Point, b: Point, angle: number, size: number) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const label = size + " mm";
    if (length < label.length * 8) return null;
    return (
      <g transform={`translate(${a.join(" ")}) rotate(${angle})`}>
        <path d={`M0 5V23 M${length} 5V23 M0 16H${length}`} stroke="var(--muted)" strokeWidth="1" />
        <text x={length / 2} y="34" textAnchor="middle">{label}</text>
      </g>
    );
  }

  return (
    <svg viewBox="0 0 460 290" role="img" aria-label={`Open-top case, ${outside.join(" by ")} mm outside, ${t} mm walls and floor`} className={styles.drawing}>
      <defs><clipPath id="case-opening"><path d={polygon(...opening)} /></clipPath></defs>
      <g stroke="var(--accent-ink)" strokeWidth="1.25" strokeLinejoin="round">
        <path d={polygon(...opening)} fill="var(--accent-soft)" />
        <g clipPath="url(#case-opening)">
          <path d={polygon(opening[3], opening[0], floor[0], floor[3])} fill="var(--accent)" />
          <path d={polygon(opening[0], opening[1], floor[1], floor[0])} fill="var(--accent-on-dark)" />
        </g>
        <path d={polygon(rim[3], rim[2], base[2], base[3])} fill="var(--accent-on-dark)" />
        <path d={polygon(rim[2], rim[1], base[1], base[2])} fill="var(--accent)" />
        <path d={polygon(...rim) + polygon(...opening)} fillRule="evenodd" fill="var(--bg-raised)" />
      </g>
      {dimension(base[3], base[2], 30, l)}
      {dimension(base[2], base[1], -30, w)}
      {dimension(base[1], rim[1], -90, h)}
    </svg>
  );
}

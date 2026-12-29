export const reference = { length: "72", width: "40", height: "20", wall: "2" };
export type Inputs = typeof reference;
export type Dimensions = [number, number, number];

export function planCase(inputs: Inputs) {
  const values = [inputs.length, inputs.width, inputs.height, inputs.wall];
  if (values.some(raw => !/^(?:\d+(?:\.\d?)?|\.\d)$/.test(raw) || +raw < 0.1 || +raw > 1000)) {
    return { error: "Enter each size from 0.1 to 1,000 mm, with at most one decimal place." } as const;
  }

  // Integer tenths keep the dimensions and subtracted volumes exact.
  const [l, w, h, t] = values.map(raw => Math.round(+raw * 10));
  if (2 * t >= l || 2 * t >= w || t >= h) {
    return { error: "Leave space inside. Length and width must each exceed twice the wall thickness, and height must exceed the floor thickness." } as const;
  }

  const outside: Dimensions = [l / 10, w / 10, h / 10];
  const inside: Dimensions = [(l - 2 * t) / 10, (w - 2 * t) / 10, (h - t) / 10];
  const volume = (l * w * h - (l - 2 * t) * (w - 2 * t) * (h - t)) / 1000;
  const prompt = [
    "Use 3D Builds to design one open-top rectangular case for 3D printing.",
    "Make the outside " + outside.join(" × ") + " mm (length × width × height).",
    "Use square corners, a flat base and a uniform thickness of " + t / 10 + " mm for the four walls and floor.",
    "Leave the top completely open. Omit lids, holes, ribs and fillets.",
    "Check that the clear opening is " + inside[0] + " × " + inside[1] + " mm and the usable depth is " + inside[2] + " mm.",
    "Keep the sides aligned with the axes and prepare a solid for STEP and STL export.",
  ].join(" ");
  return { outside, inside, thickness: t / 10, volume, prompt };
}

export const maxFileSize = 8 * 1024 * 1024;

// An STL has no reliable unit field. Measure only its axis-aligned extents.
// No file names, vertex arrays or file contents are retained by the UI.
export function stlBounds(data: ArrayBuffer): Dimensions | null {
  if (data.byteLength < 84 || data.byteLength > maxFileSize) return null;
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  function vertex(x: number, y: number, z: number) {
    const point = [x, y, z];
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], point[axis]);
      high[axis] = Math.max(high[axis], point[axis]);
    }
  }

  const view = new DataView(data);
  const count = view.getUint32(80, true);
  // Binary headers can also start with "solid".
  if (count > 0 && 84 + count * 50 === data.byteLength) {
    for (let start = 84; start < data.byteLength; start += 50) {
      for (let offset = start + 12; offset < start + 48; offset += 12) {
        vertex(view.getFloat32(offset, true), view.getFloat32(offset + 4, true), view.getFloat32(offset + 8, true));
      }
    }
  } else {
    const text = new TextDecoder().decode(data).trim();
    if (!/^solid\b/i.test(text) || !/\bendsolid\b[^\r\n]*$/i.test(text)) return null;
    let vertices = 0;
    for (const match of text.matchAll(/^[ \t]*vertex\b(.*)$/gim)) {
      const values = match[1].trim().split(/\s+/);
      if (values.length !== 3 || values.some(value => !Number.isFinite(Number(value)))) return null;
      vertex(+values[0], +values[1], +values[2]);
      vertices++;
    }
    if (vertices === 0 || vertices % 3 !== 0) return null;
  }

  const bounds: Dimensions = [high[0] - low[0], high[1] - low[1], high[2] - low[2]];
  return bounds.every(size => Number.isFinite(size) && size > 0) ? bounds : null;
}

export function matchesOutside(bounds: Dimensions, target: Dimensions) {
  // A quarter turn can exchange axes without changing the physical dimensions.
  const sorted = (sizes: Dimensions) => [...sizes].sort((a, b) => a - b);
  const expected = sorted(target);
  return sorted(bounds).every((size, i) => Math.abs(size - expected[i]) <= 0.05 + 1e-9);
}

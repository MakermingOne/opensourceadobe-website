import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Lesson from "@/app/(en)/tutorials/claude-3d-builds/page";
import { matchesOutside, maxFileSize, planCase, reference, stlBounds } from "@/app/(en)/tutorials/claude-3d-builds/geometry";

const file = () => Uint8Array.from(readFileSync("public/examples/solidcraft/enclosure-72.stl")).buffer;

describe("Claude 3D Builds enclosure lesson", () => {
  it("keeps the example, prompt, references and provenance accessible without hydration", () => {
    const html = renderToStaticMarkup(createElement(Lesson));
    expect(html).toContain("Use 3D Builds to design");
    expect(html).toContain("13,536");
    expect(html).toContain("haven’t tested it in Claude");
    expect(html).toContain("support.claude.com/en/articles/19151300");
    for (const ext of ["step", "stl"]) expect(html).toContain("/examples/solidcraft/enclosure-72." + ext);
    expect(readFileSync("public/examples/solidcraft/enclosure-72.step", "utf8")).toContain("ISO-10303-21");
  });

  it("subtracts two walls but only one floor, including decimal sizes", () => {
    expect(planCase(reference)).toMatchObject({ outside: [72, 40, 20], inside: [68, 36, 18], volume: 13536 });
    expect(planCase({ ...reference, length: "60" })).toMatchObject({ inside: [56, 36, 18], volume: 11712 });
    const fractional = planCase({ ...reference, height: "27.4", wall: "1.8" });
    expect(fractional.inside).toEqual([68.4, 36.4, 25.6]);
    expect(fractional.prompt).toContain("68.4 × 36.4 mm");
    expect(fractional.prompt).toContain("25.6 mm");
  });

  it("prevents copying an invalid plan", () => {
    for (const value of ["", "-1", "0", "NaN", "Infinity", "20", "1.23", "1001"]) {
      const result = planCase({ ...reference, wall: value });
      expect(result.error).toBeTruthy();
      expect(result.prompt).toBeUndefined();
    }
    for (const fields of [{ length: "4" }, { width: "4" }, { height: "2" }]) {
      expect(planCase({ ...reference, ...fields }).error).toBeTruthy();
    }
  });

  it("reads actual binary STL coordinates, even with an ambiguous header", () => {
    const bytes = file();
    expect(new DataView(bytes).getUint32(80, true)).toBe(564);
    expect(stlBounds(bytes)).toEqual([72, 40, 20]);
    new Uint8Array(bytes).set(new TextEncoder().encode("solid example"));
    expect(stlBounds(bytes)).toEqual([72, 40, 20]);
    new DataView(bytes).setFloat32(96, NaN, true);
    expect(stlBounds(bytes)).toBeNull();
    expect(stlBounds(bytes.slice(0, -1))).toBeNull();
    expect(stlBounds(new ArrayBuffer(maxFileSize + 1))).toBeNull();
  });

  it("measures signed ASCII coordinates and rejects invalid or missing vertices", () => {
    const ascii = `solid tray
    facet normal 0 0 0
      outer loop
        vertex -36 -20 0
        vertex 36 20 0
        vertex 0 20 2e1
      endloop
    endfacet
    endsolid tray`;
    const parse = (raw: string) => stlBounds(new TextEncoder().encode(raw).buffer);
    expect(parse(ascii)).toEqual([72, 40, 20]);
    expect(parse(ascii.replace("2e1", "NaN"))).toBeNull();
    expect(parse(ascii.replace("vertex -36 -20 0", ""))).toBeNull();
    expect(parse(ascii.replace("endsolid", "truncated"))).toBeNull();
    expect(parse(ascii.replace("2e1", "0"))).toBeNull();
  });

  it("allows quarter-turns and small mesh rounding while catching scale errors", () => {
    expect(matchesOutside([20, 40.05, 72], [72, 40, 20])).toBe(true);
    expect(matchesOutside([72, 40.06, 20], [72, 40, 20])).toBe(false);
    expect(matchesOutside([7.2, 4, 2], [72, 40, 20])).toBe(false);
  });
});

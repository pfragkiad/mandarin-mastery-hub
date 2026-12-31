import { readFileSync } from "node:fs";
import postcss from "postcss";
import { expect, it } from "vitest";

/** Variables set by DOM measurements/inline state rather than a stylesheet declaration.
 * Keep each exemption attached to its writer so an abandoned binding cannot mask a typo. */
const runtimeOwners: Record<string, string> = {
  "--confetti-x": "src/components/tutor/perfect-celebration.tsx",
  "--confetti-y": "src/components/tutor/perfect-celebration.tsx",
  "--confetti-turn": "src/components/tutor/perfect-celebration.tsx",
  "--search-auto-height": "src/components/tutor/global-search.tsx",
  "--search-min-height": "src/components/tutor/global-search.tsx",
  "--detail-sheet-height": "src/components/tutor/detail-sheet.tsx",
  "--tile-per-line": "src/components/tutor/word-card.tsx",
};

/** Radix supplies these on its portalled content; they are not app theme aliases. */
const radixVariables = new Set([
  "--radix-popover-trigger-width",
  "--radix-popover-content-available-height",
  "--radix-dropdown-menu-trigger-width",
]);

it("gives every required CSS variable a stylesheet or runtime owner", () => {
  const sheet = postcss.parse(readFileSync("src/styles.css", "utf8"));
  const declared = new Set<string>();
  sheet.walkDecls((declaration) => {
    if (declaration.prop.startsWith("--")) declared.add(declaration.prop);
  });
  for (const [name, owner] of Object.entries(runtimeOwners)) {
    expect(readFileSync(owner, "utf8"), `${name} runtime owner`).toContain(name);
    declared.add(name);
  }
  const missing: string[] = [];
  sheet.walkDecls((declaration) => {
    // A comma supplies a fallback for this reference. Continue scanning its contents:
    // var(--optional, var(--missing)) must still report the required inner variable.
    for (const match of declaration.value.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)) {
      const name = match[1]!;
      if (match[2] === "," || declared.has(name) || radixVariables.has(name)) continue;
      missing.push(`line ${declaration.source?.start?.line}: ${declaration.prop} requires ${name}`);
    }
  });
  expect(missing).toEqual([]);
});

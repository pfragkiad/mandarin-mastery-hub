# R1 — Unused UI and dependency cleanup

Completed 2026-12-31 against planning baseline `808c1cf1c`. This implements R1 of the [batch plan](component-refactor-plan.md); R4, R2 and R3 remain unstarted.

| Change | Commit | Result |
| --- | --- | --- |
| Remove unused source modules | `f5c87b1db` | 26 generated UI modules plus their exclusive mobile hook removed; 3,169 source lines deleted |
| Remove exclusive/unused companion dependencies | `02bd67b4e` | 19 direct dependencies removed; npm and Bun lockfiles synchronized |

**Source evidence and scope**

The import/export audit parsed 792 tracked TypeScript/JavaScript files, including tests and configuration, and resolved relative imports, `@/` aliases and literal dynamic imports. Every incoming import of the 26 candidates came from another removed module. Repository searches checked additional scripts/configuration and dynamic loaders; the two `import.meta.glob` patterns load data rather than UI modules. No exact imports of the removed modules or references to the removed packages remain in retained code/configuration.

Removed from `src/components/ui/`:

```text
alert, aspect-ratio, avatar, badge, breadcrumb, calendar, card,
carousel, chart, command, context-menu, form, input-otp, label,
menubar, navigation-menu, pagination, progress, resizable,
scroll-area, sidebar, skeleton, slider, table, toggle-group, toggle
```

The removed `src/hooks/use-mobile.tsx` had one consumer: the removed generated sidebar. The active navigation remains in [the tutor shell](../src/components/tutor/shell.tsx). The unused Slider wrapper was removed, while `@radix-ui/react-slider` stays because active controls import that package directly.

**Dependency changes**

Removed the 17 packages whose code consumers were exclusively in the deleted UI group:

```text
@radix-ui/react-aspect-ratio, @radix-ui/react-avatar,
@radix-ui/react-context-menu, @radix-ui/react-label,
@radix-ui/react-menubar, @radix-ui/react-navigation-menu,
@radix-ui/react-progress, @radix-ui/react-scroll-area,
@radix-ui/react-toggle, @radix-ui/react-toggle-group,
cmdk, embla-carousel-react, input-otp, react-day-picker,
react-hook-form, react-resizable-panels, recharts
```

Also removed two unused companions: `@hookform/resolvers` had no code consumers and retained a peer dependency on the removed form library; `date-fns` had no direct code consumers and its only installed dependency consumer was the removed `react-day-picker`.

The direct runtime dependency count decreased from **58 to 39**. All retained manifest version specifications remain unchanged.

The pre-existing npm lockfile omitted three active manifest dependencies and their dependency records. It now includes their already-installed versions: `fflate@0.8.4`, `html2canvas-pro@2.6.6` and `pdf-lib@1.17.1`, together with their four already-installed transitive records. This is why the npm diff adds seven entries as well as removing 62. Existing retained npm versions, tarball resolutions and integrity values remain unchanged; derived dependency/peer flags were updated as needed.

The Bun lockfile removes 61 package entries. Every surviving package record has an identical counterpart in the previous lockfile, including resolution/integrity and platform metadata; existing records may be rehoisted under different keys. Its lockfile/config versions remain unchanged. Bun 1.5.0 generated and validated the lockfile without installing it as a project dependency.

**Validation**

- TypeScript passed before removal, after source removal and after dependency pruning: `npx tsc --noEmit`.
- **145 tests passed across 13 suites**, both before and after the dependency cleanup. These cover the retained CloseButton, shared icon controls, filter forms/selects, card headings/rows/meanings, practice/reset behavior, game controls and CSS safety/token/spacing/chevron rules. On this Node installation, the test invocation uses `NODE_OPTIONS=--no-experimental-webstorage` for JSDOM storage.
- The production build passed after source removal and again against the pruned installation. Build output still includes asset/configuration/bundling warnings; no active component implementations or stylesheet source rules were changed in R1.
- **32 built-CSS browser checks passed** at exact 390px/1280px in light/dark themes via [check-css-controls.py](../scripts/check-css-controls.py). These are computed-style DOM fixtures, not a full-route screenshot tour.
- `npm ls --depth=0 --json` reports no root dependency problems. npm's offline install dry run and Bun's frozen-lockfile check pass. Both lockfile roots match the manifest; retained package binding comparisons pass.
- The emitted stylesheet decreased from **1,736,073 to 1,704,211 bytes**, a measured reduction of **31,862 bytes**. This follows the broad Tailwind source scan no longer seeing the deleted scaffolding. No JavaScript bundle-size or runtime-speed improvement is claimed.

No catalogue data, recordings, stroke geometry, font declarations or font assets were changed. No source fingerprints were refreshed. Lockfile comparisons used parsed dependency records; repository-text newline differences were not treated as package changes. The pre-existing untracked `reports/image.png` was left local and untouched.

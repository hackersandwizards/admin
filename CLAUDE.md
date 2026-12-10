# CLAUDE.md

The admin engine, `@hackersandwizards/admin`: serves the hub across all repositories and checks item
files. The concept and its decisions are in os `docs/agent-work/2026-11-02-admin-engine.md`.

This repo is public on GitHub (`github.com/hackersandwizards/admin`), its history included. It
holds code only: no real item, report, client, person, deal, price or Company OS screenshot, in
code, fixtures, tests or commit messages. Fixtures use invented names.

Consumers install it as a Git dependency pinned to a tag, `#v<version>`. A release is a lightweight tag
`v<version>` (`git tag`, never `-a`) matching `package.json`; renaming a command, changing its arguments or moving an
exported file is a release whose commit names the change. After the tag, run `bun run raise-all`: it raises every consumer checkout on the machine, and an agent opens only a consumer it reports red. A change of devDependencies alone ships nothing and is no release.

## Layout

- `bin/`: the two commands. `src/`: item format and check (`items.ts`, `item-validation.ts`, `item-source.ts`),
  git access and sources at HEAD or from the working tree (`git.ts`), repository metadata, config,
  Markdown, diagrams, entities and display helpers (`repo.ts`, `repo-config.ts`, `markdown.ts`,
  `diagrams.ts`, `entities.ts`, `display.ts`), the hub's repository search (`hub.ts`), prerequisite
  graphs (`needs-graph.ts`), page data (`site-data.ts`) and the Astro build (`build.ts`), the hub's
  server (`serve.ts`, `serve-repos.ts`, `serve-pages.ts`, `serve-files.ts`, `serve-http.ts`).
- `site/`: the Astro site the build renders, brand's components and elements, the shell's own
  layout (`site/src/layout.css`), and the browser scripts (`site/src/theme.js` and
  `site/src/admin.js` with its `storage.ts`, `time.ts`, `visits.ts`, `answer-rules.ts`,
  `answers.ts`, `filter-rules.ts`, `repos.ts`, `filters.ts` and `reveal.ts` modules).
- `catalog/`: the catalog of the site's pages and components on the invented fixture, in
  scaffolding's catalog shell (`catalog()` preset); its address on the hub is in `docs/hub.md`.
  `bun run catalog` serves it live at http://127.0.0.1:4332/ (restart it after editing
  `site/src/admin.js` or the modules it imports, bundled at start), `bun run build` writes it to `dist/catalog/`. Every component and page type has a story, guarded by `admin.test.ts`.
  `bun run dev` runs the hub (`admin-serve`) on 4329. `brand-elements.json` lists the brand
  elements the site uses and the ones it keeps, and holds the catalog's Content-Security-Policy
  (`csp`), which `serve-http.ts` sends for the catalog and `policy()` in `site/src/data.ts` extends for the
  hub's pages.
- `test/`: tests and invented fixtures. `test/pages/` holds the tests that build or read rendered
  pages. `no-values.ts` checks that no design value lives here.
- `docs/`: `items.md`, what `admin-check` enforces, and `hub.md`, what the hub does and reads from a
  repository's `package.json` or `docs/agent-work/admin.json`. The README links them and holds no reference of its own.
  `<date>-performance.md` is the last polish's measurements, replaced by the next.
- `docs/agent-work/`: empty but for `.gitkeep`, since scaffolding's skeleton requires the folder; no
  item or report goes here.

## Design values

The pages take every colour, size and font from `@hackersandwizards/brand`: tokens, the expert
set, the shared elements at the dense scale and the internal header. The one exception is the
shell's layout, `site/src/layout.css`: the rail's and the page's lengths are the admin's own, its
colours and type roles brand's. `bun run check:values` fails on a colour, a custom property or a
Tailwind arbitrary value defined here.

## Pages

A control that commits an answer (an option, Pick recommended, Agree or Veto, Decide later, done)
sits only where the text it answers is on screen: in the opened row, never on a closed row.

## Checks

`bun run test` runs the source and fixture tests at push and in the full gate.
`bun --bun vitest run test/pages` runs the tests that build or read rendered pages, including the
Chrome tests. The full gate runs them as `browser-test`. Both suites use Vitest with Bun and read the
gate's `SCAFFOLDING_TEST_TIMEOUT_MS`.

`bun run mutation` runs `test/admin-fast.test.ts`, the direct unit tests (`test/data-links.test.ts`,
`test/diagrams.test.ts`, `test/display.test.ts`, `test/entities.test.ts`, `test/git.test.ts`,
`test/items.test.ts`, `test/item-validation.test.ts`, `test/item-source.test.ts`,
`test/markdown.test.ts`, `test/repo-config.test.ts`, `test/repo.test.ts`) and the property tests
against the modules listed in `stryker.config.mjs`. It runs outside the gate and writes
`.stryker-reports/mutation.json`.

`bun run check` runs the shared steps from `@hackersandwizards/scaffolding`, including
`colours` and `copies`. Then it runs `check:values` (no design value here),
`check:scan` (brand's expert-component scan), `check:fixture` (admin-check on the
fixture), `browser-test`, `elements`
(brand-elements over the built catalog, `dist` served so its pages answer at `/catalog/` as on the
hub) and `retired` (brand-retired over the built catalog). `check:markers` (brand-markers on
the built doc and decisions pages, served the same way) stays out of the gate: run it after a brand
raise and after a change to how lists are styled.
The pre-commit hook runs scaffolding's `check-staged`.

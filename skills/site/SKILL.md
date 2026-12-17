---
name: fhir-studio-site
description: "Prototype: a FHIR Studio project as a site of Markdown pages with YAML on top, following ART-DECOR's model (dataset of concepts, scenarios with M/R/C/NP rules). Import from ART-DECOR, read and check it as a website on the canvas, build FHIR Questionnaires (Library + Scenarios) and a static HTML site."
---

# Site projects (ART-DECOR model in Markdown) — prototype

A project's `site/` folder is the source. Pages are Markdown with YAML facts on top; the folder decides the page type.

```
<project dir>/site/
  index.md                     project: title, id, canonical (YAML) + home page text
  concepts/index.md            the dataset (ART-DECOR dataset)
  concepts/<group>/index.md    a group concept: title, order: [child slugs], text + list of children
  concepts/<group>/<item>.md   a data element: kind, units, examples, choices | value-set, status, decor: {id, effective}
  scenarios/index.md           list of scenarios
  scenarios/<slug>.md          a scenario (ART-DECOR transaction): items: { <concept key>: "M 1..1" | "R 0..*" | NP | calc | { C: "only if …", count: 0..1 } }
  dist/                        build output (static site + fhir/*.json), not a source
```

- `kind` in plain words: text, long-text, choice, identifier, date, date-time, time, amount, duration, count, number, yes-no, file, group.
- Body: the first paragraph is the description; `## Why` (rationale), `## Use` (operationalization), `## Notes` (comment), `## Source`.
- Rules read as words: M = must, R = if known (required when min ≥ 1), O = may, C = only if, NP = never, calc = calculated.
- Concept keys are folder paths under `concepts/` without `.md`, e.g. `vaccination/dose-quantity`.

```ts
await ctx.fns.fhirStudio.decorImport({ project: "decor-demo7", example: "demo7" });       // or server + dataset + datasetEffective + transactions
await ctx.fns.canvas.show({ args: { fn: "fhirStudio.siteView", params: { project: "decor-demo7" } } }); // Read · Rules · Check · Source · Form ↗
const { site } = await ctx.fns.fhirStudio.siteLoad({ project });                          // parsed pages, tree, usedIn, backlinks
ctx.fns.fhirStudio.siteCheck({ site });                                                   // plain-language findings
await ctx.fns.fhirStudio.siteBuild({ project });                                          // Library + Scenario Questionnaires as drafts + site/dist
```

Pure core (tested in `src/fhirStudio/site.test.ts` on the real demo7 export): `siteParse`, `siteRule`, `siteIndex`,
`siteCheck`, `decorToPages`, `siteToFhir`. Edit pages with the normal file tools; views refresh on the next open.

Not done yet: decorExport back to DECOR XML, enableWhen from `C` conditions (kept as a hint), choice-list pages,
decisions/reviews/sources page types, provenance, logical model and profile generation, search in the static site.

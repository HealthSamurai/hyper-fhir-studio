---
name: fhir-studio
description: "FHIR authoring studio — install IG packages per project (packages2.fhir.org or get-ig.org), load them into Postgres, browse and search profiles, terminology and other canonicals on the canvas, and query resources as JSON/YAML."
---
# FHIR Studio

Each project is a row in `fhir_studio.projects` and a working dir `~/.hyper/fhir-studio/<name>` where the canonical manager
installs npm-style FHIR packages (registry fs.get-ig.org, deps included) and keeps its JSON index.
Managers live in `ctx.state.fhirStudio.managers`.

```ts
await ctx.fns.fhirStudio.createProject({ name: "demo", packages: ["hl7.fhir.us.core@6.1.0"] }); // slow first time
await ctx.fns.fhirStudio.addPackages({ project: "demo", packages: ["hl7.fhir.uv.ips@2.0.0"] });
await ctx.fns.fhirStudio.packages({ project: "demo" });
await ctx.fns.fhirStudio.search({ project: "demo", q: "patient", resourceType: "StructureDefinition", limit: 20 });
await ctx.fns.fhirStudio.resolve({ project: "demo", url: "http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient" });
```

Registry search and install (Aidbox "Import package" style):
```ts
await ctx.fns.fhirStudio.registrySearch({ registry: "packages2", q: "ips", fhirVersion: "R4", limit: 20 }); // or registry: "get-ig"
await ctx.fns.fhirStudio.registryVersions({ name: "hl7.fhir.uv.ips" });          // versions from fs.get-ig.org, newest first
await ctx.fns.fhirStudio.install({ project: "demo", package: "hl7.fhir.uv.ipa@1.1.0" }); // background, via addPackages
ctx.fns.fhirStudio.installJobs({ project: "demo" });                              // installing | done | failed
```
- `fhirStudio.registryView({ project, registry?, q?, fhirVersion? })` — `@live fhirStudio`: registry switch (packages2.fhir.org /
  get-ig.org), search as you type, version picker (GET /fhirStudio/versions) + Install (POST /fhirStudio/install, CSRF).
  installedView is `@live fhirStudio` too; fhirStudio.install refreshes the topic on start and end.

Views (each a `@view` + pure `…Draw`; links move the canvas tab):
- `fhirStudio.installedView({ project })` — package cards → packageView.
- `fhirStudio.searchView({ project, q, resourceType, package })` — rows → resourceView / packageView.
- `fhirStudio.packageView({ project, package, tab?, q? })` — header, Info (general, deps, used by, counts), tabs profiles/extensions/valuesets/codesystems/searchparams/other.
- `fhirStudio.resourceView({ project, url, version?, package?, tab?, q? })` — StructureDefinition element tree (diff/snap/json),
  ValueSet compose/codes (local expansion: concepts, project code systems, imported value sets, stored expansions), CodeSystem concepts, JSON for others.

## Postgres copy — fast reads for the agent

`fhirStudio.load({ project })` copies every installed package into `fhir_studio.packages` / `fhir_studio.resources` (one jsonb row
per resource file, keyed by name@version, shared between projects) and links the project in `fhir_studio.project_packages`;
`addPackages` calls it. demo: 32k resources, ~20 s, 208 MB.

```ts
await ctx.fns.fhirStudio.find({ project: "demo", q: "patient", resourceType: "StructureDefinition", type: "Extension",
  where: { context: [{ expression: "Patient" }] }, limit: 20 });           // rows with ref "<pkg>@<ver>/<file>"
await ctx.fns.fhirStudio.get({ project: "demo", url: "http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient",
  path: "snapshot.element[id=Patient.gender].binding", format: "yaml" });  // part of a resource; [n] [*] [key=value]
await ctx.fns.fhirStudio.elements({ project: "demo", url, prefix: "Patient.identifier", mustSupport: true }); // one line per element
await ctx.fns.fhirStudio.query({ sql: "SELECT … FROM fhir_studio.resources r, jsonb_array_elements(r.resource->'snapshot'->'element') e …", params: [] });
```

## Examples — real instances from the packages

**When:** a person asks "show me how X is filled", "an example of a PAS Claim", "what goes into field Y", or you need a
real instance to copy, validate or explain. Prefer package examples over inventing data — they are written by the IG
authors and usually claim the profile.

**Data.** `fhirStudio.load` also fills `fhir_studio.examples` (via `fhirStudio.loadExamples`): one row per
`example/*.json` of each package (the folder canonical loading skips) — resource type, id, title, `profiles` (claimed
`meta.profile` of the resource and of every Bundle entry, without |version), `types` (resource types inside a Bundle),
`entries`, `path` (file on disk), `resource` (jsonb). Rows are per package name@version, shared by projects.
us-davinci: 520 examples in 29 packages (US Core 230, CDex 71, SDC 54, PAS 47, CARIN BB 32 …).

```ts
// find
await ctx.fns.fhirStudio.examples({ project: "us-davinci", profile: "http://hl7.org/fhir/us/davinci-pas/StructureDefinition/profile-claim" });
//   → { total: 12, rows: [{ package, file, path, resourceType, id, title, profiles, types, entries }] } — 8 Bundles + 4 Claims
await ctx.fns.fhirStudio.examples({ project: "us-davinci", type: "Claim", q: "surgical" }); // type also matches inside Bundles
await ctx.fns.fhirStudio.examples({ project: "us-davinci", package: "hl7.fhir.us.core" });  // all of one package
// read one (full resource)
await ctx.fns.fhirStudio.example({ package: "hl7.fhir.us.davinci-pas@2.2.1", file: "Claim-HomecareAuthorizationExample.json" });
// what a field means (same lookup the drawer uses)
await ctx.fns.fhirStudio.exampleElement({ project: "us-davinci", rt: "Claim", path: "Claim.item.servicedDate",
  profile: "http://hl7.org/fhir/us/davinci-pas/StructureDefinition/profile-claim" });
//   → { id: "Claim.item.serviced[x]", via: "profile", short, card, types, binding, definition, comment, requirements, mustSupport }
// readable rows for your own answer (path/rt/profile/ext per row)
ctx.fns.fhirStudio.exampleTree({ resource });
// SQL when filters are not enough
await ctx.fns.fhirStudio.query({ sql: "SELECT pkg_name, file FROM fhir_studio.examples WHERE resource @> ?::jsonb", params: ['{"status":"active"}'] });
// after (re)installing packages
await ctx.fns.fhirStudio.loadExamples({ project, force: true });
```

`exampleElement` lookup order: the claimed profile → the base resource definition → down into the datatype
(`Patient.name.given` → HumanName.given, `Claim.total.value` → Money.value); a choice key matches its `[x]` element
(`servicedDate` → `serviced[x]`); an extension field (`ext`: url) is described by its extension definition and
`value[x]` type. Path is without indexes: `Claim.item.productOrService`.

**Show on the canvas** (`canvas.show({ args: { fn, params } })`):
- `fhirStudio.examplesView({ project, package?, type?, profile?, q? })` — every example, grouped by type, with a filter;
  the **Examples** header link on every page.
- `fhirStudio.resourceView({ project, url, tab: "examples" })` — **Examples** tab of a profile: examples that claim it;
  for a base definition (derivation specialization) every example of that type.
- `fhirStudio.exampleView({ project, package, file, tab? })` — one example. Tabs:
  - **Tree** (default) — collapsible `<details>` per resource/group; field names bold grey left, values right, JSON
    colours (boolean red, number blue, date purple, uri green); Codings as `display (code) · system`, References link to
    the entry inside the same Bundle, extensions as `extension:<name>`; Bundles get a jump row of entries.
    **Click a field name** → drawer with its element definition (`exampleElementView`, htmx; ✕ closes).
  - **Narrative** (when text.div exists) — document card; **JSON**, **YAML** — pretty printed.
  - Header: profile chips (→ that profile's Examples tab), and for a Bundle **Graph & timeline ↗** (`bundleView` on `path`).

**Typical flows**
1. "Show an example of profile P": `examples({ project, profile: P })` → pick a plain resource over a Bundle when both
   exist → `canvas.show` exampleView; say how many there are and open the profile's Examples tab if they want the list.
2. "What does field F mean in this example": `exampleElement({ project, rt, path, profile })` → answer with short +
   card + binding; point to the drawer (click the field name).
3. "No examples": the IG ships none (`packages.examples = 0`) or the package was loaded before examples existed →
   `loadExamples({ project })`; profiles claimed only inside a Bundle are still found (Bundle row).

Functions: loadExamples, examples, example, exampleTree, exampleElement (data) · examplesView/examplesDraw,
examplesGroup/examplesListDraw, exampleView/exampleDraw, exampleElementView/exampleElementDraw (canvas).
Table: `fhir_studio.examples` (migrations `20291217120000`, `20291217130000`).

**Slices.** `exampleElement` also takes `instance` + `ip` (the tree row's instance path with indexes); then
`exampleSlice` walks the path through the profile snapshot and picks, on every sliced element, the slice whose
value/pattern discriminator (fixed/pattern at the discriminator path, `$this`, extension `url` from the slice's type
profile) matches the instance value. The drawer shows `slice :name`. type/profile discriminators are not evaluated.

**Value index** — `fhir_studio.example_values` (one row per value leaf: rt, profile, path without indexes, ext, value,
note, type). Fill: `indexExampleValues({ project, force? })` (us-davinci: 23.6k values in 0.5 s; packages already
indexed are skipped). Read:
- `exampleValues({ project, path?, profile?, ext?, q?, limit? })` — distinct values with counts and files; `path`
  ending with `*` is a prefix (`Claim.item.*`). Coded values sit on the element (`Coverage.class.type`), display as
  value, `code · system` in note — not on `.coding.code`.
- `exampleTopValues({ project, profile | rt, per? })` — per path, the top values; feeds the **In examples** section of
  the profile element drawer (resourceView; choice `[x]` collects every typed variant).
- `exampleCoverage({ project, profile })` — must-support elements no example fills (choice by prefix, composite values
  fill their children, extension slices by url).
- `exampleIssues({ project, package?, profile?, severity? })` — validation issues grouped by normalised message, with
  counts, files and paths: "what fails most".

**Own examples** — the project's pseudo-package `<project>.examples@local` (row in fhir_studio.packages, linked in
project_packages; `load` keeps the link), files in `<project dir>/examples/`.
- `exampleScaffold({ project, profile, mustSupport?, codes? })` → `{ resource, todo }`: required + must-support
  elements, fixed/pattern values, first code of required bindings (txExpand), extensions built from their own
  definitions (value[x] or sub-extensions). PAS Claim stub: 2 errors left (IG context conflict), 103 TODO fields.
- `exampleSave({ project, file, resource })` — writes the file, upserts the row, validates (issues on the row),
  re-indexes its values. `exampleImport({ project, path? })` — a file or folder (no path: re-read the examples folder).
- UI: the JSON tab of an own example is an editor; **Save and validate** posts to `POST /fhirStudio/exampleSave`
  (login + CSRF).

## Packages through FCM

These read the project's CanonicalManager (`fhirStudio.manager`, fcm), not Postgres:
- `packageList({ project })` — packages with FHIR versions, canonical counts and declared dependencies marked
  ok / mismatch (another version installed) / missing.
- `packageDeps({ project, package })` — dependency tree (seen = already shown higher).
- `packageStats({ project, package? })` — canonicals by type (StructureDefinition split by kind/extension) and package.
- `packageSearch({ project, q, resourceType?, type?, kind?, package? })` — FCM smartSearch (prefix over url/name parts).
- `profileFamily({ project, url })` (Postgres) — base chain up to the core type and derived profiles with what each
  changes (cardinality, removed, must-support, fixed values, slices).

Flow "understand a profile family": packageSearch (find) → profileFamily (structure) → examples / exampleCoverage /
exampleIssues (how it is used and what the examples miss) → exampleValues (real values per path).

## FHIRSchema validator (git submodule, branch v2)

`vendor/fhirschema` is the git submodule github.com/atomic-ehr/fhirschema on branch **v2** (not on npm yet), loaded from
its TypeScript source. Update to the newest v2: `git submodule update --remote vendor/fhirschema && (cd vendor/fhirschema && bun install --production)`,
then `procs.repl.load({ name: "fhirStudio" })` and `fhirStudio.schemas({ project, rebuild: true })` — no Hyper restart.
After a fresh clone: `git submodule update --init`.

- `fhirStudio.schemas({ project })` → `{ context, lib }`: `lib.createContext({ fcm, cache, terminology })`, where fcm is an
  adapter over Postgres (`resolveEntry` / `resolve`, the asking package first, then any package of the project's FHIR
  release; a miss throws `code: "NOT_FOUND"`). Translations on demand, cached in `<project>/.fhirschema/v<CONVERTER_VERSION>/`.
- `fhirStudio.validate({ project, resource, profile?, terminology? })` → `valid, errors, warnings, issues, unchecked,
  notChecked[{ rule, key, schema, path, reason, count }]` — show notChecked, do not drop it.
- `fs701 profile not found … expected X|7.0.0, got X|9.0.0` is by design: a pinned version means that version, no
  fallback (Java validator does the same). Fix the package set: PAS 2.2.1 needs US Core 7.0.0.
- Use only createContext / validate / resolveDeferred (createRegistry / fromSchemas leave the public API). validate
  options are only `{ profiles, strict, now }`; settings lists replace defaults — spread `DEFAULT_CONFIG.*` when adding.

## Terminology server (Termbox)

Setting `fhirStudio.txServer` (env `FHIR_STUDIO_TX_SERVER`, default `https://tx.health-samurai.io/fhir`; local dev `http://localhost:3000/fhir`).
```ts
await ctx.fns.fhirStudio.txExpand({ project: "demo", url: "http://hl7.org/fhir/us/core/ValueSet/us-core-condition-code", filter: "asthma", count: 50, offset: 0 }); // project copy POSTed inline
await ctx.fns.fhirStudio.txExpand({ system: "http://loinc.org", filter: "hba1c" });   // whole code system
await ctx.fns.fhirStudio.txLookup({ system: "http://snomed.info/sct", code: "73211009" });
await ctx.fns.fhirStudio.txValidate({ system, code, url, project });                 // against a value set, or the system alone
await ctx.fns.fhirStudio.txSubsumes({ system, codeA, codeB });
```
Views: resourceView tab `server` (ValueSet/CodeSystem expanded on the server, search + paging), `fhirStudio.txSearchView({ project?, system?, q? })`
(search any code system), `fhirStudio.txCodeView({ system, code, project?, valueSet? })` ($lookup card, $validate-code verdict, coded properties link on).

## Questionnaire-first modeling

Library → Module → Scenario → Form, reuse via item.definition, role-aware views: see `skills/questionnaires/SKILL.md`.

Prototype — a project as a site of Markdown pages in ART-DECOR's model (import from ART-DECOR, site view, check,
build to Questionnaires and a static site): see `skills/site/SKILL.md`.
Entry: `fhirStudio.qCatalogView({ project })`.

## Bundle viewer

`fhirStudio.bundleView({ path, tab?, focus? })` — any FHIR Bundle JSON file on the canvas, zero client deps (server SVG +
links): patient header, Summary (clinical cards, trend sparklines, compact timeline), Graph (columns by kind, references as
curves; click a resource → its links light up, side panel with in/out references and JSON), Timeline (swim lanes,
same-day events grouped), Resources, JSON. Example: `examples/bundles/maria-santos.json` (diabetes + depression, 35 resources).
`fhirStudio.bundleModel({ path | bundle })` returns the computed model (edges, events, trends, sections).

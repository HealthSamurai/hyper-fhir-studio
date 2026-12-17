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

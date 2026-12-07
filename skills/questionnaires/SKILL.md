---
name: fhir-studio-questionnaires
description: "Questionnaire-first clinical modeling in FHIR Studio: a Questionnaire Library as the catalogue of clinical definitions, Modules and Scenarios that reuse its items via item.definition, role-aware canvas views, reuse checks and a read-only form preview with Termbox value sets."
---
# Questionnaire-first modeling

Ported from fhir4clinician (approach discussed with Kai Heitmann, 2026-09-10; sources: `~/fhir4clinician/docs/questionnaire-roles.md`,
`docs/sdc-clinical-modeling-proposal-for-kai.ru.md`, `examples/vaccination/`).

## The idea
- Clinicians start from clinical concepts, not FHIR types. The **Library** is the catalogue: meaning, type, choices / value set,
  source (ART-DECOR) — **no use-case requirements** (required/repeats absent → shown "Not specified").
- A **Scenario** (use case) picks library concepts and sets requirements (required, repeats, structure). A **Module** is an optional
  reusable block. A **Form** is any other Questionnaire, often just the preview of a scenario. Not a mandatory chain.
- Reuse: `item.definition = <library url>[|version]#<source linkId>`. Items are **copied**, not inherited — library edits do not
  flow into scenarios. linkId is local to each Questionnaire. Check Used by before renaming or retyping a library item.
- Roles (one decision, `fhirStudio.qRole`): Library = SDC modular-library profile or useContext workflow=question-library;
  Module = sdc-questionnaire-assemble-expectation=assemble-child; Scenario = local extension
  `https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario`=scenario (a convention, not a standard); else Form.
- ART-DECOR provenance is the item extension `ArtDecorDefinitionSource` (valueUrl) — separate from `item.definition` reuse.

## Functions
```ts
await ctx.fns.fhirStudio.qExample({ project });                 // copy the vaccination example (Library, Module, 2 Scenarios) into drafts
await ctx.fns.fhirStudio.qDrafts({ project });                  // project drafts: <project dir>/questionnaires/<id>.json, role, sha256 hash
await ctx.fns.fhirStudio.qGet({ project, url });                // drafts first, then installed packages
await ctx.fns.fhirStudio.qSave({ project, questionnaire, expectedHash }); // atomic write; stale hash throws; unknown fields kept
await ctx.fns.fhirStudio.qUsage({ project, url? });             // reuse edges + issues (missing target/item, type change, version, library sets required)
ctx.fns.fhirStudio.qRole({ questionnaire });
```
Installed IG packages are never written — drafts live only in the project's `questionnaires/` folder.

## Canvas
- `fhirStudio.qCatalogView({ project })` — Libraries → Modules → Scenarios → Forms, reuse counts, "Load vaccination example".
- `fhirStudio.qView({ project, url, tab? })` — Library: Definitions grid + Used by; Module: + Preview; Scenario: Requirements
  (with ↳ links to the library item) + Form; JSON everywhere. Form preview expands answerValueSet on Termbox (first 25).

## Not done (say so, do not claim)
No SDC assembly or live inheritance, no formal narrowing check, no enableWhen/expressions, no QuestionnaireResponse, no visual item
editor (edit = whole JSON via qSave), no validation against SDC/ART-DECOR IGs.

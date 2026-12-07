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
await ctx.fns.fhirStudio.qCreate({ project, role: "Library", id, title });   // empty draft with the role's markers
await ctx.fns.fhirStudio.qDerive({ project, from: libraryUrl, id, title, items: [{ linkId, required, repeats }] }); // or into: existingUrl
ctx.fns.fhirStudio.qItemOps({ questionnaire, op: "add"|"update"|"remove"|"up"|"down", linkId, parent?, fields? }); // pure, then qSave
ctx.fns.fhirStudio.qNarrow({ source, copy, sourceRole });          // narrowing hints, used by qUsage
ctx.fns.fhirStudio.qEnable({ questionnaire, answers });           // disabled linkIds by enableWhen
ctx.fns.fhirStudio.qResponse({ questionnaire, values, counts, disabled }); // QuestionnaireResponse from form values
await ctx.fns.fhirStudio.qSaveResponse({ project, response });    // test data → <project dir>/responses/
```
Installed IG packages are never written — drafts live only in the project's `questionnaires/` folder.

## Canvas
- `fhirStudio.qCatalogView({ project })` — Libraries → Modules → Scenarios → Forms, reuse counts, "Load vaccination example".
- `fhirStudio.qView({ project, url, tab? })` — Library: Definitions tree + New scenario (pick items, set required/repeats) +
  Used by; Scenario: Requirements tree (↳ to the library item) + live Form; drafts get Edit (add/update/remove/reorder items);
  JSON everywhere. All actions post to `/fhirStudio/qAction` (CSRF). The catalogue has a "New" form for any role.
- Live form (layout ported from health-workspaces libs/questionnaire): a run of questions with the same answers is a
  matrix (PHQ-9, GAD-7), short fields share a row, ≤ 4 short answers a segmented switch, SDC itemControl wins
  (drop-down, check-box, radio-button, slider); live score from ordinalValue / position (`qScore`, only for scales);
  Check / Save validate required, maxLength, regex, min/max (`qValidate`); enableWhen on every change, repeating groups
  "+ Add", answerValueSet expanded on Termbox; QuestionnaireResponse shown and saved as test data.
  Example: `examples/phq-9.questionnaire.json` (LOINC 44249-1, ordinals 0–3, conditional difficulty question).

## Not done (say so, do not claim)
No SDC assembly or live inheritance; narrowing is review hints, not validation; no FHIRPath expressions
(calculatedExpression, enableWhenExpression), no extraction; no validation against SDC/ART-DECOR IGs.
Edit tab: answers as text `system#code=Display; code=Display; plain` (qOptionsParse/qOptionsText) and conditions as
`linkId op value; …` with match all/any (qRulesParse/qRulesText, typed by the question item).

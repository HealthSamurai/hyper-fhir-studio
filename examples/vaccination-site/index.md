---
title: Vaccination record
id: vaccination
canonical: https://example.org/fhir/vaccination
version: 0.1.0
status: draft
source: "Modelled after the ART-DECOR demo7 vaccination dataset (Kai Heitmann) and the paper vaccination booklet"
---
# Vaccination record

A clinical model for recording vaccinations: who was vaccinated, with what, when, by whom, and what happened.
It is written for clinicians first. Every data element has a plain description, examples, and notes on how to use
it. The FHIR resources are generated from these pages.

## The model
- [Dataset](concepts/index.md) — everything that *can* be recorded about a vaccination, in three groups:
  [the person](concepts/person/index.md), [the vaccination](concepts/vaccination/index.md) and
  [a reaction afterwards](concepts/reaction/index.md).
- [Scenarios](scenarios/index.md) — what each use case *needs*:
  [Record a vaccination given today](scenarios/record-administration.md) ·
  [Vaccination certificate](scenarios/vaccination-certificate.md) ·
  [Vaccination history reported by the patient](scenarios/reported-history.md)

## Decisions
- [Date given is not the date recorded](decisions/date-given.md)
- [Vaccine product vs disease protected against](decisions/product-vs-disease.md)
- [Record where the information came from](decisions/source-of-information.md)

## How to read this site
Folders under *concepts* are groups; files are data elements. A scenario says, for each element, how strict it is:
**must** (always filled), **if known** (fill when available), **only if** (depends on another answer) or
**never** (not part of this use case). See [About this model](pages/about.md) for sources and scope.

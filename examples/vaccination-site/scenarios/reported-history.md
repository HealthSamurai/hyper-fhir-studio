---
title: Vaccination history reported by the patient
status: draft
actors: { nurse: author, person: informant }
items:
  person: M 1..1
  person/name: M 1..1
  person/name/family-name: M 1..1
  person/name/given-name: M 1..1
  person/date-of-birth: M 1..1
  vaccination: R 0..*
  vaccination/date-given: R 0..1
  vaccination/vaccine: M 1..1
  vaccination/vaccine/product: R 0..1
  vaccination/vaccine/disease: M 1..*
  vaccination/dose-number: R 0..1
  vaccination/source-of-information: M 1..1
  vaccination/note: O 0..1
---
A new patient, a refugee or a traveller tells which vaccinations they had, sometimes with an old booklet, sometimes
from memory. The nurse records every dose and where the information comes from, so a catch-up plan can tell
certain doses from uncertain ones.

The date is *if known* — people often remember only the year. The disease protected against is a must, because
the product is often unknown.

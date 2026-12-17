---
title: Record a vaccination given today
status: draft
actors: { nurse: author, practice-system: receiver }
items:
  person: M 1..1
  person/name: M 1..1
  person/name/family-name: M 1..1
  person/name/given-name: M 1..1
  person/date-of-birth: M 1..1
  person/sex: R 0..1
  person/identifier: R 0..1
  vaccination: M 1..1
  vaccination/given: M 1..1
  vaccination/date-given: M 1..1
  vaccination/reason-not-given: { C: "only if the vaccine was not given", when: "vaccination/given = no", count: "1..1" }
  vaccination/vaccine: M 1..1
  vaccination/vaccine/product: { C: "only if the vaccine was given", when: "vaccination/given = yes", count: "1..1" }
  vaccination/vaccine/disease: M 1..*
  vaccination/vaccine/lot-number: { C: "only if the vaccine was given", when: "vaccination/given = yes", count: "1..1" }
  vaccination/vaccine/expiry-date: R 0..1
  vaccination/dose-number: R 0..1
  vaccination/dose-quantity: R 0..1
  vaccination/route: { C: "only if the vaccine was given", when: "vaccination/given = yes", count: "0..1" }
  vaccination/site: { C: "only if the vaccine was given", when: "vaccination/given = yes", count: "0..1" }
  vaccination/performer: M 1..1
  vaccination/performer/name: M 1..1
  vaccination/performer/organization: M 1..1
  vaccination/source-of-information: NP
  vaccination/note: O 0..1
  reaction: O 0..1
  reaction/observed: R 0..1
  reaction/description: { C: "only if a reaction was observed", when: "reaction/observed = yes", count: "1..1" }
  reaction/onset-date: { C: "only if a reaction was observed", when: "reaction/observed = yes", count: "0..1" }
  reaction/seriousness: { C: "only if a reaction was observed", when: "reaction/observed = yes", count: "1..1" }
---
The nurse or doctor records one dose right after giving it — or records that a planned dose was not given and why.

The source of information is always “given here”, so it is not asked. Product and lot number are needed for every
dose that was given; the reason only for a dose that was not given. A reaction observed during the waiting time
after the injection is recorded at once.

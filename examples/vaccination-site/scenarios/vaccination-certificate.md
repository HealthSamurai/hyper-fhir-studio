---
title: Vaccination certificate
status: draft
actors: { practice: author, person: receiver, border-or-school: reader }
items:
  person: M 1..1
  person/name: M 1..1
  person/name/family-name: M 1..1
  person/name/given-name: M 1..1
  person/date-of-birth: M 1..1
  person/identifier: R 0..1
  vaccination: M 1..*
  vaccination/date-given: M 1..1
  vaccination/vaccine: M 1..1
  vaccination/vaccine/product: R 1..1
  vaccination/vaccine/disease: M 1..*
  vaccination/vaccine/lot-number: R 0..1
  vaccination/dose-number: R 0..1
  vaccination/performer: M 1..1
  vaccination/performer/name: R 0..1
  vaccination/performer/organization: M 1..1
  vaccination/given: NP
  vaccination/reason-not-given: NP
  reaction: NP
---
Proof of vaccination for travel, school or work, like the yellow WHO booklet. It lists every dose that was given;
doses not given and reactions do not belong on a certificate.

The organization that gave each dose is a must — it is what an official checks. The identifier is needed when the
certificate is used for travel.

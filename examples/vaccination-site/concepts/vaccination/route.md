---
title: Route
kind: choice
status: draft
choices:
  - { code: im, label: Into the muscle (intramuscular) }
  - { code: sc, label: Under the skin (subcutaneous) }
  - { code: id, label: Into the skin (intradermal) }
  - { code: oral, label: By mouth (oral) }
  - { code: nasal, label: Into the nose (intranasal) }
value-set: http://hl7.org/fhir/ValueSet/immunization-route
---
How the vaccine entered the body.

## Use
Choose the route actually used. It is usually the one in the product information.

---
title: Site
kind: choice
status: draft
choices:
  - { code: left-arm, label: Left upper arm }
  - { code: right-arm, label: Right upper arm }
  - { code: left-thigh, label: Left thigh }
  - { code: right-thigh, label: Right thigh }
  - { code: mouth, label: Mouth }
  - { code: nose, label: Nose }
value-set: http://hl7.org/fhir/ValueSet/immunization-site
---
Where on the body the vaccine was given.

## Why
A reaction at the injection site can only be linked to the right vaccine when the site is known, especially when
two vaccines are given on the same day.

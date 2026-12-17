---
title: Reason not given
kind: choice
status: draft
choices:
  - { code: immunity, label: Already immune }
  - { code: medical, label: Medical reason (contraindication) }
  - { code: refused, label: Refused by the person or parent }
  - { code: out-of-stock, label: Vaccine not available }
  - { code: postponed, label: Postponed (for example acute illness) }
value-set: http://hl7.org/fhir/ValueSet/immunization-status-reason
---
Why a planned dose was not given.

## Why
Public health needs to know whether people are unprotected because of refusal, contraindications or supply
problems. A medical reason also protects the person from being offered the vaccine again.

## Use
Only for a dose that was not given (answer *no* to [Vaccine given?](given.md)).

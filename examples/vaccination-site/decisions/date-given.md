---
title: Date given is not the date recorded
status: accepted
---
# Date given is not the date recorded

**Decision.** The dataset has one date: the day the vaccine was [given](../concepts/vaccination/date-given.md).
The day someone entered it into a system is technical metadata and is kept by the system, not asked in the form.

**Why.** Schedules, certificates and catch-up plans all depend on when the dose was given. Two dates on one form
were often mixed up, especially when old doses were entered later (FHIR discussions on `Immunization.recorded`
point to the same problem).

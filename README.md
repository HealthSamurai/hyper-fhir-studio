# hyper-fhir-studio

FHIR authoring studio for [Hyper](https://github.com/hyper-code-harness): install FHIR IG packages into projects
(from packages2.fhir.org or get-ig.org), load them into Postgres, browse and search profiles, extensions,
value sets and code systems on the canvas, and query resources as JSON/YAML.

Install in Hyper: `ctx.fns.plugins.install({ name: "fhir-studio" })` with the HealthSamurai listing
(`github:HealthSamurai/hyper-plugins`) configured, or clone this repository into `USER_PLUGINS`.

See [SKILL.md](SKILL.md) for the functions and workflow.

License: MIT

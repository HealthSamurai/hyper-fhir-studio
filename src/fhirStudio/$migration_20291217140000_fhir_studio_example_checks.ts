// Validation result per example (fhirStudio.checkExamples) and a path → value index over every example
// (fhirStudio.indexExampleValues), so a profile element can show the values its examples use. Additive only.
const sql = `
ALTER TABLE fhir_studio.examples ADD COLUMN IF NOT EXISTS errors int;
ALTER TABLE fhir_studio.examples ADD COLUMN IF NOT EXISTS warnings int;
ALTER TABLE fhir_studio.examples ADD COLUMN IF NOT EXISTS issues jsonb;
ALTER TABLE fhir_studio.examples ADD COLUMN IF NOT EXISTS checked_at timestamptz;
CREATE TABLE IF NOT EXISTS fhir_studio.example_values(
  pkg_name text NOT NULL,
  pkg_version text NOT NULL,
  file text NOT NULL,
  rt text NOT NULL,
  profile text,
  path text NOT NULL,
  ext text,
  value text NOT NULL,
  note text NOT NULL DEFAULT '',
  type text,
  FOREIGN KEY (pkg_name, pkg_version, file) REFERENCES fhir_studio.examples(pkg_name, pkg_version, file) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS fhir_studio_example_values_path ON fhir_studio.example_values(path);
CREATE INDEX IF NOT EXISTS fhir_studio_example_values_profile ON fhir_studio.example_values(profile, path);
CREATE INDEX IF NOT EXISTS fhir_studio_example_values_ext ON fhir_studio.example_values(ext) WHERE ext IS NOT NULL;
CREATE INDEX IF NOT EXISTS fhir_studio_example_values_file ON fhir_studio.example_values(pkg_name, pkg_version, file);
`;
export default {
    up: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql }); },
    down: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql: "DROP TABLE IF EXISTS fhir_studio.example_values; ALTER TABLE fhir_studio.examples DROP COLUMN IF EXISTS errors, DROP COLUMN IF EXISTS warnings, DROP COLUMN IF EXISTS issues, DROP COLUMN IF EXISTS checked_at;" }); },
};

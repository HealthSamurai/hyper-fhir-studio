// Example instances shipped in a package's example/ folder: one row per file. A Bundle's entries are summarised in
// `types` and `profiles` (its own and every entry's), so a profile finds the examples that use it anywhere inside.
const sql = `
CREATE TABLE IF NOT EXISTS fhir_studio.examples(
  pkg_name text NOT NULL,
  pkg_version text NOT NULL,
  file text NOT NULL,
  resource_type text NOT NULL,
  id text,
  title text,
  profiles text[] NOT NULL DEFAULT '{}',
  types text[] NOT NULL DEFAULT '{}',
  entries int NOT NULL DEFAULT 0,
  resource jsonb NOT NULL,
  PRIMARY KEY (pkg_name, pkg_version, file),
  FOREIGN KEY (pkg_name, pkg_version) REFERENCES fhir_studio.packages(name, version) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS fhir_studio_examples_profiles ON fhir_studio.examples USING gin(profiles);
CREATE INDEX IF NOT EXISTS fhir_studio_examples_types ON fhir_studio.examples USING gin(types);
CREATE INDEX IF NOT EXISTS fhir_studio_examples_rt ON fhir_studio.examples(resource_type);
ALTER TABLE fhir_studio.packages ADD COLUMN IF NOT EXISTS examples int;
`;
export default {
    up: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql }); },
    down: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql: "DROP TABLE IF EXISTS fhir_studio.examples; ALTER TABLE fhir_studio.packages DROP COLUMN IF EXISTS examples;" }); },
};

const sql = `
CREATE TABLE IF NOT EXISTS fhir_studio.refs(
  pkg_name text NOT NULL,
  pkg_version text NOT NULL,
  src_type text NOT NULL,
  src_kind text NOT NULL,
  src_url text,
  src_name text,
  src_title text,
  target text NOT NULL,
  how text NOT NULL,
  path text NOT NULL DEFAULT '',
  FOREIGN KEY (pkg_name, pkg_version) REFERENCES fhir_studio.packages(name, version) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS fhir_studio_refs_target ON fhir_studio.refs(target, src_kind, src_name);
CREATE INDEX IF NOT EXISTS fhir_studio_refs_pkg ON fhir_studio.refs(pkg_name, pkg_version);
ALTER TABLE fhir_studio.packages ADD COLUMN IF NOT EXISTS refs_indexed_at timestamptz;
`;
export default {
    up: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql }); },
    down: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql: "DROP TABLE IF EXISTS fhir_studio.refs; ALTER TABLE fhir_studio.packages DROP COLUMN IF EXISTS refs_indexed_at;" }); },
};

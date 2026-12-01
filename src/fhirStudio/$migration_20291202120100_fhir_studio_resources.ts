const sql = `
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE TABLE IF NOT EXISTS fhir_studio.packages(
  name text NOT NULL,
  version text NOT NULL,
  fhir_versions jsonb NOT NULL DEFAULT '[]'::jsonb,
  canonical text,
  title text,
  description text,
  manifest jsonb NOT NULL,
  files integer NOT NULL DEFAULT 0,
  loaded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (name, version)
);
CREATE TABLE IF NOT EXISTS fhir_studio.project_packages(
  project text NOT NULL,
  name text NOT NULL,
  version text NOT NULL,
  PRIMARY KEY (project, name, version)
);
CREATE TABLE IF NOT EXISTS fhir_studio.resources(
  pkg_name text NOT NULL,
  pkg_version text NOT NULL,
  file text NOT NULL,
  resource_type text NOT NULL,
  id text,
  url text,
  version text,
  name text,
  title text,
  status text,
  kind text,
  type text,
  base text,
  derivation text,
  resource jsonb NOT NULL,
  PRIMARY KEY (pkg_name, pkg_version, file),
  FOREIGN KEY (pkg_name, pkg_version) REFERENCES fhir_studio.packages(name, version) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS fhir_studio_resources_url ON fhir_studio.resources(url);
CREATE INDEX IF NOT EXISTS fhir_studio_resources_type_id ON fhir_studio.resources(resource_type, id);
CREATE INDEX IF NOT EXISTS fhir_studio_resources_type_kind ON fhir_studio.resources(resource_type, type, kind);
CREATE INDEX IF NOT EXISTS fhir_studio_resources_base ON fhir_studio.resources(base);
CREATE INDEX IF NOT EXISTS fhir_studio_resources_text ON fhir_studio.resources
  USING gin ((lower(coalesce(url,'') || ' ' || coalesce(name,'') || ' ' || coalesce(title,'') || ' ' || coalesce(id,''))) gin_trgm_ops);
`;
export default {
    up: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql }); },
    down: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql: "DROP TABLE IF EXISTS fhir_studio.resources; DROP TABLE IF EXISTS fhir_studio.project_packages; DROP TABLE IF EXISTS fhir_studio.packages;" }); },
};

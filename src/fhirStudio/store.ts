/**
 * Returns a Postgres-backed reader over a project's loaded FHIR packages
 *
 * The object mirrors the CanonicalManager methods the views use — packages(), packageJson(name), searchEntries(filter),
 * resolveEntry(url, opts), resolve(url, opts), urls() — entries also carry file; searchEntries takes files and
 * withResource — but reads fhir_studio.packages / fhir_studio.resources scoped to
 * fhir_studio.project_packages (fill them with fhirStudio.load). Resolution prefers the given package and version, then the
 * newest version and the first package by name. urls() is cached in ctx.state.fhirStudio.urls and dropped by load.
 * @param opts.project Project name
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<any> {
    const project = opts.project;
    const db = ctx.fns.procs.db;
    const scope = "(r.pkg_name, r.pkg_version) IN (SELECT name, version FROM fhir_studio.project_packages WHERE project = ?)";
    const entry = (x: any) => ({
        id: x.id ?? x.file, file: x.file, resourceType: x.resource_type, url: x.url ?? undefined, version: x.version ?? undefined,
        kind: x.kind ?? undefined, type: x.type ?? undefined, package: { name: x.pkg_name, version: x.pkg_version },
        ...(x.resource ? { resource: typeof x.resource === "string" ? JSON.parse(x.resource) : x.resource } : {}),
    });
    const pick = async (url: string, o: { version?: string; package?: string } = {}, withResource = false) => {
        const w = [scope, "r.url = ?"], p: any[] = [project, url];
        if (o.version) { w.push("r.version = ?"); p.push(o.version); }
        if (o.package) { const [n, v] = o.package.split("@"); w.push("r.pkg_name = ?"); p.push(n); if (v) { w.push("r.pkg_version = ?"); p.push(v); } }
        const rows = await db.select({
            sql: `SELECT r.pkg_name, r.pkg_version, r.file, r.resource_type, r.id, r.url, r.version, r.kind, r.type${withResource ? ", r.resource" : ""}
                  FROM fhir_studio.resources r WHERE ${w.join(" AND ")} ORDER BY r.pkg_name, r.pkg_version DESC LIMIT 1`, params: p,
        });
        if (!rows.length) throw new Error(`fhir-studio: ${url}${o.version ? "|" + o.version : ""} not found in project ${project}`);
        return entry(rows[0]);
    };
    return {
        async packages() {
            return (await db.select({ sql: "SELECT name, version FROM fhir_studio.project_packages WHERE project = ? ORDER BY name", params: [project] })) as Array<{ name: string; version: string }>;
        },
        async packageJson(name: string) {
            const rows = await db.select({ sql: "SELECT p.manifest FROM fhir_studio.packages p JOIN fhir_studio.project_packages pp ON pp.name = p.name AND pp.version = p.version WHERE pp.project = ? AND p.name = ? LIMIT 1", params: [project, name] });
            if (!rows.length) throw new Error(`fhir-studio: package ${name} is not loaded`);
            const m = (rows[0] as any).manifest; return typeof m === "string" ? JSON.parse(m) : m;
        },
        async searchEntries(f: { package?: { name: string; version?: string }; resourceType?: string; kind?: string; withResource?: boolean; files?: string[] } = {}) {
            const w = [scope], p: any[] = [project];
            if (f.package) { w.push("r.pkg_name = ?"); p.push(f.package.name); if (f.package.version) { w.push("r.pkg_version = ?"); p.push(f.package.version); } }
            if (f.resourceType) { w.push("r.resource_type = ?"); p.push(f.resourceType); }
            if (f.kind) { w.push("r.kind = ?"); p.push(f.kind); }
            if (f.files) { w.push("r.file IN (SELECT jsonb_array_elements_text(?::jsonb))"); p.push(JSON.stringify(f.files)); }
            const rows = await db.select({ sql: `SELECT r.pkg_name, r.pkg_version, r.file, r.resource_type, r.id, r.url, r.version, r.kind, r.type${f.withResource ? ", r.resource" : ""} FROM fhir_studio.resources r WHERE ${w.join(" AND ")}`, params: p });
            return rows.map(entry);
        },
        resolveEntry: (url: string, o?: { version?: string; package?: string }) => pick(url, o),
        async resolve(url: string, o?: { version?: string; package?: string }) { return (await pick(url, o, true)).resource; },
        async urls() {
            const st = ((ctx.state as any).fhirStudio ??= {}) as any; st.urls ??= {};
            if (!st.urls[project]) {
                const rows = await db.select({ sql: `SELECT DISTINCT r.url FROM fhir_studio.resources r WHERE ${scope} AND r.url IS NOT NULL`, params: [project] });
                st.urls[project] = new Set(rows.map((x: any) => x.url));
            }
            return st.urls[project] as Set<string>;
        },
    };
}

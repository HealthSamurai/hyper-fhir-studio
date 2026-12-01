/**
 * Finds FHIR resources loaded into Postgres by filters
 *
 * Queries fhir_studio.resources (fill it with fhirStudio.load). Scoped to the project's packages when project is given.
 * Filters: q — substring over url, name, title and id (trigram index); resourceType; type and kind (StructureDefinition);
 * base — baseDefinition url or its tail (e.g. "Patient"); package — name or name@version; where — jsonb containment
 * object matched with @> (e.g. { status: "active" } or { context: [{ expression: "Patient" }] }). Returns compact rows,
 * each with ref "<pkg>@<ver>/<file>" usable in fhirStudio.get.
 * @param opts.project Project name (omit to search every loaded package)
 * @param opts.q Substring of url, name, title or id
 * @param opts.resourceType e.g. StructureDefinition, ValueSet, SearchParameter
 * @param opts.type StructureDefinition.type, e.g. Patient, Extension
 * @param opts.kind StructureDefinition.kind, e.g. resource, complex-type
 * @param opts.base baseDefinition url, or its last segment
 * @param opts.package Package name or name@version
 * @param opts.where jsonb containment filter on the resource
 * @param opts.limit Max rows (default 50)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; q?: string; resourceType?: string; type?: string; kind?: string; base?: string; package?: string; where?: Record<string, any>; limit?: number }): Promise<{ total: number; rows: Array<{ ref: string; resourceType: string; id?: string; url?: string; version?: string; name?: string; title?: string; type?: string; kind?: string; base?: string; package: string }> }> {
    const w: string[] = [], p: any[] = [];
    if (opts.project) { w.push("(r.pkg_name, r.pkg_version) IN (SELECT name, version FROM fhir_studio.project_packages WHERE project = ?)"); p.push(opts.project); }
    if (opts.q) {
        w.push("lower(coalesce(r.url,'') || ' ' || coalesce(r.name,'') || ' ' || coalesce(r.title,'') || ' ' || coalesce(r.id,'')) LIKE ?");
        p.push(`%${opts.q.toLowerCase().replace(/[%_\\]/g, m => "\\" + m)}%`);
    }
    if (opts.resourceType) { w.push("r.resource_type = ?"); p.push(opts.resourceType); }
    if (opts.type) { w.push("r.type = ?"); p.push(opts.type); }
    if (opts.kind) { w.push("r.kind = ?"); p.push(opts.kind); }
    if (opts.base) {
        if (opts.base.includes("/")) { w.push("r.base = ?"); p.push(opts.base); }
        else { w.push("r.base LIKE ?"); p.push(`%/${opts.base}`); }
    }
    if (opts.package) {
        const [n, v] = opts.package.split("@");
        w.push("r.pkg_name = ?"); p.push(n);
        if (v) { w.push("r.pkg_version = ?"); p.push(v); }
    }
    if (opts.where) { w.push("r.resource @> ?::jsonb"); p.push(JSON.stringify(opts.where)); }
    const where = w.length ? "WHERE " + w.join(" AND ") : "";
    const limit = Math.max(1, Math.min(opts.limit ?? 50, 1000));
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT r.pkg_name || '@' || r.pkg_version || '/' || r.file AS ref, r.resource_type AS "resourceType", r.id, r.url, r.version, r.name, r.title,
                     r.type, r.kind, r.base, r.pkg_name || '@' || r.pkg_version AS package, count(*) OVER () AS total
              FROM fhir_studio.resources r ${where}
              ORDER BY r.resource_type, r.url NULLS LAST, r.pkg_name LIMIT ${limit}`,
        params: p,
    });
    const total = rows.length ? Number(rows[0].total) : 0;
    return {
        total,
        rows: rows.map(({ total: _t, ...r }) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)) as any),
    };
}

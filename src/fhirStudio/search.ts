/**
 * Searches canonical resources of a project
 *
 * Reads Postgres (fhir_studio.resources scoped to the project). Every space-separated term must occur in url, name, title
 * or id (case-insensitive, trigram index); filters by resourceType, kind and package (name or name@version). Exact
 * url/id/name hits first, then shorter urls. Returns at most limit entries plus the total match count.
 * @param opts.project Project name
 * @param opts.q Search terms separated by spaces
 * @param opts.resourceType e.g. StructureDefinition, ValueSet
 * @param opts.kind StructureDefinition kind, e.g. resource, complex-type
 * @param opts.package Package name or name@version
 * @param opts.limit Max entries returned (default 50)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; resourceType?: string; kind?: string; package?: string; limit?: number }): Promise<{ total: number; entries: Array<{ url?: string; resourceType: string; id: string; version?: string; kind?: string; type?: string; package?: string }> }> {
    const hay = "lower(coalesce(r.url,'') || ' ' || coalesce(r.name,'') || ' ' || coalesce(r.title,'') || ' ' || coalesce(r.id,''))";
    const w = ["(r.pkg_name, r.pkg_version) IN (SELECT name, version FROM fhir_studio.project_packages WHERE project = ?)", "r.url IS NOT NULL"];
    const p: any[] = [opts.project];
    const terms = (opts.q ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const t of terms) { w.push(`${hay} LIKE ?`); p.push(`%${t.replace(/[%_\\]/g, m => "\\" + m)}%`); }
    if (opts.resourceType) { w.push("r.resource_type = ?"); p.push(opts.resourceType); }
    if (opts.kind) { w.push("r.kind = ?"); p.push(opts.kind); }
    if (opts.package) { const [n, v] = opts.package.split("@"); w.push("r.pkg_name = ?"); p.push(n); if (v) { w.push("r.pkg_version = ?"); p.push(v); } }
    const first = terms[0] ?? "";
    const limit = Math.max(1, Math.min(opts.limit ?? 50, 1000));
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT r.url, r.resource_type, r.id, r.version, r.kind, r.type, r.pkg_name || '@' || r.pkg_version AS package, count(*) OVER () AS total
              FROM fhir_studio.resources r WHERE ${w.join(" AND ")}
              ORDER BY (lower(r.id) = ? OR lower(r.name) = ? OR lower(r.url) LIKE ?) DESC, length(r.url), r.url, r.pkg_name LIMIT ${limit}`,
        params: [...p, first, first, `%/${first}`],
    });
    return {
        total: rows.length ? Number(rows[0].total) : 0,
        entries: rows.map(e => ({ url: e.url ?? undefined, resourceType: e.resource_type, id: e.id ?? "", version: e.version ?? undefined, kind: e.kind ?? undefined, type: e.type ?? undefined, package: e.package })),
    };
}

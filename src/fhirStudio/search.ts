/**
 * Searches canonical resources of a project
 *
 * Reads Postgres (fhir_studio.resources scoped to the project). Every space-separated term must occur in url, name, title
 * or id (case-insensitive, trigram index); filters by group, resourceType, kind and package (name or name@version).
 * Ranking: exact id/name/url tail, then group (profiles first), then name/id/title prefix, then shorter urls. Returns at most limit entries, the total
 * match count and the count of matches in every group (ignoring the group filter) for group tabs.
 * Groups: profiles (StructureDefinition but not Extension), extensions, valuesets, codesystems, searchparams, other.
 * @param opts.project Project name
 * @param opts.q Search terms separated by spaces
 * @param opts.group profiles, extensions, valuesets, codesystems, searchparams or other
 * @param opts.resourceType e.g. StructureDefinition, ValueSet
 * @param opts.kind StructureDefinition kind, e.g. resource, complex-type
 * @param opts.package Package name or name@version
 * @param opts.limit Max entries returned (default 50)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; group?: string; resourceType?: string; kind?: string; package?: string; limit?: number }): Promise<{ total: number; groups: Record<string, number>; entries: Array<{ url?: string; resourceType: string; id: string; version?: string; kind?: string; type?: string; name?: string; title?: string; package?: string; group: string }> }> {
    const hay = "lower(coalesce(r.url,'') || ' ' || coalesce(r.name,'') || ' ' || coalesce(r.title,'') || ' ' || coalesce(r.id,''))";
    const groupSql = `CASE WHEN r.resource_type = 'StructureDefinition' THEN (CASE WHEN r.type = 'Extension' THEN 'extensions' ELSE 'profiles' END)
        WHEN r.resource_type = 'ValueSet' THEN 'valuesets' WHEN r.resource_type = 'CodeSystem' THEN 'codesystems'
        WHEN r.resource_type = 'SearchParameter' THEN 'searchparams' ELSE 'other' END`;
    const w = ["(r.pkg_name, r.pkg_version) IN (SELECT name, version FROM fhir_studio.project_packages WHERE project = ?)", "r.url IS NOT NULL"];
    const p: any[] = [opts.project];
    const terms = (opts.q ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const t of terms) { w.push(`${hay} LIKE ?`); p.push(`%${t.replace(/[%_\\]/g, m => "\\" + m)}%`); }
    if (opts.resourceType) { w.push("r.resource_type = ?"); p.push(opts.resourceType); }
    if (opts.kind) { w.push("r.kind = ?"); p.push(opts.kind); }
    if (opts.package) { const [n, v] = opts.package.split("@"); w.push("r.pkg_name = ?"); p.push(n); if (v) { w.push("r.pkg_version = ?"); p.push(v); } }
    const counts: any[] = await ctx.fns.procs.db.select({ sql: `SELECT ${groupSql} AS g, count(*) AS n FROM fhir_studio.resources r WHERE ${w.join(" AND ")} GROUP BY 1`, params: p });
    const groups: Record<string, number> = {};
    for (const c of counts) groups[c.g] = Number(c.n);
    const gw = [...w], gp = [...p];
    if (opts.group) { gw.push(`${groupSql} = ?`); gp.push(opts.group); }
    const first = terms[0] ?? "";
    const limit = Math.max(1, Math.min(opts.limit ?? 50, 1000));
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT r.url, r.resource_type, r.id, r.version, r.kind, r.type, r.name, r.title, ${groupSql} AS grp, r.pkg_name || '@' || r.pkg_version AS package
              FROM fhir_studio.resources r WHERE ${gw.join(" AND ")}
              ORDER BY (lower(r.id) = ? OR lower(r.name) = ? OR lower(r.url) LIKE ?) DESC,
                       array_position(ARRAY['profiles','extensions','valuesets','codesystems','searchparams','other'], ${groupSql}),
                       (lower(r.name) LIKE ? OR lower(r.id) LIKE ? OR lower(coalesce(r.title,'')) LIKE ?) DESC,
                       length(r.url), r.url, r.pkg_name LIMIT ${limit}`,
        params: [...gp, first, first, `%/${first}`, `${first}%`, `${first}%`, `${first}%`],
    });
    return {
        total: opts.group ? (groups[opts.group] ?? 0) : Object.values(groups).reduce((s, n) => s + n, 0),
        groups,
        entries: rows.map(e => ({ url: e.url ?? undefined, resourceType: e.resource_type, id: e.id ?? "", version: e.version ?? undefined, kind: e.kind ?? undefined, type: e.type ?? undefined, name: e.name ?? undefined, title: e.title ?? undefined, package: e.package, group: e.grp })),
    };
}

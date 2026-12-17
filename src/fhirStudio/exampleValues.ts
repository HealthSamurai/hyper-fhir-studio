/**
 * Distinct values seen at an element path across a project's example instances, with counts and example files
 *
 * Reads fhir_studio.example_values (filled by fhirStudio.indexExampleValues). Filters combine: path (exact, without
 * indexes, e.g. Claim.item.productOrService.coding.code; a trailing * makes it a prefix), profile (canonical url, exact),
 * ext (extension url), q (substring of value or note). Groups by path + value, most frequent first.
 * @param opts.project Project name
 * @param opts.path Element path, e.g. Coverage.class.type.coding.code; ends with * for a prefix
 * @param opts.profile Profile canonical url of the resource the value is in
 * @param opts.ext Extension url
 * @param opts.q Substring of the value or its note
 * @param opts.limit Max groups @default 50
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; path?: string; profile?: string; ext?: string; q?: string; limit?: number }): Promise<{ total: number; rows: { path: string; value: string; note: string; type: string; count: number; files: string[] }[] }> {
    const path = opts.path ?? null;
    const prefix = path?.endsWith("*") ? path.slice(0, -1) + "%" : null;
    const exact = prefix ? null : path;
    const like = opts.q ? `%${opts.q}%` : null;
    const rows = await ctx.fns.procs.db.select({
        sql: `SELECT v.path, v.value, max(v.note) note, max(v.type) type, count(*)::int n,
                     (array_agg(DISTINCT v.pkg_name || '/' || v.file))[1:5] files, count(*) OVER ()::int total
              FROM fhir_studio.example_values v JOIN fhir_studio.project_packages pp ON pp.name = v.pkg_name AND pp.version = v.pkg_version
              WHERE pp.project = ?
                AND (?::text IS NULL OR v.path = ?) AND (?::text IS NULL OR v.path LIKE ?)
                AND (?::text IS NULL OR v.profile = ?) AND (?::text IS NULL OR v.ext = ?)
                AND (?::text IS NULL OR v.value ILIKE ? OR v.note ILIKE ?)
                AND v.value <> ''
              GROUP BY v.path, v.value ORDER BY n DESC, v.path, v.value LIMIT ?`,
        params: [opts.project, exact, exact, prefix, prefix, opts.profile ?? null, opts.profile ?? null, opts.ext ?? null, opts.ext ?? null, like, like, like, opts.limit ?? 50],
    });
    return { total: Number((rows[0] as any)?.total ?? 0), rows: (rows as any[]).map(r => ({ path: r.path, value: r.value, note: r.note ?? "", type: r.type ?? "", count: Number(r.n), files: r.files ?? [] })) };
}

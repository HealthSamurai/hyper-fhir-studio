/**
 * Validation issues of a project's examples grouped by kind: what fails most, in how many files
 *
 * Reads fhir_studio.examples.issues (filled by fhirStudio.checkExamples). Messages are normalised — canonical versions
 * (|7.0.0), quoted ids and numbers are cut — so the same problem across files lands in one group. Filters: package
 * name, profile (examples claiming it), severity (error by default).
 * @param opts.project Project name
 * @param opts.package Package name
 * @param opts.profile Profile canonical url the examples claim
 * @param opts.severity error | warning | information @default error
 * @param opts.limit Max groups @default 20
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package?: string; profile?: string; severity?: string; limit?: number }): Promise<{ examples: number; withIssues: number; groups: { code: string; message: string; count: number; files: string[]; paths: string[] }[] }> {
    const sev = opts.severity ?? "error";
    const scope = `FROM fhir_studio.examples e JOIN fhir_studio.project_packages pp ON pp.name = e.pkg_name AND pp.version = e.pkg_version
                   WHERE pp.project = ? AND (?::text IS NULL OR e.pkg_name = ?) AND (?::text IS NULL OR ? = ANY(e.profiles))`;
    const sp = [opts.project, opts.package ?? null, opts.package ?? null, opts.profile ?? null, opts.profile ?? null];
    const tot = await ctx.fns.procs.db.select({ sql: `SELECT count(*)::int n, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(e.issues,'[]')) i WHERE i->>'severity' = ?))::int bad ${scope}`, params: [sev, ...sp] });
    const rows = await ctx.fns.procs.db.select({
        sql: `SELECT coalesce(i->>'code','') code,
                     regexp_replace(regexp_replace(i->>'message', '\\|[0-9][0-9A-Za-z.\\-]*', '', 'g'), '\\m[0-9]+\\M', 'N', 'g') msg,
                     count(*)::int n, (array_agg(DISTINCT e.pkg_name || '/' || e.file))[1:5] files,
                     (array_agg(DISTINCT regexp_replace(i->>'path', '\\.[0-9]+', '', 'g')))[1:5] paths
              ${scope.replace("WHERE", ", jsonb_array_elements(coalesce(e.issues,'[]')) i WHERE")} AND i->>'severity' = ?
              GROUP BY 1, 2 ORDER BY 3 DESC LIMIT ?`,
        params: [...sp, sev, opts.limit ?? 20],
    });
    return { examples: Number((tot[0] as any)?.n ?? 0), withIssues: Number((tot[0] as any)?.bad ?? 0),
        groups: (rows as any[]).map(r => ({ code: r.code, message: r.msg, count: Number(r.n), files: r.files ?? [], paths: (r.paths ?? []).filter(Boolean) })) };
}

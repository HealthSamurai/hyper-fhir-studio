/**
 * Top example values per element path for one profile (or one base resource type), for the element drawer
 *
 * Reads fhir_studio.example_values (fhirStudio.indexExampleValues) of the project's packages. With profile: values of
 * resources whose meta.profile names it (first profile only, as indexed). With rt and no profile: values of every
 * resource of that type. Returns, per indexed path, the most frequent values with counts and up to 3 example files.
 * @param opts.project Project name
 * @param opts.profile Profile canonical url
 * @param opts.rt Resource type, used when no profile is given
 * @param opts.per Values kept per path @default 5
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; profile?: string; rt?: string; per?: number }): Promise<{ examples: number; paths: Record<string, { value: string; note: string; count: number; files: { package: string; file: string }[] }[]> }> {
    if (!opts.profile && !opts.rt) return { examples: 0, paths: {} };
    const rows = await ctx.fns.procs.db.select({
        sql: `WITH v AS (
                SELECT v.path, v.value, max(v.note) note, count(*)::int n,
                       (array_agg(DISTINCT v.pkg_name || '@' || v.pkg_version || '|' || v.file))[1:3] files,
                       row_number() OVER (PARTITION BY v.path ORDER BY count(*) DESC, v.value) rk,
                       count(*) OVER () _x
                FROM fhir_studio.example_values v JOIN fhir_studio.project_packages pp ON pp.name = v.pkg_name AND pp.version = v.pkg_version
                WHERE pp.project = ? AND v.value <> '' AND (CASE WHEN ?::text IS NOT NULL THEN v.profile = ? ELSE v.rt = ? END)
                GROUP BY v.path, v.value)
              SELECT path, value, note, n, files FROM v WHERE rk <= ? ORDER BY path, rk`,
        params: [opts.project, opts.profile ?? null, opts.profile ?? null, opts.rt ?? null, opts.per ?? 5],
    });
    const cnt = await ctx.fns.procs.db.select({
        sql: `SELECT count(DISTINCT (v.pkg_name, v.file))::int n FROM fhir_studio.example_values v
              JOIN fhir_studio.project_packages pp ON pp.name = v.pkg_name AND pp.version = v.pkg_version
              WHERE pp.project = ? AND (CASE WHEN ?::text IS NOT NULL THEN v.profile = ? ELSE v.rt = ? END)`,
        params: [opts.project, opts.profile ?? null, opts.profile ?? null, opts.rt ?? null],
    });
    const paths: Record<string, { value: string; note: string; count: number; files: { package: string; file: string }[] }[]> = {};
    for (const r of rows as any[]) (paths[r.path] ??= []).push({ value: r.value, note: r.note ?? "", count: Number(r.n), files: (r.files ?? []).map((f: string) => { const i = f.indexOf("|"); return { package: f.slice(0, i), file: f.slice(i + 1) }; }) });
    return { examples: Number((cnt[0] as any)?.n ?? 0), paths };
}

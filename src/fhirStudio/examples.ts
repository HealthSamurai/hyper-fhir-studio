/**
 * Searches the example instances of a project's packages (fhir_studio.examples, filled by fhirStudio.loadExamples)
 *
 * Filters combine: profile (canonical url, |version ignored) finds examples that claim it in meta.profile of the
 * resource or of any Bundle entry; type matches the example's resourceType or any resource type inside a Bundle;
 * package limits to one package name; q matches file, id or title (case-insensitive). Ordered by package, then file.
 * Returns rows without the resource body (with errors/warnings once fhirStudio.checkExamples ran, else null) and the total count; read one example with fhirStudio.example.
 * @param opts.project Project name
 * @param opts.profile Canonical url of a profile
 * @param opts.type Resource type (e.g. Claim, Bundle)
 * @param opts.package Package name
 * @param opts.q Text in file name, id or title
 * @param opts.limit Maximum rows @default 50
 * @param opts.offset Rows to skip @default 0
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; profile?: string; type?: string; package?: string; q?: string; limit?: number; offset?: number }): Promise<{ total: number; rows: Array<{ package: string; file: string; path: string; resourceType: string; id: string; title: string; profiles: string[]; types: string[]; entries: number; errors: number | null; warnings: number | null }> }> {
    const like = opts.q ? `%${opts.q.replace(/[\\%_]/g, m => "\\" + m)}%` : null;
    const profile = opts.profile ? opts.profile.split("|")[0]! : null;
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT e.pkg_name, e.pkg_version, e.file, e.path, e.resource_type, e.id, e.title, e.profiles, e.types, e.entries, e.errors, e.warnings, count(*) OVER ()::int total
              FROM fhir_studio.examples e JOIN fhir_studio.project_packages pp ON pp.name = e.pkg_name AND pp.version = e.pkg_version
              WHERE pp.project = ?
                AND (?::text IS NULL OR ? = ANY(e.profiles))
                AND (?::text IS NULL OR e.resource_type = ? OR ? = ANY(e.types))
                AND (?::text IS NULL OR e.pkg_name = ?)
                AND (?::text IS NULL OR e.file ILIKE ? OR e.id ILIKE ? OR e.title ILIKE ?)
              ORDER BY e.pkg_name, e.file LIMIT ? OFFSET ?`,
        params: [opts.project, profile, profile, opts.type ?? null, opts.type ?? null, opts.type ?? null, opts.package ?? null, opts.package ?? null, like, like, like, like, opts.limit ?? 50, opts.offset ?? 0],
    });
    return {
        total: Number(rows[0]?.total ?? 0),
        rows: rows.map(r => ({ package: `${r.pkg_name}@${r.pkg_version}`, file: r.file, path: r.path ?? "", resourceType: r.resource_type, id: r.id ?? "", title: r.title ?? "", profiles: r.profiles ?? [], types: r.types ?? [], entries: Number(r.entries ?? 0), errors: r.errors === null || r.errors === undefined ? null : Number(r.errors), warnings: r.warnings === null || r.warnings === undefined ? null : Number(r.warnings) })),
    };
}

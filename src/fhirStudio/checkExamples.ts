/**
 * Validates the examples of a project's packages and stores the result on each fhir_studio.examples row
 *
 * Runs fhirStudio.validate (terminology off by default — fast and offline) on every example of the project's packages
 * that has not been checked yet (or all with force), and writes errors, warnings, issues (severity, code, path,
 * message) and checked_at. Rows are per package name@version, so a check is shared by projects with the same packages —
 * but the result depends on the project's package set (a profile a package does not have is fs701), so re-check with
 * force after changing packages. Returns counts and the examples with errors.
 * @param opts.project Project name
 * @param opts.package Only this package name
 * @param opts.force Check again examples already checked
 * @param opts.terminology Check bindings on the terminology server @default false
 * @param opts.limit Maximum examples to check in this call @default 2000
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package?: string; force?: boolean; terminology?: boolean; limit?: number }): Promise<{ checked: number; valid: number; errors: number; warnings: number; failed: Array<{ package: string; file: string; error: string }>; withErrors: Array<{ package: string; file: string; errors: number; first: string }>; ms: number }> {
    const t0 = Date.now();
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT e.pkg_name, e.pkg_version, e.file, e.resource FROM fhir_studio.examples e
              JOIN fhir_studio.project_packages pp ON pp.name = e.pkg_name AND pp.version = e.pkg_version
              WHERE pp.project = ? AND (?::text IS NULL OR e.pkg_name = ?) AND (?::boolean OR e.checked_at IS NULL)
              ORDER BY e.pkg_name, e.file LIMIT ?`,
        params: [opts.project, opts.package ?? null, opts.package ?? null, !!opts.force, opts.limit ?? 2000],
    });
    let valid = 0, errors = 0, warnings = 0;
    const failed: Array<{ package: string; file: string; error: string }> = [];
    const withErrors: Array<{ package: string; file: string; errors: number; first: string }> = [];
    for (const r of rows) {
        const pkg = `${r.pkg_name}@${r.pkg_version}`;
        const resource = typeof r.resource === "string" ? JSON.parse(r.resource) : r.resource;
        let v: any;
        try { v = await ctx.fns.fhirStudio.validate({ project: opts.project, resource, terminology: opts.terminology ?? false }); }
        catch (e: any) { failed.push({ package: pkg, file: r.file, error: String(e?.message ?? e).slice(0, 300) }); continue; }
        await ctx.fns.procs.db.run({
            sql: "UPDATE fhir_studio.examples SET errors = ?, warnings = ?, issues = ?::jsonb, checked_at = now() WHERE pkg_name = ? AND pkg_version = ? AND file = ?",
            params: [v.errors, v.warnings, JSON.stringify(v.issues), r.pkg_name, r.pkg_version, r.file],
        });
        errors += v.errors; warnings += v.warnings;
        if (v.valid) valid++;
        else withErrors.push({ package: pkg, file: r.file, errors: v.errors, first: v.issues.find((i: any) => i.severity === "error")?.message ?? "" });
    }
    return { checked: rows.length - failed.length, valid, errors, warnings, failed, withErrors, ms: Date.now() - t0 };
}

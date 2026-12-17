/**
 * Reads one example instance of a package from fhir_studio.examples
 *
 * Returns the stored row with the full resource and the stored validation result (fhirStudio.checkExamples), or null when the package has no such example file.
 * @param opts.package Package spec name@version
 * @param opts.file File name inside the package's example/ folder (e.g. Claim-SurgicalAuthorizationRequestExample.json)
 */
export default async function (ctx: Context, _session: Session | null, opts: { package: string; file: string }): Promise<null | { package: string; file: string; path: string; resourceType: string; id: string; title: string; profiles: string[]; types: string[]; resource: any; errors: number | null; warnings: number | null; issues: Array<{ severity: string; code: string; path: string; message: string }> }> {
    const at = opts.package.lastIndexOf("@");
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: "SELECT * FROM fhir_studio.examples WHERE pkg_name = ? AND pkg_version = ? AND file = ?",
        params: [opts.package.slice(0, at), opts.package.slice(at + 1), opts.file],
    });
    const r = rows[0];
    if (!r) return null;
    return { package: opts.package, file: r.file, path: r.path ?? "", resourceType: r.resource_type, id: r.id ?? "", title: r.title ?? "", profiles: r.profiles ?? [], types: r.types ?? [], resource: typeof r.resource === "string" ? JSON.parse(r.resource) : r.resource,
        errors: r.errors === null || r.errors === undefined ? null : Number(r.errors), warnings: r.warnings === null || r.warnings === undefined ? null : Number(r.warnings),
        issues: (typeof r.issues === "string" ? JSON.parse(r.issues) : r.issues) ?? [] };
}

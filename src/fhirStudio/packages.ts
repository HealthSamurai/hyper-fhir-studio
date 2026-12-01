/**
 * Lists installed packages of a project with canonical counts
 *
 * Reads Postgres (fhir_studio.project_packages + fhir_studio.packages + fhir_studio.resources, filled by fhirStudio.load): name,
 * version, fhirVersions, canonical base, description, dependencies, resources with a url and counts by resourceType.
 * Sorted by canonical count, largest first.
 * @param opts.project Project name
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<Array<{ name: string; version: string; fhirVersions: string[]; canonical?: string; description?: string; dependencies: Record<string, string>; canonicals: number; byType: Record<string, number> }>> {
    const pkgs: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT p.name, p.version, p.manifest FROM fhir_studio.project_packages pp JOIN fhir_studio.packages p ON p.name = pp.name AND p.version = pp.version WHERE pp.project = ?`,
        params: [opts.project],
    });
    const counts: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT r.pkg_name, r.pkg_version, r.resource_type, count(*)::int AS n FROM fhir_studio.resources r
              JOIN fhir_studio.project_packages pp ON pp.name = r.pkg_name AND pp.version = r.pkg_version
              WHERE pp.project = ? AND r.url IS NOT NULL GROUP BY 1, 2, 3`,
        params: [opts.project],
    });
    const by = new Map<string, Record<string, number>>();
    for (const c of counts) { const k = `${c.pkg_name}@${c.pkg_version}`; const t = by.get(k) ?? {}; t[c.resource_type] = Number(c.n); by.set(k, t); }
    return pkgs.map(p => {
        const pj = typeof p.manifest === "string" ? JSON.parse(p.manifest) : p.manifest;
        const byType = by.get(`${p.name}@${p.version}`) ?? {};
        return { name: p.name, version: p.version, fhirVersions: pj.fhirVersions ?? pj["fhir-version-list"] ?? [], canonical: pj.canonical, description: pj.description ?? pj.title, dependencies: pj.dependencies ?? {}, canonicals: Object.values(byType).reduce((a, b) => a + b, 0), byType };
    }).sort((a, b) => b.canonicals - a.canonicals);
}

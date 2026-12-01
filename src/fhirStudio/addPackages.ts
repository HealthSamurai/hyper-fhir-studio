/**
 * Installs FHIR packages into a project
 *
 * Builds the project's CanonicalManager over the merged "name@version" spec list (installing new packages with their
 * dependencies and rebuilding the index), then stores the list in fhir_studio.projects and loads new packages into Postgres
 * (fhirStudio.load). Slow on first install.
 * @param opts.project Project name
 * @param opts.packages Package specs like "hl7.fhir.us.core@6.1.0"
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; packages: string[] }): Promise<{ project: string; packages: string[]; installed: Array<{ name: string; version: string }> }> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const merged = [...new Set([...p.packages, ...opts.packages])];
    const m = await ctx.fns.fhirStudio.manager({ project: opts.project, packages: merged });
    await ctx.fns.procs.db.run({ sql: "UPDATE fhir_studio.projects SET packages = ?::jsonb WHERE name = ?", params: [JSON.stringify(merged), opts.project] });
    const installed = (await m.packages()).map((x: any) => ({ name: x.name, version: x.version }));
    await ctx.fns.fhirStudio.load({ project: opts.project });
    return { project: opts.project, packages: merged, installed };
}

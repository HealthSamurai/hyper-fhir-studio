/**
 * Lists the example instances of a project's packages, grouped by resource type, with a filter
 *
 * Reads fhir_studio.examples through fhirStudio.examples (filters: package, type, profile, q). Each row opens the
 * example in fhirStudio.exampleView (value tree, Narrative, JSON, YAML). Bundles show what they contain.
 * @view
 * @param opts.project Project name
 * @param opts.package Package name (all packages when absent)
 * @param opts.type Resource type, also matches resources inside Bundles
 * @param opts.profile Profile canonical url claimed in meta.profile
 * @param opts.q Text in file name, id or title
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package?: string; type?: string; profile?: string; q?: string; onlyModel?: boolean }): Promise<any> {
    const hits = await ctx.fns.fhirStudio.examples({ project: opts.project, package: opts.package || undefined, type: opts.type || undefined, profile: opts.profile || undefined, q: opts.q || undefined, limit: 1000 });
    const groups = ctx.fns.fhirStudio.examplesGroup({ project: opts.project, rows: hits.rows });
    const scope = [opts.package, opts.type, opts.profile?.split("/").pop()].filter(Boolean).join(" · ");
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: opts.project, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }) },
            { label: "Examples", href: opts.package || opts.type || opts.profile ? ctx.fns.rpc.url({ fn: "fhirStudio.examplesView", params: { project: opts.project } }) : undefined }, ...(scope ? [{ label: scope }] : [])],
        links: ctx.fns.fhirStudio.navLinks({ project: opts.project, active: "examples" }),
        filter: { action: "/rpc/fhirStudio.examplesView", hidden: Object.entries({ project: opts.project, package: opts.package, type: opts.type, profile: opts.profile }).filter(([, v]) => v).map(([name, value]) => ({ name, value: String(value) })) },
        q: opts.q ?? "",
        summary: [`${hits.total} examples${hits.total > 1000 ? " · first 1000" : ""}`, ...(hits.rows.some(x => x.errors !== null) ? [`${hits.rows.filter(x => x.errors === 0).length} valid`, `${hits.rows.filter(x => (x.errors ?? 0) > 0).length} with errors`] : [])].join(" · "),
        groups,
        empty: opts.q ? "No example matches." : "No examples loaded — run fhirStudio.loadExamples for this project.",
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.examplesDraw(model);
}

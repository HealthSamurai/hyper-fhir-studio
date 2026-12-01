/**
 * Searches canonicals of a FHIR package project as a page
 *
 * Text query (smartSearch: url-part prefixes and abbreviations) with resourceType and package filters, results as a
 * table of url, type, version and package (first 100).
 * @view
 * @param opts.project Project name
 * @param opts.q Search terms
 * @param opts.resourceType Resource type filter
 * @param opts.package Package filter, name or name@version
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; resourceType?: string; package?: string; onlyModel?: boolean }): Promise<any> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const pkgs = await ctx.fns.fhirStudio.packages({ project: opts.project });
    const types = new Map<string, number>(); for (const x of pkgs) for (const [t, n] of Object.entries(x.byType)) types.set(t, (types.get(t) ?? 0) + n);
    const hasQuery = !!(opts.q?.trim() || opts.resourceType || opts.package);
    const res = hasQuery ? await ctx.fns.fhirStudio.search({ project: opts.project, q: opts.q, resourceType: opts.resourceType || undefined, package: opts.package || undefined, limit: 100 }) : { total: 0, entries: [] };
    const short = (u?: string) => (u ?? "").replace(/^https?:\/\//, "");
    const model = {
        nav: {
            title: `Search canonicals · ${p.name}`,
            meta: `${pkgs.length} packages · ${pkgs.reduce((s, x) => s + x.canonicals, 0)} canonicals · prefix search over url parts`,
            tabs: [
                { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: p.name } }), active: false },
                { id: "search", label: "Search canonicals", href: ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: p.name } }), active: true },
            ],
        },
        crumbs: [{ label: "FHIR Studio" }, { label: p.name, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: p.name } }) }, { label: "Search canonicals" }],
        form: {
            action: "/rpc/fhirStudio.searchView", project: p.name, q: opts.q ?? "",
            resourceType: opts.resourceType ?? "",
            types: [{ value: "", label: "All types" }, ...[...types.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ value: t, label: `${t} (${n})` }))],
            package: opts.package ?? "",
            packages: [{ value: "", label: "All packages" }, ...pkgs.map(x => ({ value: `${x.name}@${x.version}`, label: `${x.name}@${x.version}` }))],
        },
        summary: hasQuery ? `${res.total} results${res.total > res.entries.length ? ` · first ${res.entries.length}` : ""}` : "Type a query or choose a type or package.",
        rows: res.entries.map(e => ({ url: short(e.url) || e.id, href: e.url ? ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: p.name, url: e.url, ...(e.version ? { version: e.version } : {}), ...(e.package ? { package: e.package.split("@")[0] } : {}) } }) : "", packageHref: e.package ? ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: p.name, package: e.package } }) : "", type: e.resourceType + (e.kind ? ` · ${e.kind}` : "") + (e.type && e.type !== "true" && e.type !== e.resourceType ? ` · ${e.type}` : ""), version: e.version ?? "—", package: e.package ?? "—" })),
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.searchDraw(model);
}

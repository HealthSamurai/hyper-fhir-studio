/**
 * Searches canonicals of a FHIR package project as a page
 *
 * Global search over every installed package (fhirStudio.search: every term a substring of url, name, title or id).
 * Group tabs with match counts narrow it to one kind of canonical — All, Profiles, Extensions, ValueSets,
 * CodeSystems, SearchParams, Other; resourceType and package selects filter further. Results as a table of
 * title/url, type, version and package (first 100). A group or package alone lists everything in it.
 * @view
 * @param opts.project Project name
 * @param opts.q Search terms
 * @param opts.group profiles, extensions, valuesets, codesystems, searchparams or other
 * @param opts.resourceType Resource type filter
 * @param opts.package Package filter, name or name@version
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; group?: string; resourceType?: string; package?: string; onlyModel?: boolean }): Promise<any> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const pkgs = await ctx.fns.fhirStudio.packages({ project: opts.project });
    const types = new Map<string, number>(); for (const x of pkgs) for (const [t, n] of Object.entries(x.byType)) types.set(t, (types.get(t) ?? 0) + n);
    const groupDefs = [
        { id: "profiles", label: "Profiles" }, { id: "extensions", label: "Extensions" }, { id: "valuesets", label: "ValueSets" },
        { id: "codesystems", label: "CodeSystems" }, { id: "searchparams", label: "SearchParams" }, { id: "other", label: "Other" },
    ];
    const group = groupDefs.some(g => g.id === opts.group) ? opts.group! : "";
    const hasQuery = !!(opts.q?.trim() || opts.resourceType || opts.package || group);
    const res = hasQuery
        ? await ctx.fns.fhirStudio.search({ project: opts.project, q: opts.q, group: group || undefined, resourceType: opts.resourceType || undefined, package: opts.package || undefined, limit: 100 })
        : { total: 0, groups: {} as Record<string, number>, entries: [] as any[] };
    const short = (u?: string) => (u ?? "").replace(/^https?:\/\//, "");
    const self = (params: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: Object.fromEntries(Object.entries({ project: p.name, q: opts.q, resourceType: opts.resourceType, package: opts.package, ...params }).filter(([, v]) => v)) });
    const all = Object.values(res.groups).reduce((s, n) => s + n, 0);
    const model = {
        nav: {
            title: `Search canonicals · ${p.name}`,
            meta: `${pkgs.length} packages · ${pkgs.reduce((s, x) => s + x.canonicals, 0)} canonicals`,
            tabs: [
                { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: p.name } }), active: false },
                { id: "search", label: "Search canonicals", href: ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: p.name } }), active: true },
            ],
        },
        crumbs: [{ label: "FHIR Studio" }, { label: p.name, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: p.name } }) }, { label: "Search canonicals" }],
        group,
        groups: [{ id: "", label: "All", count: hasQuery ? all : undefined, href: self({ group: undefined }) },
            ...groupDefs.map(g => ({ id: g.id, label: g.label, count: hasQuery ? res.groups[g.id] ?? 0 : undefined, href: self({ group: g.id }) }))],
        form: {
            action: "/rpc/fhirStudio.searchView", project: p.name, q: opts.q ?? "", group,
            resourceType: opts.resourceType ?? "",
            types: [{ value: "", label: "All types" }, ...[...types.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ value: t, label: `${t} (${n})` }))],
            package: opts.package ?? "",
            packages: [{ value: "", label: "All packages" }, ...pkgs.map(x => ({ value: `${x.name}@${x.version}`, label: `${x.name}@${x.version}` }))],
        },
        summary: hasQuery ? `${res.total} results${res.total > res.entries.length ? ` · first ${res.entries.length}` : ""}` : "Type a query, or pick a tab, type or package.",
        rows: res.entries.map(e => ({
            title: e.title ?? e.name ?? e.id,
            url: short(e.url) || e.id,
            href: e.url ? ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: p.name, url: e.url, ...(e.version ? { version: e.version } : {}), ...(e.package ? { package: e.package.split("@")[0] } : {}) } }) : "",
            packageHref: e.package ? ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: p.name, package: e.package } }) : "",
            type: e.resourceType + (e.kind ? ` · ${e.kind}` : "") + (e.type && e.type !== "true" && e.type !== e.resourceType ? ` · ${e.type}` : ""),
            version: e.version ?? "—", package: e.package ?? "—",
        })),
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.searchDraw(model);
}

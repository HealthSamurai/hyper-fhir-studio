/**
 * Quick canonical search dropdown for the header search box of fhir-studio pages
 *
 * Runs fhirStudio.search (top 12) for the typed text and returns the dropdown fragment: hits with type, title and
 * short url linking to the resource view, plus links to the full search page (scoped to the package when given, and
 * across the whole project). Empty q returns an empty fragment.
 * @view
 * @param opts.project Project name
 * @param opts.q Search text
 * @param opts.package Scope to this package (name@version) when given
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; package?: string; onlyModel?: boolean }): Promise<any> {
    const q = (opts.q ?? "").trim();
    if (!q) return opts.onlyModel ? null : "";
    const res = await ctx.fns.fhirStudio.search({ project: opts.project, q, package: opts.package || undefined, limit: 12 });
    const short = (u?: string) => (u ?? "").replace(/^https?:\/\//, "");
    const label: Record<string, string> = { profiles: "Profile", extensions: "Extension", valuesets: "ValueSet", codesystems: "CodeSystem", searchparams: "SearchParam" };
    const all = (params: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: opts.project, q, ...params } });
    const model = {
        hits: res.entries.map(e => ({
            type: label[e.group] ?? e.resourceType,
            title: e.title ?? e.name ?? e.id,
            url: short(e.url),
            package: e.package ?? "",
            href: ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: e.url, ...(e.version ? { version: e.version } : {}), ...(e.package ? { package: e.package.split("@")[0] } : {}) } }),
        })),
        empty: `Nothing found for “${q}”${opts.package ? ` in ${opts.package}` : ""}.`,
        more: [
            { label: `All ${res.total} results${opts.package ? ` in ${opts.package.split("@")[0]}` : ""} →`, href: all(opts.package ? { package: opts.package } : {}) },
            ...(opts.package ? [{ label: "Search all packages →", href: all({}) }] : []),
        ],
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.quickSearchDraw(model);
}

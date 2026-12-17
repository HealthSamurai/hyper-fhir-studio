/**
 * Builds the section links of every fhir-studio page header — one set, same order everywhere (DESIGN.md)
 *
 * Packages (installed tree) · Canonicals (search) · Examples · Questionnaires · Site (Markdown project) · Terminology · + Install. The active one is
 * marked. Without a project only Terminology is offered.
 * @param opts.project Project name
 * @param opts.active installed, search, examples, q, site, tx or registry
 * @param opts.package Package scope for the canonical search link
 * @returns Header links with hrefs
 */
export default function (ctx: Context, _session: Session | null, opts: { project?: string; active?: string; package?: string }): Array<{ id: string; label: string; href: string; active: boolean }> {
    const P = opts.project;
    const u = (fn: string, params: Record<string, unknown>) => ctx.fns.rpc.url({ fn, params: Object.fromEntries(Object.entries(params).filter(([, v]) => v)) });
    const links = P ? [
        { id: "installed", label: "Packages", href: u("fhirStudio.installedView", { project: P }) },
        { id: "search", label: "Canonicals", href: u("fhirStudio.searchView", { project: P, package: opts.package }) },
        { id: "examples", label: "Examples", href: u("fhirStudio.examplesView", { project: P, package: opts.package }) },
        { id: "q", label: "Questionnaires", href: u("fhirStudio.qCatalogView", { project: P }) },
        { id: "site", label: "Site", href: u("fhirStudio.siteView", { project: P }) },
        { id: "tx", label: "Terminology", href: u("fhirStudio.txSearchView", { project: P }) },
        { id: "registry", label: "+ Install", href: u("fhirStudio.registryView", { project: P }) },
    ] : [{ id: "tx", label: "Terminology", href: u("fhirStudio.txSearchView", {}) }];
    return links.map(l => ({ ...l, active: l.id === opts.active }));
}

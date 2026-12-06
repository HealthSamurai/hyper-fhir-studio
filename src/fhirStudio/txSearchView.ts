/**
 * Searches codes on the terminology server (Termbox) as a page
 *
 * Pick a code system (SNOMED CT, LOINC, ICD-10-CM, … or any url) and type: the server expands the whole system with a
 * text filter, 50 codes a page; each code opens its $lookup card. Without a system, lists the systems to pick from.
 * @view
 * @param opts.project Project (header links)
 * @param opts.system Code system url
 * @param opts.q Text filter
 * @param opts.page Page from 1
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; system?: string; q?: string; page?: number | string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project;
    const systems = [
        { label: "SNOMED CT", url: "http://snomed.info/sct" }, { label: "LOINC", url: "http://loinc.org" },
        { label: "ICD-10-CM", url: "http://hl7.org/fhir/sid/icd-10-cm" }, { label: "ICD-10", url: "http://hl7.org/fhir/sid/icd-10" },
        { label: "CPT", url: "http://www.ama-assn.org/go/cpt" }, { label: "CVX", url: "http://hl7.org/fhir/sid/cvx" },
        { label: "UCUM", url: "http://unitsofmeasure.org" }, { label: "NUCC taxonomy", url: "http://nucc.org/provider-taxonomy" },
    ];
    const sel = (opts.system ?? "").trim();
    const view = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: Object.fromEntries(Object.entries({ project: P, ...p }).filter(([, v]) => v)) });
    const table = sel ? await ctx.fns.fhirStudio.txModel({ project: P, system: sel, q: opts.q, page: opts.page, view: "fhirStudio.txSearchView", selfParams: Object.fromEntries(Object.entries({ project: P, system: sel }).filter(([, v]) => v)) as Record<string, string> }) : null;
    const label = systems.find(s => s.url === sel)?.label ?? sel;
    const model = {
        crumbs: [{ label: "FHIR Studio" }, ...(P ? [{ label: P, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }) }] : []), { label: "Terminology", href: sel ? view({}) : undefined }, ...(sel ? [{ label }] : [])],
        links: P ? [{ id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }), active: false }, { id: "tx", label: "Terminology", href: view({}), active: true }] : [],
        title: sel ? label : "Terminology server",
        meta: sel ? sel : "Search codes on Termbox: pick a code system",
        systems: systems.map(s => ({ ...s, href: view({ system: s.url }), active: s.url === sel })),
        other: { action: "/rpc/fhirStudio.txSearchView", project: P ?? "", system: systems.some(s => s.url === sel) ? "" : sel },
        table,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.txSearchDraw(model);
}

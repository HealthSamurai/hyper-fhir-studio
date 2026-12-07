/**
 * Lists a project's Questionnaires grouped by role — Libraries, Modules, Scenarios, Forms — with reuse counts
 *
 * Project drafts (fhirStudio.qDrafts) and Questionnaires from installed packages. A library row shows how many items
 * other Questionnaires reuse; a scenario row how many of its items point to a library. Each row opens fhirStudio.qView.
 * An empty project offers to load the vaccination teaching example (POST /fhirStudio/qExample).
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project;
    const drafts = await ctx.fns.fhirStudio.qDrafts({ project: P });
    const usage = await ctx.fns.fhirStudio.qUsage({ project: P });
    const pkg = await ctx.fns.fhirStudio.search({ project: P, resourceType: "Questionnaire", limit: 200 }).catch(() => ({ entries: [] as any[] }));
    const m: any = await ctx.fns.fhirStudio.store({ project: P });
    const rows: any[] = drafts.map(d => ({ url: d.url, title: d.title, role: d.role, version: d.version, source: "draft", items: d.items,
        reusedBy: new Set(usage.edges.filter(e => e.toUrl === d.url).map(e => e.fromUrl)).size, reuses: usage.edges.filter(e => e.fromUrl === d.url).length,
        issues: usage.edges.filter(e => e.fromUrl === d.url).reduce((n, e) => n + e.issues.length, 0) }));
    for (const e of (pkg.entries ?? []) as any[]) {
        if (rows.some(r => r.url === e.url)) continue;
        const q: any = await m.resolve(e.url, {}).catch(() => null);
        rows.push({ url: e.url, title: e.title ?? e.id, role: q ? ctx.fns.fhirStudio.qRole({ questionnaire: q }) : "Form", version: q?.version ?? "", source: e.package, items: 0, reusedBy: 0, reuses: 0, issues: 0 });
    }
    const groups = ["Library", "Module", "Scenario", "Form"].map(role => ({
        role, label: ({ Library: "Libraries", Module: "Modules", Scenario: "Scenarios", Form: "Forms" } as Record<string, string>)[role]!,
        hint: ({ Library: "Clinical definitions — the catalogue", Module: "Reusable blocks", Scenario: "Use cases with requirements", Form: "Other Questionnaires" } as Record<string, string>)[role]!,
        rows: rows.filter(r => r.role === role).map(r => ({ ...r, href: ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url: r.url } }) })),
    }));
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: P, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }) }, { label: "Questionnaires" }],
        links: [
            { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }), active: false },
            { id: "q", label: "Questionnaires", href: ctx.fns.rpc.url({ fn: "fhirStudio.qCatalogView", params: { project: P } }), active: true },
            { id: "tx", label: "Terminology", href: ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: { project: P } }), active: false },
        ],
        title: "Questionnaires", meta: `${drafts.length} project drafts · ${rows.length - drafts.length} from packages · ${usage.edges.length} reuse links`,
        groups, example: drafts.length ? null : { action: "/fhirStudio/qExample", project: P }, create: { action: "/fhirStudio/qAction", project: P },
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.qCatalogDraw(model);
}

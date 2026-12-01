/**
 * Shows the installed FHIR packages of a project
 *
 * Aidbox IG-browser style: breadcrumb bar, a search box that filters packages (GET + hx), and a compact package table —
 * name with a pin on requested packages and the description, version, FHIR version, canonical count and the top
 * resource types as tags. A row opens the package view (fhirStudio.packageView) in the same canvas tab.
 * An "Install package" link opens the registry search (fhirStudio.registryView); the page follows the `fhirStudio` live
 * topic, so a finished install shows up by itself.
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.q Filter packages by name or description
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; onlyModel?: boolean }): Promise<any> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const all = await ctx.fns.fhirStudio.packages({ project: opts.project });
    const q = (opts.q ?? "").trim().toLowerCase();
    const list = q ? all.filter(x => x.name.toLowerCase().includes(q) || (x.description ?? "").toLowerCase().includes(q)) : all;
    const num = (n: number) => n.toLocaleString("en-US").replace(/,/g, " ");
    const types = new Set<string>(); for (const x of all) for (const t of Object.keys(x.byType)) types.add(t);
    const requested = new Set(p.packages.map(s => s.split("@")[0]));
    const fhir = (vs: string[]) => vs.map(v => v.startsWith("4.0") ? "R4" : v.startsWith("4.3") ? "R4B" : v.startsWith("5") ? "R5" : v.startsWith("3") ? "STU3" : v).join(", ") || "—";
    const model = {
        nav: {
            title: `FHIR Studio · ${p.name}`,
            meta: `${p.dir} · requested: ${p.packages.join(", ") || "none"}`,
            tabs: [
                { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: p.name } }), active: true },
                { id: "registry", label: "Install package", href: ctx.fns.rpc.url({ fn: "fhirStudio.registryView", params: { project: p.name } }), active: false },
                { id: "search", label: "Search canonicals", href: ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: p.name } }), active: false },
            ],
        },
        crumbs: [{ label: "FHIR Studio" }, { label: p.name }],
        filter: { action: "/rpc/fhirStudio.installedView", project: p.name, q: opts.q ?? "",
            installHref: ctx.fns.rpc.url({ fn: "fhirStudio.registryView", params: { project: p.name } }),
            installing: ctx.fns.fhirStudio.installJobs({ project: p.name }).filter(j => j.status === "installing").map(j => j.spec).join(", "),
            shown: `${q ? `${list.length} of ${all.length}` : all.length} packages · ${p.packages.length} requested · ${num(all.reduce((s, x) => s + x.canonicals, 0))} canonicals · ${types.size} resource types` },
        rows: [...list].sort((a, b) => Number(requested.has(b.name)) - Number(requested.has(a.name))).map(x => ({
            name: x.name,
            version: x.version,
            pinned: requested.has(x.name),
            fhir: fhir(x.fhirVersions),
            canonicals: num(x.canonicals),
            description: x.description ?? "",
            types: Object.entries(x.byType).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, n]) => `#${t} ${num(n)}`),
            href: ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: p.name, package: `${x.name}@${x.version}` } }),
        })),
        empty: all.length ? "No package matches the filter." : "No packages installed yet — use Install package to add one from the registry.",
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.installedDraw(model);
}

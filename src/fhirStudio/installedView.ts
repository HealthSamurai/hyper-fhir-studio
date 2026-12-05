/**
 * Shows the installed FHIR packages of a project
 *
 * Breadcrumb bar, a search box that filters packages (GET + hx), and a dependency tree like IntelliJ's Maven window:
 * requested packages at the root, their dependencies nested under them (a package is expanded at its shallowest place,
 * deeper repeats are greyed "shown above", without children); each node has version, description and the canonical count on the right.
 * With a filter the tree becomes a flat list of matches. A row opens the package view (fhirStudio.packageView) in the same canvas tab.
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
    const model = {
        nav: {
            title: `FHIR Studio · ${p.name}`,
            meta: `${p.dir} · requested: ${p.packages.join(", ") || "none"}`,
            search: { project: p.name, placeholder: "Search canonicals in all packages…" },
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
        tree: (() => {
            const byName = new Map(all.map(x => [x.name, x]));
            const node = (x: (typeof all)[number]) => ({
                name: x.name, version: x.version, canonicals: num(x.canonicals),
                description: (x.description ?? "").replace(/<br\s*\/?>/gi, " ").replace(/\s*\(built [^)]*\)\s*$/, "").replace(/\s+/g, " ").trim(),
                href: ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: p.name, package: `${x.name}@${x.version}` } }),
            });
            type N = ReturnType<typeof node> & { note: string; children: N[] };
            if (q) return list.map(x => ({ ...node(x), note: requested.has(x.name) ? "requested" : "dependency", children: [] as N[] }));
            // breadth-first: a package is expanded at its shallowest place, deeper repeats are greyed "shown above"
            const home = new Map<string, string>();
            let level = all.filter(x => requested.has(x.name)).map(x => ({ x, parent: "" }));
            const seenB = new Set<string>();
            while (level.length) {
                const next: typeof level = [];
                for (const { x, parent } of level) {
                    if (seenB.has(x.name)) continue;
                    seenB.add(x.name); home.set(x.name, parent);
                    for (const d of Object.keys(x.dependencies ?? {})) { const dx = byName.get(d); if (dx && !seenB.has(dx.name)) next.push({ x: dx, parent: x.name }); }
                }
                level = next;
            }
            const seen = new Set<string>();
            const walk = (x: (typeof all)[number], parent: string): N => {
                const first = home.get(x.name) === parent && !seen.has(x.name);
                if (first) seen.add(x.name);
                const kids = first ? Object.keys(x.dependencies ?? {}).map(d => byName.get(d)).filter((d): d is (typeof all)[number] => !!d) : [];
                return { ...node(x), note: first ? "" : "shown above", children: kids.map(k => walk(k, x.name)) };
            };
            const roots = all.filter(x => requested.has(x.name)).map(x => walk(x, ""));
            const rest = all.filter(x => !seen.has(x.name)).map(x => ({ ...node(x), note: "not required by a requested package", children: [] as N[] }));
            return [...roots, ...rest];
        })(),
        empty: all.length ? "No package matches the filter." : "No packages installed yet — use Install package to add one from the registry.",
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.installedDraw(model);
}

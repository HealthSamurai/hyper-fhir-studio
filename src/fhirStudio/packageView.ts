/**
 * Shows one installed FHIR package, Aidbox IG-browser style
 *
 * Header with name, version, FHIR versions, canonical and section tabs; the Info tab has general fields,
 * dependencies with the installed version of each and counts by resource type; every other tab lists the package's
 * resources of one group (profiles, extensions, value sets, code systems, search parameters, other) with links to
 * fhirStudio.resourceView. Lists are filtered by q (substring of url or name) and capped at 300 rows.
 * @view
 * @param opts.project Project name
 * @param opts.package Package name or name@version
 * @param opts.tab info, profiles, extensions, valuesets, codesystems, searchparams or other @default "info"
 * @param opts.q Filter the list by url or name substring
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package: string; tab?: string; q?: string; onlyModel?: boolean }): Promise<any> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const [pname, pver] = opts.package.split("@");
    const pkgs = await ctx.fns.fhirStudio.packages({ project: opts.project });
    const pkg = pkgs.find(x => x.name === pname && (!pver || x.version === pver));
    if (!pkg) throw new Error(`fhir-studio: package ${opts.package} is not installed in ${opts.project}`);
    let pj: any = {};
    try { pj = await m.packageJson(pkg.name); } catch {}
    const all: any[] = (await m.searchEntries({ package: { name: pkg.name, version: pkg.version } })).filter((e: any) => e.url);
    const groupOf = (e: any) => e.resourceType === "StructureDefinition" ? (e.type === "Extension" ? "extensions" : "profiles")
        : e.resourceType === "ValueSet" ? "valuesets" : e.resourceType === "CodeSystem" ? "codesystems" : e.resourceType === "SearchParameter" ? "searchparams" : "other";
    const groups = [
        { id: "profiles", label: "Profiles" }, { id: "extensions", label: "Extensions" }, { id: "valuesets", label: "ValueSets" },
        { id: "codesystems", label: "CodeSystems" }, { id: "searchparams", label: "SearchParams" }, { id: "other", label: "Other" },
    ];
    const counts: Record<string, number> = {}; for (const e of all) counts[groupOf(e)] = (counts[groupOf(e)] ?? 0) + 1;
    const tab = groups.some(g => g.id === opts.tab) ? opts.tab! : "info";
    const pkgId = `${pkg.name}@${pkg.version}`;
    const self = (params: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: pkgId, ...params } });
    const resHref = (url: string, version?: string) => ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url, ...(version ? { version } : {}), package: pkg.name } });
    const num = (n: number) => n.toLocaleString("en-US").replace(/,/g, " ");
    const fhir = (vs: string[]) => vs.map(v => `${v.startsWith("4.0") ? "R4" : v.startsWith("4.3") ? "R4B" : v.startsWith("5") ? "R5" : v.startsWith("3") ? "STU3" : v} (${v})`).join(", ") || "—";

    let info: any = null, list: any = null;
    if (tab === "info") {
        const installed = new Map(pkgs.map(x => [x.name, x.version]));
        const byType = Object.entries(pkg.byType).sort((a, b) => b[1] - a[1]);
        info = {
            general: [
                { key: "Title", value: pj.title ?? pkg.name }, { key: "Version", value: pkg.version }, { key: "FHIR versions", value: fhir(pkg.fhirVersions) },
                { key: "Type", value: pj.type ?? "—" }, { key: "Author", value: pj.author ?? "—" }, { key: "Canonical", value: pkg.canonical ?? "—" },
                { key: "Homepage", value: pj.url ?? "—" }, { key: "Date", value: pj.date ?? "—" }, { key: "License", value: pj.license ?? "—" },
                { key: "Description", value: pj.description && pj.description.length > 400 ? pj.description.slice(0, 400) + "…" : pj.description ?? "—" },
            ],
            deps: Object.entries(pkg.dependencies).map(([name, wanted]) => {
                const have = installed.get(name);
                return {
                    name, wanted: String(wanted), installed: have ?? "missing",
                    tone: (!have ? "danger" : have === wanted ? "success" : "warning") as types.w.Tone,
                    href: have ? ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: `${name}@${have}` } }) : undefined,
                };
            }),
            usedBy: pkgs.filter(x => x.dependencies[pkg.name]).map(x => ({ name: `${x.name}@${x.version}`, href: ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: `${x.name}@${x.version}` } }) })),
            byType: byType.map(([t, n]) => ({ label: t, value: num(n) })),
        };
    } else {
        const q = (opts.q ?? "").trim().toLowerCase();
        let rows = all.filter(e => groupOf(e) === tab);
        if (q) rows = rows.filter(e => (e.url ?? e.id).toLowerCase().includes(q));
        rows.sort((a, b) => String(a.url).localeCompare(String(b.url)));
        const shown = rows.slice(0, 300);
        const full = new Map<string, any>((await m.searchEntries({ package: { name: pkg.name, version: pkg.version }, withResource: true, files: shown.map(e => e.file) })).map((e: any) => [e.file, e.resource]));
        const res: any[] = shown.map(e => full.get(e.file) ?? null);
        const canon = (pkg.canonical ?? "").replace(/\/$/, "");
        list = {
            title: groups.find(g => g.id === tab)!.label,
            q: opts.q ?? "",
            summary: `${rows.length} ${q ? "matching" : "resources"}${rows.length > shown.length ? ` · first ${shown.length}` : ""}`,
            columns: tab === "searchparams" ? ["Name / url", "Code", "Type", "Base"] : tab === "valuesets" || tab === "codesystems" ? ["Name / url", "Status", "Content", "Version"] : ["Name / url", "Kind", "Type", "Derivation"],
            rows: shown.map((e, i) => {
                const r = res[i] ?? {};
                const urlShort = canon && e.url?.startsWith(canon) ? "…" + e.url.slice(canon.length) : (e.url ?? e.id);
                const tags = tab === "searchparams" ? [r.code ?? "", r.type ?? e.type ?? "", (r.base ?? []).join(", ")]
                    : tab === "valuesets" ? [r.status ?? "", r.compose ? `${(r.compose.include ?? []).length} include${(r.compose.exclude ?? []).length ? ` · ${r.compose.exclude.length} exclude` : ""}` : r.expansion ? "expansion" : "—", e.version ?? "—"]
                    : tab === "codesystems" ? [r.status ?? "", `${r.content ?? "—"}${r.count ?? r.concept?.length ? ` · ${r.count ?? r.concept.length} codes` : ""}`, e.version ?? "—"]
                    : tab === "other" ? [e.resourceType, e.kind ?? "", e.version ?? "—"]
                    : [r.kind ?? e.kind ?? "", r.type ?? e.type ?? "", r.derivation ?? ""];
                return { name: r.title ?? r.name ?? e.id, url: urlShort, href: e.url ? resHref(e.url, e.version) : "", tags };
            }),
            empty: q ? "Nothing matches the filter." : "No resources of this kind in the package.",
            form: { action: "/rpc/fhirStudio.packageView", hidden: [{ name: "project", value: opts.project }, { name: "package", value: pkgId }, { name: "tab", value: tab }] },
        };
    }
    const model = {
        nav: {
            title: `${pkg.name}#${pkg.version}`,
            meta: `${pj.title ?? ""}${pj.title ? " · " : ""}FHIR ${fhir(pkg.fhirVersions)} · ${pkg.canonical ?? "no canonical"} · ${num(pkg.canonicals)} canonicals · ${Object.keys(pkg.dependencies).length} deps`,
            search: { project: opts.project, package: pkgId, placeholder: `Search in ${pkg.name}…` },
            tabs: [
                { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }), active: false },
                { id: "search", label: "Search canonicals", href: ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: opts.project, package: pkgId } }), active: false },
            ],
        },
        crumbs: [{ label: "FHIR Studio" }, { label: opts.project, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }) }, { label: pkgId }],
        tab,
        tabs: [{ id: "info", label: "Info", href: self({}) }, ...groups.filter(g => counts[g.id]).map(g => ({ id: g.id, label: g.label, count: counts[g.id], href: self({ tab: g.id }) }))],
        info, list,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.packageDraw(model);
}

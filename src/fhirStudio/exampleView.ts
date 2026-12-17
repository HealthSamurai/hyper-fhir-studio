/**
 * Shows one example instance of a package as a readable tree of values, with Narrative, JSON and YAML tabs
 *
 * Reads fhir_studio.examples (fhirStudio.example). The Tree tab (default) lays the instance out like a Differential with
 * values on the right (fhirStudio.exampleTree): Codings show display (code · system), References link to the entry
 * inside the same Bundle, extensions collapse to extension:<name>. A Bundle gets a jump list of its entries and a link to
 * fhirStudio.bundleView (graph, timeline). Profile chips open the profile's Examples tab. Clicking a field
 * name opens a drawer with its element definition (fhirStudio.exampleElementView: short, card, types, binding,
 * definition, comment — from the claimed profile, else the base resource or datatype). After fhirStudio.checkExamples the
 * header shows valid / N errors, fields with an issue get a red or amber mark in the Tree, and an Issues tab lists them.
 * @view
 * @param opts.project Project name
 * @param opts.package Package spec name@version
 * @param opts.file File name in the package's example/ folder
 * @param opts.tab tree, issues, narrative, json or yaml @default "tree"
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package: string; file: string; tab?: string; onlyModel?: boolean }): Promise<any> {
    const e = await ctx.fns.fhirStudio.example({ package: opts.package, file: opts.file });
    if (!e) throw new Error(`fhirStudio.exampleView: no example ${opts.file} in ${opts.package}`);
    const r = e.resource;
    const nIssues = e.issues.length;
    const tabIds: Array<[string, string]> = [["tree", "Tree"], ...(nIssues ? [["issues", `Issues ${nIssues}`] as [string, string]] : []), ...(r.text?.div ? [["narrative", "Narrative"] as [string, string]] : []), ["json", "JSON"], ["yaml", "YAML"]];
    const tab = tabIds.some(t => t[0] === opts.tab) ? opts.tab! : "tree";
    const self = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.exampleView", params: { project: opts.project, package: opts.package, file: opts.file, ...p } });
    const pkgName = opts.package.slice(0, opts.package.lastIndexOf("@"));
    const pkgHref = ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: opts.package } });
    const listHref = ctx.fns.rpc.url({ fn: "fhirStudio.examplesView", params: { project: opts.project, package: pkgName } });
    // Compact header: profiles as short chips (full url in the tooltip), the bundle viewer as one link.
    const chips = [
        ...e.profiles.map(u => ({ label: u.split("/").pop()!, title: u, href: ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: u, tab: "examples" } }) })),
    ];
    const actions = e.resourceType === "Bundle" ? [{ label: "Graph & timeline ↗", href: ctx.fns.rpc.url({ fn: "fhirStudio.bundleView", params: { path: e.path } }) }] : [];
    let tree: any = null, narrative: any = null, source: any = null, issues: any = null, edit: any = null;
    // Issues by instance path (validator form: entry.0.resource.item.1.category); a field row shows the issues at or under it
    // only when they would otherwise be hidden — exact path match on the row, the rest stay on the Issues tab.
    const byPath = new Map<string, Array<{ severity: string; message: string }>>();
    for (const i of e.issues) { const k = i.path.replace(/\.(value|reference)$/, ""); byPath.set(k, [...(byPath.get(k) ?? []), { severity: i.severity, message: i.message }]); }
    let toc: Array<{ label: string; note: string; anchor: string }> = [];
    if (tab === "tree") {
        const t = ctx.fns.fhirStudio.exampleTree({ resource: r });
        // Each field gets the link of its element drawer (click on the name, fhirStudio.exampleElementView).
        tree = { ...t, rows: t.rows.map(x => ({ ...x, issues: byPath.get(x.ip ?? "") ?? [], def: x.path && x.rt ? ctx.fns.rpc.url({ fn: "fhirStudio.exampleElementView", params: Object.fromEntries(Object.entries({ project: opts.project, rt: x.rt, path: x.path, profile: x.profile, ext: x.ext, package: opts.package, file: opts.file, ip: x.ip, name: x.name }).filter(([, v]) => v)) }) : undefined })) };
        if (r.resourceType === "Bundle") toc = (r.entry ?? []).map((x: any, i: number) => ({ label: `${x?.resource?.resourceType ?? "?"}${x?.resource?.id ? "/" + x.resource.id : ""}`, note: "", anchor: `e${i}` }));
    } else if (tab === "issues") {
        // Each issue links back to the tree, scrolled to its field (row anchor = "ip-" + instance path).
        issues = e.issues.map(i => ({ ...i, href: self({ tab: "tree" }) + "#ip-" + i.path.replace(/\.(value|reference)$/, "") }));
    } else if (tab === "narrative") {
        narrative = { status: r.text?.status ?? "", html: ctx.fns.rpc.cleanHtml({ html: String(r.text?.div ?? "").replace(/<img\b(?![^>]*\bsrc\s*=\s*["']?(?:https?:|data:image))[^>]*>/gi, "") }) };
    } else if (tab === "json" && opts.package.endsWith(".examples@local")) {
        // jsonb sorts keys by length — put resourceType, id, meta back on top for the editor
        edit = { project: opts.project, file: opts.file, json: JSON.stringify({ resourceType: r.resourceType, id: r.id, meta: r.meta, ...r }, null, 2) };
    } else {
        const code = tab === "json" ? JSON.stringify(r, null, 2) : Bun.YAML.stringify(r, null, 2);
        source = { lang: tab, html: await ctx.fns.markdown.highlight({ code, lang: tab }) };
    }
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: opts.project, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }) },
            { label: opts.package, href: pkgHref }, { label: "Examples", href: listHref }, { label: e.file }],
        title: e.title || e.id || e.file,
        meta: `${e.resourceType}${e.id ? ` · ${e.id}` : ""}${e.resourceType === "Bundle" ? ` · ${(r.entry ?? []).length} entries` : ""} · ${e.file}`,
        search: { project: opts.project, placeholder: "Search canonicals…" },
        links: ctx.fns.fhirStudio.navLinks({ project: opts.project, active: "examples" }),
        tab, tabs: tabIds.map(([id, label]) => ({ id, label, href: self({ tab: id }) })),
        chips, actions, toc, tree, narrative, source, issues, edit,
        status: e.errors === null ? "" : e.errors ? `${e.errors} error${e.errors === 1 ? "" : "s"}${e.warnings ? ` · ${e.warnings} warning${e.warnings === 1 ? "" : "s"}` : ""}` : `valid${e.warnings ? ` · ${e.warnings} warning${e.warnings === 1 ? "" : "s"}` : ""}`,
        statusKind: e.errors === null ? "" : e.errors ? "errors" : "valid",
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.exampleDraw(model);
}

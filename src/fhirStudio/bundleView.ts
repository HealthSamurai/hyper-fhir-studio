/**
 * Shows a FHIR Bundle file on the canvas: patient header, reference graph, timeline, clinical summary with trends,
 * resource list and a side panel for the selected resource
 *
 * Server-rendered SVG and HTML, no client libraries. Clicking a node, an event or a row selects that resource
 * (opts.focus): its neighbours stay bright, the rest fades, and the side panel shows its references in and out and
 * its JSON. Tabs: summary, graph, timeline, resources, json.
 * @view
 * @param opts.path Bundle JSON file (absolute or workspace-relative)
 * @param opts.tab summary, graph, timeline, resources, json or yaml @default "summary"
 * @param opts.fmt Format of the resource in the drawer: json or yaml @default "json"
 * @param opts.focus fullUrl of the selected resource
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { path: string; tab?: string; focus?: string; fmt?: string; onlyModel?: boolean }): Promise<any> {
    const tabs = [["summary", "Summary"], ["graph", "Graph"], ["timeline", "Timeline"], ["resources", "Resources"], ["json", "JSON"], ["yaml", "YAML"]];
    const tab = tabs.some(t => t[0] === opts.tab) ? opts.tab! : "summary";
    const m = await ctx.fns.fhirStudio.bundleModel({ path: opts.path, focus: opts.focus });
    const fmt = opts.fmt === "yaml" ? "yaml" : "json";
    const href = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.bundleView", params: Object.fromEntries(Object.entries({ path: opts.path, tab, focus: opts.focus, fmt: fmt === "yaml" ? "yaml" : undefined, ...p }).filter(([, v]) => v)) });
    const src = async (code: string, lang: string) => String(await ctx.fns.markdown.highlight({ code, lang }).catch(() => ctx.fns.w.escape({ text: code })));
    const sel = (key: string) => href({ focus: key === opts.focus ? undefined : key });
    const name = String(opts.path).split("/").pop()!;
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: "Bundles" }, { label: name }],
        title: m.title, meta: m.meta, bundleMeta: m.bundleMeta, types: m.types,
        tab, tabs: tabs.map(([id, label]) => ({ id: id!, label: label!, href: href({ tab: id }) })),
        graph: tab === "graph" ? { ...m.graph, nodes: m.graph.nodes.map((n: any) => ({ ...n, href: sel(n.key) })) } : null,
        timeline: tab === "timeline" || tab === "summary" ? { ...m.timeline, events: m.timeline.events.map((e: any) => ({ ...e, href: sel(e.key) })) } : null,
        trends: tab === "summary" ? m.trends.map((t: any) => ({ ...t, points: t.points.map((p: any) => ({ ...p, href: sel(p.key) })) })) : [],
        sections: tab === "summary" ? m.sections.map((s: any) => ({ ...s, rows: s.rows.map((r: any) => ({ ...r, href: sel(r.key), on: r.key === m.focus })) })) : [],
        resources: tab === "resources" ? m.resources.map((r: any) => ({ ...r, href: sel(r.key), on: r.key === m.focus })) : [],
        json: tab === "json" ? await src(await Bun.file(m.file).text(), "json") : tab === "yaml" ? await src(Bun.YAML.stringify(await Bun.file(m.file).json(), null, 2), "yaml") : "",
        focused: m.focused ? { ...m.focused, fmt, fmtHref: { json: href({ fmt: undefined }), yaml: href({ fmt: "yaml" }) }, json: fmt === "json" ? await src(m.focused.json, "json") : await src(Bun.YAML.stringify(JSON.parse(m.focused.json), null, 2), "yaml"), close: href({ focus: undefined }), out: m.focused.out.map((x: any) => ({ ...x, href: sel(x.key) })), in: m.focused.in.map((x: any) => ({ ...x, href: sel(x.key) })) } : null,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.bundleDraw(model);
}

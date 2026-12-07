/**
 * Draws the Bundle page from its model (pure): header with patient and resource-type chips, tabs, and the open view —
 * summary (clinical cards, trend sparklines, compact timeline), reference graph (columns by kind, curved edges),
 * timeline (swim lanes by resource type), resource list, JSON — plus a drawer over the page with the selected resource
 * @param opts.crumbs Breadcrumbs
 * @param opts.title Patient name or bundle title
 * @param opts.meta Patient facts
 * @param opts.bundleMeta Bundle facts
 * @param opts.types Resource type counts (chips on the Summary tab)
 * @param opts.tab Open tab
 * @param opts.tabs Tabs with hrefs
 * @param opts.graph Graph layout with hrefs, null unless the graph tab is open
 * @param opts.timeline Timeline layout with hrefs
 * @param opts.trends Sparklines of repeated numeric observations
 * @param opts.sections Clinical cards
 * @param opts.resources Resource rows
 * @param opts.json Highlighted bundle JSON
 * @param opts.focused Selected resource panel, or null
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>; title: string; meta: string; bundleMeta: string; types: Array<{ type: string; n: number }>;
    tab: string; tabs: Array<{ id: string; label: string; href: string }>;
    graph: any; timeline: any; trends: any[]; sections: any[]; resources: any[]; json: string; focused: any;
}): string {
    const esc = (t: unknown) => ctx.fns.w.escape({ text: String(t ?? "") });
    const go = (h: string) => `href="${esc(h)}" data-canvas-open="replace"`;
    const COLOR: Record<string, string> = { patient: "#7c4dbd", encounter: "#1e71d9", problem: "#c2410c", event: "#0f766e", result: "#a16207", actor: "#64748b" };
    const KIND: Record<string, string> = { Patient: "patient", Encounter: "encounter", Condition: "problem", AllergyIntolerance: "problem", CarePlan: "problem", Observation: "result", DiagnosticReport: "result", QuestionnaireResponse: "result" };
    const col = (kindOrType: string) => COLOR[kindOrType] ?? COLOR[KIND[kindOrType] ?? "event"] ?? "#0f766e";
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: [] });
    const avatar = `<div class="bv-av">${esc(opts.title.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join(""))}</div>`;
    const chips = `<div class="bv-chips">${opts.types.map(t => `<span class="bv-chip"><i style="background:${col(t.type)}"></i>${esc(t.type)} <b>${t.n}</b></span>`).join("")}</div>`;
    const hero = `<div class="bv-hero">${avatar}<div><h1>${esc(opts.title)}</h1><div class="fp-muted">${esc(opts.meta)}</div><div class="fp-xs fp-muted">${esc(opts.bundleMeta)}</div></div></div>`;
    const tabs = ctx.fns.fhirStudio.headDraw({ crumbs: [], title: "", meta: "", links: [], tabs: opts.tabs, active: opts.tab, tabStyle: "tertiary" });
    const timelineSvg = (T: any, compact: boolean) => {
        const h = T.height;
        return `<svg class="bv-svg" viewBox="0 0 ${T.width} ${h}" width="100%" role="img" aria-label="Timeline">`
            + T.ticks.map((t: any) => `<line x1="${t.x}" y1="20" x2="${t.x}" y2="${h - 6}" class="bv-grid"/><text x="${t.x}" y="14" class="bv-tick">${esc(t.label)}</text>`).join("")
            + T.lanes.map((l: any) => `<text x="8" y="${l.y + 4}" class="bv-lane">${esc(l.label)}</text><line x1="140" y1="${l.y}" x2="${T.width - 10}" y2="${l.y}" class="bv-laneline"/>`).join("")
            + (T.before ? `<text x="146" y="${h - 4}" class="bv-tick" text-anchor="start">◂ ${esc(T.before)}</text>` : "")
            + T.events.map((e: any) => `<a ${go(e.href)}><g class="bv-ev${e.on ? " on" : ""}${e.early ? " early" : ""}"><title>${esc(e.date + " · " + e.type + " · " + e.label)}</title><circle cx="${e.x}" cy="${e.y}" r="${(e.n > 1 ? 8 : 6) + (e.on ? 2 : 0)}" fill="${col(e.type)}"/>${e.n > 1 ? `<text x="${e.x}" y="${e.y + 3.5}" class="bv-evn">${e.n}</text>` : ""}${compact || !e.showLabel ? "" : `<text x="${e.x + 10}" y="${e.y - 9}" class="bv-evl">${esc(e.short)}</text>`}</g></a>`).join("")
            + `</svg>`;
    };
    let body = "";
    if (opts.tab === "summary") {
        const cards = opts.sections.map(s => `<section class="bv-card"><h3>${esc(s.title)} <span>${s.rows.length}</span></h3><ul>${s.rows.map((r: any) => `<li${r.on ? ' class="on"' : ""}><a ${go(r.href)}>${esc(r.main)}</a>${r.sub ? `<div>${esc(r.sub)}</div>` : ""}</li>`).join("")}</ul></section>`).join("");
        const trends = opts.trends.length ? `<section class="bv-card bv-trends"><h3>Trends <span>${opts.trends.length}</span></h3>${opts.trends.map(t => {
            const pts = t.points.map((p: any) => `${p.x},${p.y}`).join(" ");
            const delta = t.last - t.first, arrow = delta < 0 ? "↓" : delta > 0 ? "↑" : "→";
            return `<div class="bv-trend"><div><b>${esc(t.name)}</b><div class="fp-xs fp-muted">${esc(t.last)}${t.unit ? " " + esc(t.unit) : ""} <span class="bv-delta">${arrow} ${esc(Math.abs(Math.round(delta * 10) / 10))}</span></div></div>`
                + `<svg viewBox="0 0 240 70" width="240" height="70" aria-label="${esc(t.name)} trend"><polyline points="${pts}" class="bv-spark"/>${t.points.map((p: any) => `<a ${go(p.href)}><circle cx="${p.x}" cy="${p.y}" r="4" class="bv-dot"><title>${esc(p.date + ": " + p.v)}</title></circle></a><text x="${p.x}" y="${p.y - 8}" class="bv-pv">${esc(p.v)}</text>`).join("")}</svg></div>`;
        }).join("")}</section>` : "";
        body = `${chips}<div class="bv-grid2">${trends}${cards}</div>${opts.timeline?.events.length ? `<section class="bv-card bv-wide"><h3>Timeline</h3>${timelineSvg(opts.timeline, true)}</section>` : ""}`;
    } else if (opts.tab === "graph" && opts.graph) {
        const G = opts.graph;
        body = `<div class="bv-note fp-xs fp-muted">Columns by kind, top to bottom by date. ${G.hiddenSubjectEdges} subject/patient links are hidden — select a resource to see all of its links.</div>`
            + `<svg class="bv-svg" viewBox="0 0 ${G.width} ${G.height}" width="${G.width}" role="img" aria-label="Reference graph"><defs><marker id="bv-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="bv-arrowhead"/></marker></defs>`
            + G.columns.map((c: any) => `<text x="${c.x}" y="30" class="bv-colh">${esc(c.label)}</text>`).join("")
            + G.edges.map((e: any) => `<path d="${e.d}" class="bv-edge${e.hot ? " hot" : ""}${e.dim ? " dim" : ""}" marker-end="url(#bv-arrow)"><title>${esc(e.path)}</title></path>`).join("")
            + G.nodes.map((n: any) => `<a ${go(n.href)}><g class="bv-node${n.on ? " on" : ""}${n.dim ? " dim" : ""}"><title>${esc(n.type + " · " + n.label + (n.date ? " · " + n.date : ""))}</title><rect class="bv-box" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8"/><rect x="${n.x}" y="${n.y}" width="4" height="${n.h}" rx="2" fill="${COLOR[n.kind]}"/><text x="${n.x + 12}" y="${n.y + 14}" class="bv-nt">${esc(n.type)}${n.date ? " · " + esc(n.date) : ""}</text><text x="${n.x + 12}" y="${n.y + 27}" class="bv-nl">${esc(n.label.length > 28 ? n.label.slice(0, 27) + "…" : n.label)}</text></g></a>`).join("")
            + `</svg>`;
    } else if (opts.tab === "timeline" && opts.timeline) {
        body = `<section class="bv-card bv-wide">${timelineSvg(opts.timeline, false)}</section>`;
    } else if (opts.tab === "resources") {
        body = `<ul class="fp-rlist bv-list">${opts.resources.map(r => `<li${r.on ? ' class="on"' : ""}><i class="bv-dotk" style="background:${COLOR[r.kind]}"></i><span class="fp-rn"><a ${go(r.href)}>${esc(r.label)}</a></span><span class="fp-rd"><span class="fp-rs">${esc(r.type)}${r.date ? " · " + esc(r.date) : ""}</span><span class="fp-rdesc">${esc(r.status)}</span></span><span class="fp-rt">${r.refs} refs</span></li>`).join("")}</ul>`;
    } else if (opts.tab === "json" || opts.tab === "yaml") {
        body = `<div class="fp-src">${opts.json}</div>`;
    }
    const F = opts.focused;
    const panel = F ? `<a class="bv-scrim" ${go(F.close)} aria-label="Close details"></a><aside class="bv-panel" role="dialog" aria-label="${esc(F.type + " details")}"><header><div><div class="fp-xs fp-muted">${esc(F.type)}${F.date ? " · " + esc(F.date) : ""}${F.status ? " · " + esc(F.status) : ""}</div><b>${esc(F.label)}</b></div><a class="bv-x" ${go(F.close)} title="Close">✕</a></header>`
        + `<h4>References out · ${F.out.length}</h4>${F.out.map((x: any) => `<a class="bv-link" ${go(x.href)}><span class="fp-mono">${esc(x.path)}</span> → ${esc(x.type)} · ${esc(x.label)}</a>`).join("") || `<div class="fp-xs fp-muted">none</div>`}`
        + `<h4>Referenced by · ${F.in.length}</h4>${F.in.map((x: any) => `<a class="bv-link" ${go(x.href)}>${esc(x.type)} · ${esc(x.label)} <span class="fp-mono">.${esc(x.path)}</span></a>`).join("") || `<div class="fp-xs fp-muted">none</div>`}`
        + `<h4 class="bv-fmt">${["json", "yaml"].map(f => `<a ${go(F.fmtHref[f])}${F.fmt === f ? ' class="on" aria-current="true"' : ""}>${f.toUpperCase()}</a>`).join("")}</h4><div class="fp-src bv-json">${F.json}</div></aside>` : "";
    return `<section class="fhir-studio bv">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="bv-top">${hero}</div>${tabs}<div class="bv-main"><div class="bv-body">${body}</div>${panel}</div></section>`;
}

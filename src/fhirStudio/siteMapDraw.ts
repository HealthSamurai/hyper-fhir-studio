/**
 * Draws the site map: dataset concepts as rows, one column per scenario with its rule in words, in the site frame
 *
 * Pure. Groups are bold with their children indented; each data element shows its kind of data and first examples;
 * each scenario cell shows the rule (must, required, if known, only if, may, never, calculated) coloured by strictness,
 * plus "· several" when the item repeats; an empty cell means the scenario leaves the concept out. Row titles open the
 * concept page, column heads open the scenario's Rules. A filter box narrows rows; counts sit above the grid.
 * @param opts.project Project name
 * @param opts.empty True when the project has no site pages yet
 * @param opts.title Site title
 * @param opts.q Current filter text
 * @param opts.frame Site frame parts from siteView: siteTitle, homeHref, back, nav, views
 * @param opts.stats Counts above the grid (label, value, optional link)
 * @param opts.other Links to the home page and other non-concept pages
 * @param opts.scenarios Column heads: scenario title, link to its rules, number of items
 * @param opts.rows Concept rows: key, title, depth, group flag, kind, examples, link and one cell per scenario
 * @param opts.formAction Address of this view for the filter form
 * @param opts.siteHref Link to the site home page
 */
export default function (ctx: Context, _session: Session | null, opts: {
    project: string; empty: boolean; title: string; q: string;
    frame: { siteTitle: string; homeHref: string; back: { label: string; href: string }; nav: Array<{ label: string; href: string; depth: number; active: boolean; kind: string }>; views: Array<{ label: string; href: string; active: boolean; count?: string }> };
    stats: Array<{ label: string; value: string; href?: string }>; other: Array<{ title: string; href: string }>;
    scenarios: Array<{ title: string; href: string; count: number }>;
    rows: Array<{ key: string; title: string; depth: number; group: boolean; kind: string; examples: string; href: string; cells: Array<{ text: string; conf: string; repeats: boolean }> }>;
    formAction: string; siteHref: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const o = opts;
    const css = `<style>
.fhir-studio .sm-h1{margin:0 0 4px;font-size:24px;line-height:32px;font-weight:600}
.fhir-studio .sm-stats{display:flex;gap:22px;margin:4px 0 16px;font-size:13px;color:var(--fp-text2)}
.fhir-studio .sm-stats b{font-size:18px;color:var(--fp-text);margin-right:4px;font-weight:600}
.fhir-studio .sm-filter{display:flex;gap:8px;margin:0 0 12px}
.fhir-studio .sm-filter input[type=search]{width:320px;height:30px;padding:0 10px;border:1px solid var(--fp-border2);border-radius:6px;font:inherit;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .sm-grid{border-collapse:separate;border-spacing:0;font-size:13px;min-width:100%}
.fhir-studio .sm-grid th,.fhir-studio .sm-grid td{border-bottom:1px solid var(--fp-border);padding:6px 12px;text-align:left;vertical-align:middle}
.fhir-studio .sm-grid thead th{position:sticky;top:0;background:var(--fp-bg);z-index:1;font-weight:500;font-size:12px;color:var(--fp-text2);border-bottom:1px solid var(--fp-border2);vertical-align:bottom}
.fhir-studio .sm-grid thead th.sc{min-width:150px;max-width:220px;white-space:normal}
.fhir-studio .sm-grid thead th.sc a{color:var(--fp-text);font-weight:600}
.fhir-studio .sm-grid tr:hover td{background:var(--fp-hover)}
.fhir-studio .sm-grid tr.g td{background:var(--fp-bg2)}
.fhir-studio .sm-grid tr.g td.t a{font-weight:600;color:var(--fp-text)}
.fhir-studio .sm-grid td.t a{color:var(--fp-text)}
.fhir-studio .sm-grid td.k{color:var(--fp-text2);white-space:nowrap}
.fhir-studio .sm-grid td.e{color:var(--fp-text3);font-size:12px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhir-studio .sm-r{display:inline-block;font-size:11px;line-height:16px;padding:0 7px;border-radius:8px;white-space:nowrap}
.fhir-studio .sm-M{background:#fee2e2;color:#991b1b}.fhir-studio .sm-R{background:#ffedd5;color:#9a3412}.fhir-studio .sm-C{background:#ede9fe;color:#5b21b6}
.fhir-studio .sm-O{background:#e0f2fe;color:#075985}.fhir-studio .sm-NP{background:#f1f5f9;color:#64748b}.fhir-studio .sm-calc{background:#dbeafe;color:#1e40af}
.fhir-studio .sm-legend{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 0;font-size:12px;color:var(--fp-text3)}
</style>`;
    if (o.empty) return ctx.fns.fhirStudio.siteFrameDraw({ ...o.frame, crumbs: [], modes: [], main: `${css}<h1 class="sm-h1">No site yet</h1><p><a href="${esc(o.siteHref)}" data-canvas-open="replace">Open the site page</a> to import an example.</p>`, aside: "" });
    const stats = `<div class="sm-stats">${o.stats.map(s => s.href ? `<a href="${esc(s.href)}" data-canvas-open="replace"><b>${esc(s.value)}</b>${esc(s.label)}</a>` : `<span><b>${esc(s.value)}</b>${esc(s.label)}</span>`).join("")}</div>`;
    const filter = `<form class="sm-filter" method="get" action="${esc(o.formAction)}" hx-get="${esc(o.formAction)}" hx-target="closest .rpc-live" hx-swap="outerMorph" hx-trigger="submit, input changed delay:300ms from:find input[name=q]"><input type="hidden" name="project" value="${esc(o.project)}"><input type="search" name="q" value="${esc(o.q)}" placeholder="Filter concepts" autocomplete="off"></form>`;
    const head = `<thead><tr><th>Concept</th><th>Kind</th><th>Examples / choices</th>${o.scenarios.map(s => `<th class="sc"><a href="${esc(s.href)}" data-canvas-open="replace">${esc(s.title)}</a><div>${s.count} items</div></th>`).join("")}</tr></thead>`;
    const body = `<tbody>${o.rows.map(r => `<tr class="${r.group ? "g" : ""}"><td class="t"><a href="${esc(r.href)}" data-canvas-open="replace" style="padding-left:${r.depth * 16}px">${esc(r.title)}</a></td><td class="k">${esc(r.kind)}</td><td class="e">${esc(r.examples)}</td>${r.cells.map(c => `<td>${c.text ? `<span class="sm-r sm-${esc(c.conf)}">${esc(c.text)}${c.repeats ? " · several" : ""}</span>` : ""}</td>`).join("")}</tr>`).join("")}</tbody>`;
    const legend = `<div class="sm-legend">${[["M", "must"], ["R", "required / if known"], ["C", "only if"], ["O", "may"], ["NP", "never"], ["calc", "calculated"]].map(([c, w]) => `<span class="sm-r sm-${c}">${w}</span>`).join("")}<span>· empty = not in this scenario</span></div>`;
    const main = `${css}<h1 class="sm-h1">Map</h1>${stats}${filter}<div style="overflow:auto"><table class="sm-grid">${head}${body}</table></div>${legend}`;
    return ctx.fns.fhirStudio.siteFrameDraw({ ...o.frame, crumbs: [], modes: [], main, aside: "" });
}

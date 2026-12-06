/**
 * Draws one package page from its model, Aidbox IG-browser style
 *
 * Pure placement: breadcrumb bar, title block, brand tab strip (Info + one tab per resource group with counts), then
 * either the Info tab (General key/value rows, Dependencies with the installed version as a toned badge, Used by,
 * Resources by type table) or a resource list: search box (GET) and a compact one-line-per-resource list — type icon,
 * name linking to the resource view, muted description, short type tag — with a footer count line.
 * @param opts.nav Title, meta line and section links
 * @param opts.crumbs Breadcrumbs
 * @param opts.tab Id of the open tab
 * @param opts.tabs Tabs with hrefs and counts
 * @param opts.info Info tab content, null on a list tab
 * @param opts.list List tab content, null on the Info tab
 */
export default function (ctx: Context, _session: Session | null, opts: {
    nav: types.fhirStudio.Nav;
    crumbs: Array<{ label: string; href?: string }>;
    tab: string;
    tabs: Array<{ id: string; label: string; href: string; count?: number }>;
    info: null | {
        general: Array<{ key: string; value: string }>;
        deps: Array<{ name: string; wanted: string; installed: string; tone: types.w.Tone; href?: string }>;
        usedBy: Array<{ name: string; href: string }>;
        byType: Array<{ label: string; value: string }>;
    };
    list: null | {
        title: string; q: string; summary: string; columns: string[];
        rows: Array<{ group?: string; sub?: string; name: string; title?: string; url: string; fullUrl: string; href: string; description: string; icon: string; iconLabel: string; tag: string }>;
        empty: string;
        form: { action: string; hidden: Array<{ name: string; value: string }> };
    };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.nav.title, meta: opts.nav.meta, links: opts.nav.tabs, search: opts.nav.search, tabs: opts.tabs, active: opts.tab });
    const link = (label: string, href?: string) => href ? `<a href="${esc(href)}" data-canvas-open="replace">${esc(label)}</a>` : esc(label);
    const section = (title: string, body: string) => `<div class="fp-section"><h3>${esc(title)}</h3>${body}</div>`;
    let body = "";
    if (opts.info) {
        const i = opts.info;
        const general = section("General", `<div class="fp-kv">${i.general.map(g => `<div><span>${esc(g.key)}</span><span>${/^https?:\/\//.test(g.value) ? `<a href="${esc(g.value)}" target="_blank" rel="noopener">${esc(g.value)}</a>` : esc(g.value)}</span></div>`).join("")}</div>`);
        const tone = (t: string) => t === "success" ? "fp-success" : t === "warning" ? "fp-warning" : t === "danger" ? "fp-danger" : "";
        const deps = section("Dependencies", i.deps.length
            ? `<div class="fp-deps">${i.deps.map(d => `<div>${link(`${d.name}#${d.wanted}`, d.href)}${d.installed !== d.wanted ? ` <span class="fp-badge ${tone(d.tone)}">${esc(d.installed === "missing" ? "missing" : `installed ${d.installed}`)}</span>` : ""}</div>`).join("")}</div>`
            : `<span class="fp-muted">No dependencies.</span>`);
        const used = i.usedBy.length ? section("Used by", `<div class="fp-deps">${i.usedBy.map(u => `<div>${link(u.name, u.href)}</div>`).join("")}</div>`) : "";
        const types = section("Resources by type", `<div style="border:1px solid var(--fp-border);border-radius:8px;overflow:hidden;max-width:420px"><table class="fp-table"><thead><tr><th>Resource type</th><th class="fp-num">Count</th></tr></thead><tbody>${i.byType.map(t => `<tr><td>${esc(t.label)}</td><td class="fp-num">${esc(t.value)}</td></tr>`).join("") || `<tr><td class="fp-muted">No canonicals.</td><td></td></tr>`}</tbody></table></div>`);
        body = `<div class="fp-sections">${general}${deps}${used}${types}</div>`;
    } else if (opts.list) {
        const l = opts.list;
        const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
        const form = `<form class="fp-filter" method="get" action="${esc(l.form.action)}">`
            + l.form.hidden.map(h => `<input type="hidden" name="${esc(h.name)}" value="${esc(h.value)}">`).join("")
            + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter</span><input type="search" name="q" value="${esc(l.q)}" placeholder="Search ${esc(l.title)} by url or name" autocomplete="off"></label></form>`;
        const rowHtml = (r: typeof l.rows[number]) => `<li${r.sub ? ` class="fp-r2"` : ""} title="${esc([r.title, r.fullUrl || r.url].filter(Boolean).join("\n"))}"><span class="fp-rn">${r.href ? `<a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.name)}</a>` : esc(r.name)}</span><span class="fp-rd">${r.sub ? `<span class="fp-rs">${esc(r.sub)}</span>` : ""}<span class="fp-rdesc">${esc(r.description || "")}</span></span>${r.tag ? `<span class="fp-rt">${esc(r.tag)}</span>` : ""}</li>`;
        const groups: Array<{ name: string; rows: typeof l.rows }> = [];
        for (const r of l.rows) { const g = r.group ?? ""; if (groups.at(-1)?.name !== g) groups.push({ name: g, rows: [] }); groups.at(-1)!.rows.push(r); }
        const grouped = groups.some(g => g.name);
        const table = !l.rows.length ? `<div class="fp-empty">${esc(l.empty)}</div>`
            : !grouped ? `<ul class="fp-rlist">${l.rows.map(rowHtml).join("")}</ul>`
            : `<div class="fp-groups">${groups.map(g => `<details class="fp-gd"${l.q ? " open" : ""}><summary>${esc(g.name || "Other")} <span>${g.rows.length}</span></summary><ul class="fp-rlist">${g.rows.map(rowHtml).join("")}</ul></details>`).join("")}</div>`;
        body = form + table + `<div class="fp-footer">${esc(l.summary)}</div>`;
    }
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${body}</section>`;
}

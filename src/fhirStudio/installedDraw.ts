/**
 * Draws the installed-packages page from its model, Aidbox IG-browser style
 *
 * Pure placement: shared stylesheet, breadcrumb bar with section links, a sticky search box (GET form, hx swaps the
 * live page in place as you type) with the count line and an Install package button, an installing strip, and a compact package table with a sticky header — package (pin on requested,
 * name, description), version, FHIR, canonicals, top resource types. The whole row opens the package page.
 * @param opts.nav Header model (title, meta, tabs with hrefs)
 * @param opts.crumbs Breadcrumbs
 * @param opts.filter Filter form: action, hidden project, current q, count line, registry page href, specs installing now
 * @param opts.rows Package rows, every text final
 * @param opts.empty Text when there are no rows
 */
export default function (ctx: Context, _session: Session | null, opts: {
    nav: types.fhirStudio.Nav;
    crumbs: Array<{ label: string; href?: string }>;
    filter: { action: string; project: string; q: string; shown: string; installHref: string; installing: string };
    rows: Array<{ name: string; version: string; pinned: boolean; fhir: string; canonicals: string; description: string; types: string[]; href: string }>;
    empty: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.nav.tabs });
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const pin = `<svg class="fp-pin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Requested" role="img"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;
    const f = opts.filter;
    const form = `<form class="fp-toolbar" method="get" action="${esc(f.action)}" hx-get="${esc(f.action)}" hx-target="closest .rpc-live" hx-swap="outerMorph" hx-trigger="submit, input changed delay:300ms from:find input[name=q]">`
        + `<input type="hidden" name="project" value="${esc(f.project)}">`
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter packages</span><input type="search" name="q" value="${esc(f.q)}" placeholder="Search packages by name or description" autocomplete="off"></label>`
        + `<span class="fp-summary">${esc(f.shown)}</span>`
        + `<a class="fp-btn fp-primary" href="${esc(f.installHref)}" data-canvas-open="replace">+ Install package</a></form>`
        + (f.installing ? `<div class="fp-progress" role="status"><span class="fp-spin" aria-hidden="true"></span><span>Installing ${esc(f.installing)}… the table updates by itself when it is done.</span></div>` : "");
    const row = (r: (typeof opts.rows)[number]) => `<tr class="fp-row">`
        + `<td><a class="fp-stretch" href="${esc(r.href)}" data-canvas-open="replace"><span class="fp-pkg">${r.pinned ? pin : ""}<span class="fp-name">${esc(r.name)}</span></span></a>${r.description ? `<div class="fp-desc" title="${esc(r.description)}">${esc(r.description)}</div>` : ""}</td>`
        + `<td class="fp-nw fp-muted">${esc(r.version)}</td>`
        + `<td class="fp-nw">${esc(r.fhir)}</td>`
        + `<td class="fp-num">${esc(r.canonicals)}</td>`
        + `<td><div class="fp-tags">${r.types.map(t => `<span class="fp-tag">${esc(t)}</span>`).join("")}</div></td></tr>`;
    const table = opts.rows.length
        ? `<div class="fp-scroll"><table class="fp-table"><thead><tr><th>Package</th><th>Version</th><th>FHIR</th><th class="fp-num">Canonicals</th><th>Resource types</th></tr></thead><tbody>${opts.rows.map(row).join("")}</tbody></table></div>`
        : `<div class="fp-empty">${esc(opts.empty)}</div>`;
    return `<section id="fhir-studio-installed" class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${form}${table}</div></section>`;
}

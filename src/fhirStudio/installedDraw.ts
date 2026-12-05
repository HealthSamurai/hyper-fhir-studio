/**
 * Draws the installed-packages page from its model, get-ig.org style
 *
 * Pure placement: shared stylesheet, breadcrumb bar with section links, a sticky search box (GET form, hx swaps the
 * live page in place as you type) with the count line and an Install package button, an installing strip, and a
 * dependency tree like IntelliJ's Maven window: requested packages at the root, open, their dependencies nested under
 * a chevron (native <details>); each line is cube + package link, version, a one-line description (or a grey
 * note such as "shown above") and the number of canonical resources on the right.
 * @param opts.nav Header model (title, meta, tabs with hrefs)
 * @param opts.crumbs Breadcrumbs
 * @param opts.filter Filter form: action, hidden project, current q, count line, registry page href, specs installing now
 * @param opts.tree Package tree, every text final
 * @param opts.empty Text when there are no rows
 */
export default function (ctx: Context, _session: Session | null, opts: {
    nav: types.fhirStudio.Nav;
    crumbs: Array<{ label: string; href?: string }>;
    filter: { action: string; project: string; q: string; shown: string; installHref: string; installing: string };
    tree: types.fhirStudio.PkgNode[];
    empty: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.nav.tabs, search: opts.nav.search });
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const f = opts.filter;
    const form = `<form class="fp-toolbar" method="get" action="${esc(f.action)}" hx-get="${esc(f.action)}" hx-target="closest .rpc-live" hx-swap="outerMorph" hx-trigger="submit, input changed delay:300ms from:find input[name=q]">`
        + `<input type="hidden" name="project" value="${esc(f.project)}">`
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter packages</span><input type="search" name="q" value="${esc(f.q)}" placeholder="Search packages by name or description" autocomplete="off"></label>`
        + `<span class="fp-summary">${esc(f.shown)}</span>`
        + `<a class="fp-btn fp-primary" href="${esc(f.installHref)}" data-canvas-open="replace">+ Install package</a></form>`
        + (f.installing ? `<div class="fp-progress" role="status"><span class="fp-spin" aria-hidden="true"></span><span>Installing ${esc(f.installing)}… the table updates by itself when it is done.</span></div>` : "");
    const cube = `<svg class="gi-cube" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/></svg>`;
    const chevron = `<svg class="tr-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
    const line = (n: types.fhirStudio.PkgNode, depth: number) => `<span class="tr-line${n.note === "shown above" ? " tr-dup" : ""}" style="--d:${depth}">`
        + `<a class="tr-name" href="${esc(n.href)}" data-canvas-open="replace">${cube}<span>${esc(n.name)}</span></a>`
        + `<span class="tr-ver">${esc(n.version)}</span>`
        + (n.note ? `<span class="tr-note">${esc(n.note)}</span>` : `<span class="tr-desc" title="${esc(n.description)}">${esc(n.description)}</span>`)
        + `<span class="tr-count" title="canonical resources">${esc(n.canonicals)}</span></span>`;
    const item = (n: types.fhirStudio.PkgNode, depth: number): string => n.children.length
        ? `<li><details${depth === 0 ? " open" : ""}><summary>${chevron}${line(n, depth)}</summary><ul>${n.children.map(c => item(c, depth + 1)).join("")}</ul></details></li>`
        : `<li><div class="tr-leaf">${line(n, depth)}</div></li>`;
    const table = opts.tree.length
        ? `<ul class="tr">${opts.tree.map(n => item(n, 0)).join("")}</ul>`
        : `<div class="fp-empty">${esc(opts.empty)}</div>`;
    return `<section id="fhir-studio-installed" class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${form}${table}</div></section>`;
}

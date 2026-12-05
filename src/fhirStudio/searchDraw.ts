/**
 * Draws the canonical search page from its model, Aidbox IG-browser style
 *
 * Pure placement: breadcrumb bar with section links, a group tab strip with counts (links that move the canvas tab),
 * a sticky toolbar (search box, resource type and package selects; GET form, hx swaps the page in place), and a
 * compact zebra table (title over the short url linking to the resource view, type, version, package linking to the
 * package view).
 * @param opts.nav Header model (title, meta, tabs with hrefs)
 * @param opts.crumbs Breadcrumbs
 * @param opts.group Id of the open group tab, "" for All
 * @param opts.groups Group tabs with hrefs and counts
 * @param opts.form Form state and option lists, labels final
 * @param opts.summary Result line
 * @param opts.rows Result rows: title, url, type, version, package, with hrefs to the resource and package views
 */
export default function (ctx: Context, _session: Session | null, opts: {
    nav: types.fhirStudio.Nav;
    crumbs: Array<{ label: string; href?: string }>;
    group: string;
    groups: Array<{ id: string; label: string; count?: number; href: string }>;
    form: { action: string; project: string; q: string; group: string; resourceType: string; types: Array<{ value: string; label: string }>; package: string; packages: Array<{ value: string; label: string }> };
    summary: string;
    rows: Array<{ title: string; url: string; href: string; type: string; version: string; package: string; packageHref: string }>;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.nav.tabs, tabs: opts.groups.map(g => ({ ...g, id: g.id || "all" })), active: opts.group || "all" });
    const f = opts.form;
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const select = (name: string, label: string, value: string, options: Array<{ value: string; label: string }>) =>
        `<label><span class="fp-sr">${esc(label)}</span><select name="${esc(name)}">${options.map(o => `<option value="${esc(o.value)}"${o.value === value ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select></label>`;
    const form = `<form class="fp-toolbar" method="get" action="${esc(f.action)}" hx-get="${esc(f.action)}" hx-target="#fhir-studio-search" hx-select="#fhir-studio-search" hx-swap="outerHTML" hx-trigger="submit, change from:find select, input changed delay:300ms from:find input[name=q]">`
        + `<input type="hidden" name="project" value="${esc(f.project)}">` + (f.group ? `<input type="hidden" name="group" value="${esc(f.group)}">` : "")
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Search canonicals</span><input type="search" name="q" value="${esc(f.q)}" placeholder="patient, us core bp, blood pressure…" autocomplete="off" autofocus></label>`
        + select("resourceType", "Resource type", f.resourceType, f.types) + select("package", "Package", f.package, f.packages)
        + `<span class="fp-summary">${esc(opts.summary)}</span></form>`;
    const rows = opts.rows.map(r => `<tr><td style="white-space:normal"><div>${r.href ? `<a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.title)}</a>` : esc(r.title)}</div><div class="fp-mono fp-muted" style="font-size:11px;word-break:break-all">${esc(r.url)}</div></td><td class="fp-nw fp-muted">${esc(r.type)}</td><td class="fp-nw fp-muted">${esc(r.version)}</td><td class="fp-nw">${r.packageHref ? `<a href="${esc(r.packageHref)}" data-canvas-open="replace">${esc(r.package)}</a>` : esc(r.package)}</td></tr>`).join("");
    const table = rows ? `<div class="fp-scroll"><table class="fp-table fp-zebra"><thead><tr><th>Name / url</th><th>Type</th><th>Version</th><th>Package</th></tr></thead><tbody>${rows}</tbody></table></div>` : "";
    return `<section id="fhir-studio-search" class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${form}${table}</div></section>`;
}

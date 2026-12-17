/**
 * Draws the Examples page: breadcrumb bar, filter toolbar with the count, grouped example list
 *
 * Pure: the model from fhirStudio.examplesView. Filter types-as-you-go with htmx (same toolbar as other list pages).
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links (fhirStudio.navLinks)
 * @param opts.filter Toolbar action and hidden fields
 * @param opts.q Filter text
 * @param opts.summary Count line
 * @param opts.groups Example groups (fhirStudio.examplesGroup)
 * @param opts.empty Empty-state sentence
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    filter: { action: string; hidden: Array<{ name: string; value: string }> };
    q: string; summary: string;
    groups: Array<{ label: string; rows: Array<{ title: string; file: string; note: string; pkg: string; href: string; status?: string; statusText?: string }> }>;
    empty: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.links });
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const toolbar = `<form class="fp-toolbar" method="get" action="${esc(opts.filter.action)}" hx-get="${esc(opts.filter.action)}" hx-target="closest section.fhir-studio" hx-select="section.fhir-studio" hx-swap="outerHTML" hx-trigger="submit, input changed delay:300ms from:find input[name=q]">`
        + opts.filter.hidden.map(h => `<input type="hidden" name="${esc(h.name)}" value="${esc(h.value)}">`).join("")
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter examples</span><input type="search" name="q" value="${esc(opts.q)}" placeholder="Search examples by file, id or title" autocomplete="off"></label>`
        + `<span class="fp-summary">${esc(opts.summary)}</span></form>`;
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${toolbar}${ctx.fns.fhirStudio.examplesListDraw({ groups: opts.groups, empty: opts.empty })}</div></section>`;
}

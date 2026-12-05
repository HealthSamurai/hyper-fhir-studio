/**
 * Draws the shared header of fhir-studio pages, Aidbox IG-browser style
 *
 * A breadcrumb bar (FHIR packages / package / resource, slash separators, the last crumb in primary text) with the
 * section links on the right, an optional title block (semibold title, secondary meta line) and an optional tab strip
 * whose tabs are links that move the canvas tab in place. Brand tabs (orange underline) for package pages, tertiary
 * tabs (grey strip, dark underline) for the Differential/Snapshot/JSON switch of a resource.
 * @param opts.crumbs Breadcrumbs; the last one usually has no href
 * @param opts.title Page title; empty string hides the title block
 * @param opts.meta Quiet line under the title
 * @param opts.links Section links (Installed, Search canonicals) with hrefs
 * @param opts.tabs Tab strip items with hrefs and optional counts
 * @param opts.active Id of the open tab
 * @param opts.tabStyle brand or tertiary @default "brand"
 * @param opts.search Global canonical search box in the bar: project, optional package scope, placeholder; typing fills a
 *   dropdown from fhirStudio.quickSearch, Enter opens fhirStudio.searchView in place
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    title: string;
    meta: string;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    tabs?: Array<{ id: string; label: string; href: string; count?: number }>;
    active?: string;
    tabStyle?: "brand" | "tertiary";
    search?: { project: string; package?: string; placeholder: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const last = opts.crumbs.length - 1;
    const crumbs = opts.crumbs.map((c, i) => (i ? `<span class="fp-sep">/</span>` : "")
        + (c.href && i < last ? `<a href="${esc(c.href)}" data-canvas-open="replace">${esc(c.label)}</a>` : `<span class="${i === last ? "fp-cur" : "fp-c"}">${esc(c.label)}</span>`)).join("");
    const links = opts.links.map(t => `<a href="${esc(t.href)}" data-canvas-open="replace"${t.active ? ' class="fp-on"' : ""}>${esc(t.label)}</a>`).join("");
    const s = opts.search;
    const icon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const search = !s ? "" : `<form class="fp-qs" method="get" action="/rpc/fhirStudio.searchView" hx-get="/rpc/fhirStudio.searchView" hx-target="closest section.fhir-studio" hx-select="section.fhir-studio" hx-swap="outerHTML" role="search">`
        + `<input type="hidden" name="project" value="${esc(s.project)}">` + (s.package ? `<input type="hidden" name="package" value="${esc(s.package)}">` : "")
        + `<label class="fp-qs-box">${icon}<span class="fp-sr">Search canonicals</span><input type="search" name="q" placeholder="${esc(s.placeholder)}" autocomplete="off" hx-get="/rpc/fhirStudio.quickSearch" hx-include="closest form" hx-trigger="input changed delay:200ms, search" hx-target="next .fp-qs-drop" hx-swap="innerHTML"></label>`
        + `<div class="fp-qs-drop"></div></form>`;
    const bar = !opts.crumbs.length && !opts.links.length ? "" : `<div class="fp-bar"><nav class="fp-crumbs" aria-label="Breadcrumb">${crumbs}</nav>${search}<nav class="fp-links">${links}</nav></div>`;
    const title = opts.title ? `<div class="fp-title"><h1>${esc(opts.title)}</h1>${opts.meta ? `<div>${esc(opts.meta)}</div>` : ""}</div>` : "";
    const tabs = opts.tabs?.length ? `<nav class="fp-tabs${opts.tabStyle === "tertiary" ? " fp-tert" : ""}" aria-label="Tabs">${opts.tabs.map(t => `<a href="${esc(t.href)}" data-canvas-open="replace"${t.id === opts.active ? ' aria-current="page"' : ""}>${esc(t.label)}${t.count !== undefined ? `<span class="fp-count">${t.count}</span>` : ""}</a>`).join("")}</nav>` : "";
    return `<header>${bar}${title}${tabs}</header>`;
}

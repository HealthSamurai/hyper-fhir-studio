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
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    title: string;
    meta: string;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    tabs?: Array<{ id: string; label: string; href: string; count?: number }>;
    active?: string;
    tabStyle?: "brand" | "tertiary";
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const last = opts.crumbs.length - 1;
    const crumbs = opts.crumbs.map((c, i) => (i ? `<span class="fp-sep">/</span>` : "")
        + (c.href && i < last ? `<a href="${esc(c.href)}" data-canvas-open="replace">${esc(c.label)}</a>` : `<span class="${i === last ? "fp-cur" : "fp-c"}">${esc(c.label)}</span>`)).join("");
    const links = opts.links.map(t => `<a href="${esc(t.href)}" data-canvas-open="replace"${t.active ? ' class="fp-on"' : ""}>${esc(t.label)}</a>`).join("");
    const bar = !opts.crumbs.length && !opts.links.length ? "" : `<div class="fp-bar"><nav class="fp-crumbs" aria-label="Breadcrumb">${crumbs}</nav><nav class="fp-links">${links}</nav></div>`;
    const title = opts.title ? `<div class="fp-title"><h1>${esc(opts.title)}</h1>${opts.meta ? `<div>${esc(opts.meta)}</div>` : ""}</div>` : "";
    const tabs = opts.tabs?.length ? `<nav class="fp-tabs${opts.tabStyle === "tertiary" ? " fp-tert" : ""}" aria-label="Tabs">${opts.tabs.map(t => `<a href="${esc(t.href)}" data-canvas-open="replace"${t.id === opts.active ? ' aria-current="page"' : ""}>${esc(t.label)}${t.count !== undefined ? `<span class="fp-count">${t.count}</span>` : ""}</a>`).join("")}</nav>` : "";
    return `<header>${bar}${title}${tabs}</header>`;
}

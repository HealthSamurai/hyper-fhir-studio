/**
 * Draws the terminology search page from its model
 *
 * Pure placement: fhir-studio header, a strip of code-system chips plus a form for any other system url, then the
 * code table (txTableDraw) when a system is picked.
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links
 * @param opts.title Title
 * @param opts.meta Quiet line
 * @param opts.systems Code system chips with hrefs
 * @param opts.other Form for another system url: action, project, current value
 * @param opts.table txTableDraw model, or null
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    title: string; meta: string;
    systems: Array<{ label: string; url: string; href: string; active: boolean }>;
    other: { action: string; project: string; system: string };
    table: any;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links });
    const chips = `<nav class="fp-tx-sys" aria-label="Code systems">${opts.systems.map(s => `<a href="${esc(s.href)}" data-canvas-open="replace" title="${esc(s.url)}"${s.active ? ' class="fp-on" aria-current="page"' : ""}>${esc(s.label)}</a>`).join("")}`
        + `<form method="get" action="${esc(opts.other.action)}" class="fp-tx-other">${opts.other.project ? `<input type="hidden" name="project" value="${esc(opts.other.project)}">` : ""}<input name="system" value="${esc(opts.other.system)}" placeholder="other system url…" aria-label="Code system url"></form></nav>`;
    const table = opts.table ? ctx.fns.fhirStudio.txTableDraw(opts.table) : "";
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${chips}<div class="fp-body">${table}</div></section>`;
}

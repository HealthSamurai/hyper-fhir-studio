/**
 * Draws the quick canonical search dropdown
 *
 * Pure placement: a list of hits (type chip, title, short url and package), each a link that moves the canvas tab,
 * an empty line when there are none, and footer links to the full search page.
 * @param opts.hits Hits with labels final and hrefs to the resource view
 * @param opts.empty Line shown when there are no hits
 * @param opts.more Footer links to the full search
 */
export default function (ctx: Context, _session: Session | null, opts: {
    hits: Array<{ type: string; title: string; url: string; package: string; href: string }>;
    empty: string;
    more: Array<{ label: string; href: string }>;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const hits = opts.hits.map(h => `<a class="fp-qs-hit" href="${esc(h.href)}" data-canvas-open="replace"><span class="fp-chip">${esc(h.type)}</span><span class="fp-qs-t">${esc(h.title)}</span><span class="fp-qs-u">${esc(h.url)}</span><span class="fp-qs-p">${esc(h.package)}</span></a>`).join("");
    const more = opts.more.map(m => `<a href="${esc(m.href)}" data-canvas-open="replace">${esc(m.label)}</a>`).join("");
    return `<div class="fp-qs-list">${hits || `<div class="fp-qs-empty">${esc(opts.empty)}</div>`}</div><div class="fp-qs-more">${more}</div>`;
}

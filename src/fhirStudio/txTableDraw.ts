/**
 * Draws a terminology-server code list: search form, summary line, code table and pager
 *
 * Pure placement. Used by the Server tab of a ValueSet/CodeSystem page and by the terminology search page. Codes link
 * to their $lookup card (fhirStudio.txCodeView) and move the canvas tab in place.
 * @param opts.form GET form: action, hidden fields, current q and placeholder
 * @param opts.summary Summary line, final text (count, server, time)
 * @param opts.notes Quiet lines under the form (used code systems, how the value set was sent)
 * @param opts.error Error text from the server; replaces the table
 * @param opts.showSystem Show the System column
 * @param opts.rows Codes, depth for hierarchical expansions
 * @param opts.prevHref Previous page link
 * @param opts.nextHref Next page link
 * @param opts.page Pager text, e.g. "51–100 of 1192"
 */
export default function (ctx: Context, _session: Session | null, opts: {
    form: { action: string; hidden: Array<{ name: string; value: string }>; q: string; placeholder: string };
    summary: string;
    notes: string[];
    error: string;
    showSystem: boolean;
    rows: Array<{ code: string; display: string; system: string; href: string; depth: number; inactive: boolean; abstract: boolean }>;
    prevHref?: string;
    nextHref?: string;
    page: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const F = opts.form;
    const form = `<form class="fp-filter" method="get" action="${esc(F.action)}">` + F.hidden.map(h => `<input type="hidden" name="${esc(h.name)}" value="${esc(h.value)}">`).join("")
        + `<label class="fp-search">${icon}<span class="fp-sr">Search</span><input type="search" name="q" value="${esc(F.q)}" placeholder="${esc(F.placeholder)}" autocomplete="off"></label><span class="fp-summary">${esc(opts.summary)}</span></form>`;
    const notes = opts.notes.length ? `<div class="fp-pad fp-xs fp-muted">${opts.notes.map(esc).join("<br>")}</div>` : "";
    if (opts.error) return form + notes + `<div class="fp-tx-err" role="alert">${esc(opts.error)}</div>`;
    const rows = opts.rows.map(r => `<tr${r.inactive ? ' class="fp-tx-inactive"' : ""}><td class="fp-mono" style="white-space:nowrap;padding-left:${28 + r.depth * 16}px"><a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.code)}</a></td>`
        + `<td>${esc(r.display)}${r.abstract ? ` <span class="fp-pill">abstract</span>` : ""}${r.inactive ? ` <span class="fp-pill">inactive</span>` : ""}</td>`
        + (opts.showSystem ? `<td class="fp-xs fp-muted">${esc(r.system)}</td>` : "") + `</tr>`).join("");
    const table = rows ? `<table class="fp-table fp-zebra"><thead><tr><th style="padding-left:28px">Code</th><th>Display</th>${opts.showSystem ? "<th>System</th>" : ""}</tr></thead><tbody>${rows}</tbody></table>` : `<div class="fp-empty">No codes.</div>`;
    const pager = `<div class="fp-footer">${opts.prevHref ? `<a href="${esc(opts.prevHref)}" data-canvas-open="replace">← Prev</a>` : ""} ${esc(opts.page)} ${opts.nextHref ? `<a href="${esc(opts.nextHref)}" data-canvas-open="replace">Next →</a>` : ""}</div>`;
    return form + notes + table + pager;
}

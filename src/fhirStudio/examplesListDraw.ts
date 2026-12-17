/**
 * Draws a list of example instances grouped by resource type — one row per example (DESIGN.md "Lists")
 *
 * Pure. Shared by fhirStudio.examplesView (the Examples page) and the Examples tab of fhirStudio.resourceView. Row:
 * title link (opens fhirStudio.exampleView) · file name in mono · what a Bundle contains · check status (valid / N errors)
 * · package tag on the right.
 * @param opts.groups Groups by resource type: label and rows
 * @param opts.empty Sentence shown when there are no rows
 */
export default function (ctx: Context, _session: Session | null, opts: {
    groups: Array<{ label: string; rows: Array<{ title: string; file: string; note: string; pkg: string; href: string; status?: string; statusText?: string }> }>;
    empty: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const shown = opts.groups.filter(g => g.rows.length);
    if (!shown.length) return `<div class="fp-empty">${esc(opts.empty)}</div>`;
    const row = (r: typeof shown[number]["rows"][number]) => `<li class="fp-r2" title="${esc(r.file)}">`
        + `<span class="fp-rn"><a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.title)}</a></span>`
        + `<span class="fp-rd"><span class="fp-rs">${esc(r.file)}</span><span class="fp-rdesc">${esc(r.note)}</span></span>`
        + (r.statusText ? `<span class="fp-ex-st fp-ex-st-${esc(r.status ?? "")}">${esc(r.statusText)}</span>` : "")
        + `<span class="fp-rt">${esc(r.pkg)}</span></li>`;
    return `<div class="fp-groups">${shown.map(g => `<details class="fp-gd" open><summary>${esc(g.label)} <span>${g.rows.length}</span></summary><ul class="fp-rlist">${g.rows.map(row).join("")}</ul></details>`).join("")}</div>`;
}

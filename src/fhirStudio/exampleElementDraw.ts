/**
 * Draws the element drawer of the example tree: field path, where the definition comes from, short, card, types,
 * binding, flags, definition, comment and why it exists
 *
 * Pure: the model from fhirStudio.exampleElementView. Same drawer sections (fp-dsec) as the profile page.
 * @param opts.name Field name as shown in the tree
 * @param opts.path Element path in the instance
 * @param opts.closeHref Link that empties the drawer
 * @param opts.found Element definition, null when none matched; slices = matched slice names along the path
 */
export default function (ctx: Context, _session: Session | null, opts: {
    name: string; path: string; closeHref: string;
    found: null | { id: string; via: string; slices?: string[]; sdName: string; sdHref: string; short: string; card: string; types: string[]; flags: string[];
        binding: null | { strength: string; label: string; href?: string }; definitionHtml: string; commentHtml: string; requirementsHtml: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const sec = (title: string, inner: string) => inner ? `<section class="fp-dsec"><h4>${esc(title)}</h4>${inner}</section>` : "";
    const F = opts.found;
    const head = `<header class="fp-dr-h"><div><div class="fp-dr-path">${esc(opts.path)}</div>`
        + `<div class="fp-dr-from">${F ? `${esc(F.via)} · <a href="${esc(F.sdHref)}" data-canvas-open="replace">${esc(F.sdName)}</a> · <span class="fp-mono">${esc(F.id)}</span>${F.slices?.length ? ` · slice ${F.slices.map(x => `<span class="fp-pill fp-mono">:${esc(x)}</span>`).join(" ")}` : ""}` : "no element definition found"}</div></div>`
        + `<button type="button" class="fp-dr-x" hx-get="${esc(opts.closeHref)}" hx-target="closest .fp-ex-dr-in" hx-swap="delete" aria-label="Close">✕</button></header>`;
    if (!F) return `<div class="fp-ex-dr-in">${head}<div class="fp-empty">The field is not in the claimed profile, the base resource or its datatype.</div></div>`;
    const pill = (t: string, cls = "") => `<span class="fp-pill${cls ? " " + cls : ""}">${esc(t)}</span>`;
    return `<div class="fp-ex-dr-in">${head}`
        + (F.short ? `<section class="fp-dsec fp-dr-lead">${esc(F.short)}</section>` : "")
        + sec("Cardinality and type", `<div>${pill(F.card, "fp-mono")}${F.types.map(t => pill(t)).join("")}${F.flags.map(t => pill(t, "fp-s-extensible")).join("")}</div>`)
        + sec("Binding", F.binding ? `<div>${pill(F.binding.strength)} ${F.binding.href ? `<a href="${esc(F.binding.href)}" data-canvas-open="replace">${esc(F.binding.label)}</a>` : esc(F.binding.label)}</div>` : "")
        + sec("Definition", F.definitionHtml ? `<div class="fp-md">${F.definitionHtml}</div>` : "")
        + sec("Comment", F.commentHtml ? `<div class="fp-md">${F.commentHtml}</div>` : "")
        + sec("Why it exists", F.requirementsHtml ? `<div class="fp-md">${F.requirementsHtml}</div>` : "")
        + `</div>`;
}

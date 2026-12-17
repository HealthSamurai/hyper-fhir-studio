/**
 * Draws one example instance page: header, details, tabs, then the value tree (or Narrative / JSON / YAML)
 *
 * Pure: the model from fhirStudio.exampleView. The tree is nested <details> (every resource and group folds, no script) —
 * field names bold grey on the left with indent guides, values normal black on the right (booleans, numbers, dates and
 * uris coloured like JSON), a quiet note (code · system, profile, reference display) after them;
 * nested resources (Bundle entries) are header rows with an anchor that references inside the Bundle link to.
 * @param opts.crumbs Breadcrumbs
 * @param opts.title Page title
 * @param opts.meta Quiet line under the title
 * @param opts.links Section links (fhirStudio.navLinks)
 * @param opts.search Canonical search box scope
 * @param opts.tab Open tab id
 * @param opts.tabs Tab strip
 * @param opts.chips Claimed profiles as short chips: label, full url as title, link to the profile's Examples tab
 * @param opts.actions Links shown at the end of the chip row (Bundle: graph and timeline)
 * @param opts.toc Bundle entries for the jump list at the top of the tree: label, note, anchor
 * @param opts.tree Value tree rows (fhirStudio.exampleTree) with def — the element drawer link loaded on click of
 *   the field name — null unless the Tree tab is open
 * @param opts.issues Validation issues with a link to the field in the tree, null unless the Issues tab is open
 * @param opts.status Check result line ("valid", "3 errors · 1 warning"), empty when not checked
 * @param opts.statusKind valid, errors or empty — colour of the status pill
 * @param opts.narrative text.status and cleaned text.div html, null unless the Narrative tab is open
 * @param opts.source Highlighted JSON or YAML, null unless that tab is open
 * @param opts.edit Own example (project's examples folder) on the JSON tab: an editable textarea posting to
 *   /fhirStudio/exampleSave instead of the highlighted source
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    title: string;
    meta: string;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    search?: { project: string; package?: string; placeholder: string };
    tab: string;
    tabs: Array<{ id: string; label: string; href: string }>;
    chips: Array<{ label: string; title: string; href: string }>;
    actions: Array<{ label: string; href: string }>;
    toc: Array<{ label: string; note: string; anchor: string }>;
    tree: null | { rows: Array<{ depth: number; name: string; index: string; value: string; note: string; href?: string; anchor?: string; kind: string; type?: string; def?: string; ip?: string; issues?: Array<{ severity: string; message: string }> }>; truncated: boolean };
    issues: null | Array<{ severity: string; code: string; path: string; message: string; href: string }>;
    status: string;
    statusKind: string;
    narrative: null | { status: string; html: string };
    source: null | { lang: string; html: string };
    edit?: null | { project: string; file: string; json: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
        const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links, search: opts.search });
    const tabs = ctx.fns.fhirStudio.headDraw({ crumbs: [], title: "", meta: "", links: [], tabs: opts.tabs, active: opts.tab, tabStyle: "tertiary" });
    const statusPill = opts.status ? `<span class="fp-ex-st fp-ex-st-${esc(opts.statusKind)}">${esc(opts.status)}</span>` : "";
    const fields = opts.chips.length || opts.actions.length || statusPill ? `<div class="fp-ex-chips">${statusPill}${opts.chips.length ? `<span class="fp-ex-k">profiles</span>` : ""}${opts.chips.map(c => `<a class="fp-ex-chip" href="${esc(c.href)}" title="${esc(c.title)}" data-canvas-open="replace">${esc(c.label)}</a>`).join("")}${opts.actions.map(x => `<a class="fp-ex-act" href="${esc(x.href)}" data-canvas-open="replace">${esc(x.label)}</a>`).join("")}</div>` : "";
    let body = "";
    if (opts.tree) {
        const toc = opts.toc.length ? `<nav class="fp-ex-toc" aria-label="Bundle entries">${opts.toc.map(t => `<a href="#${esc(t.anchor)}">${esc(t.label)}${t.note ? ` <span>${esc(t.note)}</span>` : ""}</a>`).join("")}</nav>` : "";
        // Rows come flat with a depth; nest them so every resource and group is a <details> that folds (no script).
        type R = typeof opts.tree.rows[number];
        const label = (r: R) => `<span class="fp-ex-l"${r.def ? ` hx-get="${esc(r.def)}" hx-target="#fp-ex-dr" hx-select=".fp-ex-dr-in" hx-swap="innerHTML" hx-sync="#fp-ex-dr:replace" role="button" tabindex="0"` : ""}>${esc(r.name)}${r.index ? `<i class="fp-ex-i">${esc(r.index)}</i>` : ""}</span>`;
        const val = (r: R) => `<span class="fp-ex-v${r.type ? ` fp-ex-t-${esc(r.type)}` : ""}">${r.kind === "resource" ? `<b class="fp-ex-rt">${esc(r.value.split("/")[0]!)}</b>${esc(r.value.includes("/") ? r.value.slice(r.value.indexOf("/") + 1) : "")}`
            : r.href ? `<a href="${esc(r.href)}">${esc(r.value)}</a>` : esc(r.value)}${r.note ? `<span class="fp-ex-note">${esc(r.note)}</span>` : ""}${(r.issues ?? []).map(i => `<span class="fp-ex-iss fp-ex-iss-${esc(i.severity)}" title="${esc(i.message)}">${esc(i.message)}</span>`).join("")}</span>`;
        const all = opts.tree.rows;
        let i = 0;
        const block = (depth: number): string => {
            let out = "";
            while (i < all.length && all[i]!.depth >= depth) {
                const r = all[i++]!;
                const line = `${label(r)}${val(r)}`;
                const id = r.ip !== undefined ? ` id="ip-${esc(r.ip)}"` : "";
                const bad = (r.issues ?? []).some(i => i.severity === "error" || i.severity === "fatal") ? " fp-ex-bad" : (r.issues ?? []).length ? " fp-ex-warn" : "";
                if (r.kind === "value") { out += `<div class="fp-ex-row${bad}"${id} style="--d:${r.depth}">${line}</div>`; continue; }
                const kids = block(r.depth + 1);
                out += `<details class="fp-ex-node fp-ex-${esc(r.kind)}"${r.anchor ? ` id="${esc(r.anchor)}"` : ""} open><summary class="fp-ex-row${bad}"${r.anchor ? "" : id} style="--d:${r.depth}">${line}</summary>${kids ? `<div class="fp-ex-kids" style="--d:${r.depth}">${kids}</div>` : ""}</details>`;
            }
            return out;
        };
        body = toc + `<div class="fp-ex">${block(0)}</div><aside id="fp-ex-dr" class="fp-ex-dr" aria-live="polite"></aside>` + (opts.tree.truncated ? `<div class="fp-empty">Long example: the tree stops here — the JSON tab has all of it.</div>` : "");
    } else if (opts.issues) {
        body = `<ul class="fp-rlist fp-ex-issues">${opts.issues.map(i => `<li class="fp-r2"><span class="fp-ex-st fp-ex-st-${i.severity === "error" || i.severity === "fatal" ? "errors" : "warn"}">${esc(i.severity)}</span><span class="fp-rn"><a href="${esc(i.href)}" data-canvas-open="replace">${esc(i.path || "(resource)")}</a></span><span class="fp-rd"><span class="fp-rdesc">${esc(i.message)}</span></span><span class="fp-rt">${esc(i.code)}</span></li>`).join("")}</ul>`;
    } else if (opts.narrative) {
        body = `<div class="fp-narr">${opts.narrative.status ? `<div class="fp-narr-st">text.status <span class="fp-pill">${esc(opts.narrative.status)}</span></div>` : ""}<div class="fp-narr-div">${opts.narrative.html}</div></div>`;
    } else if (opts.edit) {
        const E = opts.edit;
        const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
        body = `<form class="fp-ex-edit" hx-post="/fhirStudio/exampleSave" hx-target="find .fp-ex-edit-st" hx-swap="innerHTML" ${csrf}>`
            + `<input type="hidden" name="project" value="${esc(E.project)}"><input type="hidden" name="file" value="${esc(E.file)}">`
            + `<div class="fp-ex-edit-bar"><button type="submit" class="fp-btn">Save and validate</button><span class="fp-ex-edit-st"></span></div>`
            + `<textarea name="json" spellcheck="false" aria-label="Example JSON">${esc(E.json)}</textarea></form>`;
    } else if (opts.source) {
        body = `<div class="fp-json" data-lang="${esc(opts.source.lang)}">${opts.source.html}</div>`;
    }
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${fields}${tabs}<div class="fp-body">${body}</div></section>`;
}

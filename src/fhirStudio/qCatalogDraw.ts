/**
 * Draws the Questionnaire catalogue of a project from its model (DESIGN.md: list page)
 *
 * Pure placement: fhir-studio header, centred list column with a toolbar (search, count, "+ New questionnaire"
 * opening an inline create form), the Library → Module → Scenario → Form legend, then one collapsible group per role
 * with list rows — role icon, title link, quiet url, reuse facts, source tag (draft or package). Optional button to
 * load the vaccination example (htmx POST with CSRF header).
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links
 * @param opts.title Title
 * @param opts.meta Count line for the toolbar
 * @param opts.q Current filter text
 * @param opts.groups Role groups with rows
 * @param opts.example Load-example form, null when the project has drafts
 * @param opts.create New-questionnaire form: action and project
 * @param opts.filter GET filter form action and project
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    title: string; meta: string; q: string;
    groups: Array<{ role: string; label: string; hint: string; rows: Array<{ url: string; title: string; version: string; source: string; items: number; reusedBy: number; reuses: number; issues: number; href: string }> }>;
    example: null | { action: string; project: string };
    create: { action: string; project: string };
    filter: { action: string; project: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.links });
    const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
    const icon = (role: string) => `<span class="fp-ri fp-q-r-${esc(role.toLowerCase())}">${ctx.fns.fhirStudio.qIconDraw({ role })}</span>`;
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const toolbar = `<form class="fp-toolbar" method="get" action="${esc(opts.filter.action)}" hx-get="${esc(opts.filter.action)}" hx-target="closest section.fhir-studio" hx-select="section.fhir-studio" hx-swap="outerHTML" hx-trigger="submit, input changed delay:300ms from:find input[name=q]">`
        + `<input type="hidden" name="project" value="${esc(opts.filter.project)}">`
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter questionnaires</span><input type="search" name="q" value="${esc(opts.q)}" placeholder="Search questionnaires by title or url" autocomplete="off"></label>`
        + `<span class="fp-summary">${esc(opts.meta)}</span></form>`;
    const create = `<details class="fp-q-new"><summary class="fp-btn fp-primary">+ New questionnaire</summary>`
        + `<form class="fp-q-erow" hx-post="${esc(opts.create.action)}" hx-target="find .fp-q-st" hx-swap="innerHTML" ${csrf}><input type="hidden" name="action" value="create"><input type="hidden" name="project" value="${esc(opts.create.project)}">`
        + `<select name="role" aria-label="role"><option>Library</option><option>Scenario</option><option>Module</option><option>Form</option></select><input name="id" placeholder="id, e.g. phq9-library" required pattern="[A-Za-z0-9.-]{1,64}" aria-label="id"><input name="title" placeholder="title" aria-label="title"><button type="submit" class="fp-q-btn">Create</button><span class="fp-q-st"></span></form></details>`;
    const legend = `<div class="fp-q-flow">${opts.groups.map(g => `<span class="fp-q-role fp-q-r-${esc(g.role.toLowerCase())}" title="${esc(g.hint)}">${ctx.fns.fhirStudio.qIconDraw({ role: g.role })}${esc(g.role)}</span>`).join(`<span class="fp-q-arrow" aria-hidden="true">→</span>`)}<span class="fp-xs fp-muted">catalogue of definitions → reusable blocks → use cases → other forms</span></div>`;
    const example = opts.example ? `<form class="fp-q-example" hx-post="${esc(opts.example.action)}" hx-swap="none" ${csrf}><input type="hidden" name="project" value="${esc(opts.example.project)}"><span>No questionnaire drafts in this project yet.</span><button type="submit" class="fp-q-btn">Load vaccination example</button></form>` : "";
    const facts = (r: typeof opts.groups[number]["rows"][number]) => [r.items ? `${r.items} items` : "", r.reusedBy ? `reused by ${r.reusedBy}` : "", r.reuses ? `reuses ${r.reuses}` : ""].filter(Boolean).join(" · ");
    const row = (role: string, r: typeof opts.groups[number]["rows"][number]) => `<li class="fp-r2" title="${esc(r.url + (r.version ? "|" + r.version : ""))}">${icon(role)}`
        + `<span class="fp-rn"><a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.title)}</a></span>`
        + `<span class="fp-rd"><span class="fp-rs">${esc(r.url.replace(/^https?:\/\//, ""))}</span><span class="fp-rdesc">${esc(facts(r))}</span>${r.issues ? ` <span class="fp-pill fp-q-issue">${r.issues} issues</span>` : ""}</span>`
        + `<span class="fp-rt">${esc(r.source === "draft" ? "draft" : r.source)}</span></li>`;
    const shown = opts.groups.filter(g => g.rows.length);
    const groups = shown.length
        ? `<div class="fp-groups">${shown.map(g => `<details class="fp-gd" open><summary>${esc(g.label)} <span>${g.rows.length}</span></summary><ul class="fp-rlist">${g.rows.map(r => row(g.role, r)).join("")}</ul></details>`).join("")}</div>`
        : `<div class="fp-empty">${opts.q ? "No questionnaire matches." : "No questionnaires yet — create one or load the example."}</div>`;
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${toolbar}<div class="fp-q-bar">${legend}${create}</div>${example}${groups}</div></section>`;
}

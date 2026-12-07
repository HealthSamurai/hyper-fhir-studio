/**
 * Draws the Questionnaire catalogue of a project from its model
 *
 * Pure placement: fhir-studio header, a flow strip (Library → Module → Scenario → Form) explaining the approach, then
 * one table per role with title, url, source (draft or package), item count and reuse counts. Optional button to load
 * the vaccination example (htmx POST with CSRF header).
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links
 * @param opts.title Title
 * @param opts.meta Quiet line
 * @param opts.groups Role groups with rows
 * @param opts.example Load-example form, null when the project has drafts
 * @param opts.create New-questionnaire form: action and project
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    title: string; meta: string;
    groups: Array<{ role: string; label: string; hint: string; rows: Array<{ url: string; title: string; version: string; source: string; items: number; reusedBy: number; reuses: number; issues: number; href: string }> }>;
    example: null | { action: string; project: string };
    create: { action: string; project: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links });
    const flow = `<div class="fp-q-flow">${opts.groups.map(g => `<div class="fp-q-step"><span class="fp-q-role fp-q-r-${esc(g.role.toLowerCase())}">${ctx.fns.fhirStudio.qIconDraw({ role: g.role })}${esc(g.role)}</span><span class="fp-xs fp-muted">${esc(g.hint)}</span></div>`).join(`<span class="fp-q-arrow" aria-hidden="true">→</span>`)}</div>`;
    const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
    const example = opts.example ? `<form class="fp-q-example" hx-post="${esc(opts.example.action)}" hx-swap="none" ${csrf}><input type="hidden" name="project" value="${esc(opts.example.project)}"><span>No Questionnaire drafts in this project yet.</span><button type="submit">Load vaccination example</button></form>` : "";
    const create = `<form class="fp-q-erow fp-q-create" hx-post="${esc(opts.create.action)}" hx-target="find .fp-q-st" hx-swap="innerHTML" ${csrf}><input type="hidden" name="action" value="create"><input type="hidden" name="project" value="${esc(opts.create.project)}"><b class="fp-xs">New</b><select name="role" aria-label="role"><option>Library</option><option>Scenario</option><option>Module</option><option>Form</option></select><input name="id" placeholder="id, e.g. phq9-library" required pattern="[A-Za-z0-9.-]{1,64}" aria-label="id"><input name="title" placeholder="title" aria-label="title"><button type="submit" class="fp-q-btn">Create</button><span class="fp-q-st"></span></form>`;
    const tables = opts.groups.filter(g => g.rows.length).map(g => `<h2 class="fp-tx-h">${esc(g.label)} · ${g.rows.length}</h2><table class="fp-table fp-zebra"><thead><tr><th>Title</th><th>Source</th><th>Items</th><th>Reuse</th></tr></thead><tbody>`
        + g.rows.map(r => `<tr><td><a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.title)}</a><div class="fp-xs fp-muted">${esc(r.url)}${r.version ? "|" + esc(r.version) : ""}</div></td><td class="fp-xs">${r.source === "draft" ? `<span class="fp-pill">draft</span>` : esc(r.source)}</td><td class="fp-xs">${r.items || ""}</td>`
            + `<td class="fp-xs">${[r.reusedBy ? `reused by ${r.reusedBy}` : "", r.reuses ? `reuses ${r.reuses} items` : ""].filter(Boolean).join(" · ")}${r.issues ? ` <span class="fp-pill fp-q-issue">${r.issues} issues</span>` : ""}</td></tr>`).join("") + `</tbody></table>`).join("");
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${flow}${create}${example}<div class="fp-body">${tables || (example ? "" : `<div class="fp-empty">No Questionnaires.</div>`)}</div></section>`;
}

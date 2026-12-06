/**
 * Draws a terminology-server code card from its model
 *
 * Pure placement: fhir-studio header (crumbs, links, title = display, meta = code · system | version), optional
 * value-set verdict banner, flags, designations table and properties table (coded values link to their card).
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links
 * @param opts.title Display of the code
 * @param opts.meta Code, system, version, time
 * @param opts.error Server error; replaces the tables
 * @param opts.check $validate-code verdict against a value set, or null
 * @param opts.flags abstract / inactive
 * @param opts.designations Designations
 * @param opts.properties Properties; href when the value is a code with its own card
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    title: string; meta: string; error: string;
    check: null | { ok: boolean; text: string; href?: string };
    flags: string[];
    designations: Array<{ language: string; use: string; value: string }>;
    properties: Array<{ code: string; label: string; value: string; href?: string }>;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links });
    let body = "";
    if (opts.check) body += `<div class="fp-tx-check ${opts.check.ok ? "fp-tx-ok" : "fp-tx-no"}" role="status">${opts.check.ok ? "✓" : "✗"} ${opts.check.href ? `<a href="${esc(opts.check.href)}" data-canvas-open="replace">${esc(opts.check.text)}</a>` : esc(opts.check.text)}</div>`;
    if (opts.error) body += `<div class="fp-tx-err" role="alert">${esc(opts.error)}</div>`;
    else {
        if (opts.flags.length) body += `<div class="fp-pad">${opts.flags.map(f => `<span class="fp-pill">${esc(f)}</span>`).join("")}</div>`;
        body += `<h2 class="fp-tx-h">Designations · ${opts.designations.length}</h2>` + (opts.designations.length
            ? `<table class="fp-table fp-zebra"><thead><tr><th>Value</th><th>Use</th><th>Language</th></tr></thead><tbody>${opts.designations.map(d => `<tr><td>${esc(d.value)}</td><td class="fp-xs fp-muted">${esc(d.use)}</td><td class="fp-xs fp-muted">${esc(d.language)}</td></tr>`).join("")}</tbody></table>`
            : `<div class="fp-empty">No designations.</div>`);
        body += `<h2 class="fp-tx-h">Properties · ${opts.properties.length}</h2>` + (opts.properties.length
            ? `<table class="fp-table fp-zebra"><thead><tr><th>Property</th><th>Value</th></tr></thead><tbody>${opts.properties.map(p => `<tr><td class="fp-xs" title="${esc(p.code)}">${esc(p.label)}</td><td class="fp-tx-val">${p.href ? `<a class="fp-mono" href="${esc(p.href)}" data-canvas-open="replace">${esc(p.value)}</a>` : esc(p.value)}</td></tr>`).join("")}</tbody></table>`
            : `<div class="fp-empty">No properties.</div>`);
    }
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-body">${body}</div></section>`;
}

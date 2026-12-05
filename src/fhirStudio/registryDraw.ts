/**
 * Draws the registry search / install page from its model, Aidbox "Import package" style
 *
 * Pure placement: shared stylesheet and header, a segmented registry switch (links), a sticky toolbar (search box that re-renders the live page as you
 * type, FHIR release select, count line), an "installing" progress strip, and the result table — package name and
 * description, latest version, FHIR, date, and the action cell: a status badge (installed link, installing spinner,
 * failed with the error as title) or an install form (version select loaded on focus + Install button).
 * @param opts.nav Header model
 * @param opts.crumbs Breadcrumbs
 * @param opts.filter Search form: action, project, registry, registry switch links, q, fhirVersion, release options, count line
 * @param opts.dateLabel Header of the date column
 * @param opts.progress Progress text while installs run, empty when none
 * @param opts.rows Result rows, every text final
 * @param opts.install Install form: POST action and project
 * @param opts.empty Text when there are no rows
 */
export default function (ctx: Context, _session: Session | null, opts: {
    nav: types.fhirStudio.Nav;
    crumbs: Array<{ label: string; href?: string }>;
    filter: { action: string; project: string; registry: string; registries: Array<{ id: string; label: string; href: string; active: boolean }>; q: string; fhirVersion: string; releases: Array<{ value: string; label: string }>; shown: string };
    progress: string;
    dateLabel: string;
    rows: Array<{ name: string; description: string; latest: string; fhir: string; date: string; state: "available" | "installing" | "installed" | "failed" | string; label: string; error: string; installedHref: string; versionsUrl: string }>;
    install: { action: string; project: string };
    empty: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: "", meta: "", links: opts.nav.tabs, search: opts.nav.search });
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const spin = `<span class="fp-spin" aria-hidden="true"></span>`;
    const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
    const f = opts.filter;
    const form = `<form class="fp-toolbar" method="get" action="${esc(f.action)}" hx-get="${esc(f.action)}" hx-target="closest .rpc-live" hx-swap="outerMorph" hx-trigger="submit, input changed delay:300ms from:find input[name=q], change from:find select">`
        + `<input type="hidden" name="project" value="${esc(f.project)}"><input type="hidden" name="registry" value="${esc(f.registry)}">`
        + `<nav class="fp-seg" aria-label="Registry">${f.registries.map(r => `<a href="${esc(r.href)}" data-canvas-open="replace"${r.active ? ' aria-current="page"' : ""}>${esc(r.label)}</a>`).join("")}</nav>`
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Search the package registry</span><input id="fp-registry-q" type="search" name="q" value="${esc(f.q)}" placeholder="Search packages, e.g. hl7.fhir.uv.ips" autocomplete="off" autofocus></label>`
        + `<select class="fp-select" name="fhirVersion" aria-label="FHIR version">${f.releases.map(r => `<option value="${esc(r.value)}"${r.value === f.fhirVersion ? " selected" : ""}>${esc(r.label)}</option>`).join("")}</select>`
        + `<span class="fp-summary">${esc(f.shown)}</span></form>`;
    const progress = opts.progress ? `<div class="fp-progress" role="status">${spin}<span>${esc(opts.progress)}</span></div>` : "";
    const action = (r: (typeof opts.rows)[number]) => {
        if (r.state === "installed") return `<a class="fp-badge fp-ok" href="${esc(r.installedHref)}" data-canvas-open="replace">${esc(r.label)}</a>`;
        if (r.state === "installing") return `<span class="fp-badge fp-busy">${spin}${esc(r.label)}</span>`;
        const failed = r.state === "failed" ? `<span class="fp-badge fp-bad" title="${esc(r.error)}">${esc(r.label)}</span>` : "";
        return `<form class="fp-install" hx-post="${esc(opts.install.action)}" hx-target="closest td" hx-swap="innerHTML" ${csrf}>`
            + `<input type="hidden" name="project" value="${esc(opts.install.project)}"><input type="hidden" name="name" value="${esc(r.name)}">`
            + `<select class="fp-select fp-ver" name="version" aria-label="Version of ${esc(r.name)}" hx-get="${esc(r.versionsUrl)}" hx-trigger="focus once, mouseenter once" hx-target="this" hx-swap="innerHTML"><option value="${esc(r.latest)}">${esc(r.latest)}</option></select>`
            + `<button class="fp-btn fp-primary" type="submit">Install</button>${failed}</form>`;
    };
    const row = (r: (typeof opts.rows)[number]) => `<tr>`
        + `<td><span class="fp-name">${esc(r.name)}</span>${r.description ? `<div class="fp-desc" title="${esc(r.description)}">${esc(r.description)}</div>` : ""}</td>`
        + `<td class="fp-nw fp-muted">${esc(r.latest)}</td>`
        + `<td class="fp-nw">${esc(r.fhir)}</td>`
        + `<td class="fp-nw fp-muted">${esc(r.date)}</td>`
        + `<td class="fp-nw fp-act">${action(r)}</td></tr>`;
    const table = opts.rows.length
        ? `<div class="fp-scroll"><table class="fp-table"><thead><tr><th>Package</th><th>Latest</th><th>FHIR</th><th>${esc(opts.dateLabel)}</th><th></th></tr></thead><tbody>${opts.rows.map(row).join("")}</tbody></table></div>`
        : `<div class="fp-empty">${esc(opts.empty)}</div>`;
    return `<section id="fhir-studio-registry" class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}<div class="fp-wrap">${form}${progress}${table}</div></section>`;
}

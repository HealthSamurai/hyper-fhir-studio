/**
 * Draws the documentation-site frame shared by the site views: one slim top bar, a left tree, the page, a right panel
 *
 * Pure. Unlike the FHIR Studio package pages (headDraw: breadcrumb bar, title block, tab strip), a site project reads
 * like a documentation website: the top bar holds the site title (home link), the view switch (Pages · Map · Check)
 * and a quiet link back to FHIR Studio; below, three columns that scroll on their own — the tree (left), the content
 * (middle, with breadcrumbs and a small page-mode switch such as Read / Rules / Source), and an aside (right: facts,
 * used in, linked from). Without an aside the content takes the space. Columns collapse to one on narrow tabs.
 * @param opts.siteTitle Site title shown in the top bar
 * @param opts.homeHref Link of the site title (the home page)
 * @param opts.views View switch in the top bar: Pages, Map, Check — with hrefs and the active one marked
 * @param opts.back Quiet link back to FHIR Studio (label and href)
 * @param opts.nav Left menu entries: label, href, depth (0 section, 1 child), active, kind (home, dataset, group, concept,
 *   scenarios, scenario, section, page)
 * @param opts.crumbs Breadcrumbs above the content; the last one has no href
 * @param opts.modes Small switch above the content (e.g. Read, Rules, Source, Form ↗); empty hides it
 * @param opts.main Content HTML, already drawn
 * @param opts.aside Right panel HTML, already drawn; empty string hides the panel
 */
export default function (ctx: Context, _session: Session | null, opts: {
    siteTitle: string; homeHref: string;
    views: Array<{ label: string; href: string; active: boolean; count?: string }>;
    back: { label: string; href: string };
    nav: Array<{ label: string; href: string; depth: number; active: boolean; kind: string }>;
    crumbs: Array<{ label: string; href?: string }>;
    modes: Array<{ label: string; href: string; active: boolean }>;
    main: string; aside: string;
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const o = opts;
    const icon: Record<string, string> = { home: "⌂", dataset: "▤", group: "▸", concept: "•", scenarios: "◇", scenario: "◆", page: "¶", section: "▤" };
    const css = `<style>
.fhir-studio.sf{background:var(--fp-bg)}
.fhir-studio .sf-top{display:flex;align-items:center;gap:20px;height:48px;padding:0 20px;border-bottom:1px solid var(--fp-border);background:var(--fp-bg)}
.fhir-studio .sf-brand{font-weight:600;font-size:15px;color:var(--fp-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fhir-studio .sf-brand:hover{text-decoration:none}
.fhir-studio .sf-views{display:flex;gap:2px;margin-left:8px}
.fhir-studio .sf-views a{padding:5px 12px;border-radius:6px;color:var(--fp-text2);font-size:13px;white-space:nowrap}
.fhir-studio .sf-views a:hover{background:var(--fp-bg3);color:var(--fp-text);text-decoration:none}
.fhir-studio .sf-views a.on{background:var(--fp-text);color:var(--fp-bg)}
.fhir-studio .sf-views small{opacity:.7;margin-left:4px}
.fhir-studio .sf-back{margin-left:auto;font-size:12px;color:var(--fp-text3);white-space:nowrap}
.fhir-studio>.sf-cols{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:260px minmax(0,1fr) 300px;overflow:hidden}
.fhir-studio>.sf-cols.sf-noaside{grid-template-columns:260px minmax(0,1fr)}
.fhir-studio .sf-nav,.fhir-studio .sf-main,.fhir-studio .sf-aside{overflow:auto;min-height:0}
.fhir-studio .sf-nav{border-right:1px solid var(--fp-border);padding:14px 10px 40px;font-size:13px;line-height:18px}
.fhir-studio .sf-nav a{display:flex;gap:6px;align-items:baseline;padding:4px 8px;border-radius:6px;color:var(--fp-text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .sf-nav a i{font-style:normal;color:var(--fp-text3);width:10px;flex:none;text-align:center;font-size:11px}
.fhir-studio .sf-nav a:hover{background:var(--fp-bg3);color:var(--fp-text);text-decoration:none}
.fhir-studio .sf-nav a.on{background:var(--fp-hover);color:var(--fp-text);font-weight:600}
.fhir-studio .sf-nav a.k-home,.fhir-studio .sf-nav a.k-dataset,.fhir-studio .sf-nav a.k-scenarios,.fhir-studio .sf-nav a.k-section{color:var(--fp-text);font-weight:500;margin-top:8px}
.fhir-studio .sf-main{padding:20px 36px 60px}
.fhir-studio .sf-crumbs{font-size:12px;color:var(--fp-text3);margin-bottom:6px}
.fhir-studio .sf-crumbs a{color:var(--fp-text2)}
.fhir-studio .sf-crumbs span.sep{margin:0 6px}
.fhir-studio .sf-modes{display:flex;gap:4px;margin:10px 0 18px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .sf-modes a{padding:6px 10px;margin-bottom:-1px;color:var(--fp-text2);font-size:13px;border-bottom:2px solid transparent}
.fhir-studio .sf-modes a.on{color:var(--fp-text);border-bottom-color:var(--fp-brand)}
.fhir-studio .sf-modes a:hover{color:var(--fp-text);text-decoration:none}
.fhir-studio .sf-aside{border-left:1px solid var(--fp-border);background:var(--fp-bg2);padding:20px 18px 40px;font-size:13px;line-height:19px}
@container (max-width: 900px){.fhir-studio>.sf-cols{grid-template-columns:220px minmax(0,1fr)}.fhir-studio .sf-aside{display:none}}
</style>`;
    const views = o.views.map(v => `<a href="${esc(v.href)}" data-canvas-open="replace"${v.active ? ' class="on"' : ""}>${esc(v.label)}${v.count ? `<small>${esc(v.count)}</small>` : ""}</a>`).join("");
    const top = `<header class="sf-top"><a class="sf-brand" href="${esc(o.homeHref)}" data-canvas-open="replace">${esc(o.siteTitle)}</a><nav class="sf-views" aria-label="Views">${views}</nav><a class="sf-back" href="${esc(o.back.href)}" data-canvas-open="replace">${esc(o.back.label)}</a></header>`;
    const nav = o.nav.map(n => `<a href="${esc(n.href)}" data-canvas-open="replace" class="k-${esc(n.kind)}${n.active ? " on" : ""}" style="padding-left:${8 + n.depth * 14}px"><i>${icon[n.kind] ?? "•"}</i>${esc(n.label)}</a>`).join("");
    const last = o.crumbs.length - 1;
    const crumbs = o.crumbs.length > 1 ? `<div class="sf-crumbs">${o.crumbs.map((c, i) => c.href && i < last ? `<a href="${esc(c.href)}" data-canvas-open="replace">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`).join(`<span class="sep">/</span>`)}</div>` : "";
    const modes = o.modes.length > 1 ? `<nav class="sf-modes" aria-label="Page modes">${o.modes.map(m => `<a href="${esc(m.href)}" data-canvas-open="replace"${m.active ? ' class="on"' : ""}>${esc(m.label)}</a>`).join("")}</nav>` : "";
    return `<section class="fhir-studio sf" style="container-type:inline-size">${ctx.fns.fhirStudio.styleDraw({})}${css}${top}`
        + `<div class="sf-cols${o.aside ? "" : " sf-noaside"}"><nav class="sf-nav" aria-label="Site">${nav}</nav><main class="sf-main">${crumbs}${modes}${o.main}</main>${o.aside ? `<aside class="sf-aside">${o.aside}</aside>` : ""}</div></section>`;
}

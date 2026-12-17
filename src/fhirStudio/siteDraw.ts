/**
 * Draws a site page from its model inside the documentation-site frame (fhirStudio.siteFrameDraw)
 *
 * Pure. The middle column has the page title, a quiet kind line, then: Read — the Markdown text; Rules — a scenario's
 * items as an indented list with a coloured rule in words (must, required, if known, only if, may, never, calculated);
 * Source — the .md file; Check (whole site) — findings, errors first, each linking to its page. The page header (under
 * the title) holds the facts in plain words (kind of data, units, examples, choices, ART-DECOR id) as one wrapping line,
 * then "Used in" scenarios with the rule and "Linked from" — no side panel. An empty project shows one button to
 * import the ART-DECOR demo7 example.
 * @param opts.project Project name, used in the empty-state import form
 * @param opts.empty True when the project has no site pages yet
 * @param opts.missing True when the requested page path does not exist
 * @param opts.path Page path inside the site folder
 * @param opts.tab Open page mode: read, rules, source, or check (whole site)
 * @param opts.title Page title
 * @param opts.meta Quiet line under the title (page kind and path)
 * @param opts.crumbs Breadcrumbs from the home page to this page
 * @param opts.nav Left tree entries with depth, kind and the active one marked
 * @param opts.tabs Page modes (Read, Rules, Source, Form ↗) with hrefs
 * @param opts.facts Facts from the YAML in plain words (label, value)
 * @param opts.artefacts Generated FHIR artefacts for this page (label, resource kind or role, link into fhirStudio.qView)
 * @param opts.bodyHtml Page body already rendered from Markdown (raw HTML escaped)
 * @param opts.usedIn Scenarios that use this concept, with the rule in words
 * @param opts.linkedFrom Pages that link to this page
 * @param opts.rules A scenario's items as an indented list with rule words and rule letter
 * @param opts.findings Check findings with level, page title and link
 * @param opts.source The page's Markdown file text (Source mode)
 * @param opts.importHref Route that imports the demo7 example (empty state)
 * @param opts.siteTitle Site title for the top bar
 * @param opts.homeHref Home page link
 * @param opts.views Top-bar view switch (Pages, Map, Check)
 * @param opts.back Link back to FHIR Studio
 */
export default function (ctx: Context, _session: Session | null, opts: {
    project: string; empty: boolean; missing: boolean; path: string; tab: string; title: string; meta: string;
    crumbs: Array<{ label: string; href?: string }>; nav: Array<{ label: string; href: string; depth: number; active: boolean; kind: string }>;
    tabs: Array<{ id: string; label: string; href: string }>; facts: Array<{ label: string; value: string }>; bodyHtml: string;
    artefacts: Array<{ label: string; kind: string; href: string }>;
    usedIn: Array<{ label: string; href: string; rule: string }>; linkedFrom: Array<{ label: string; href: string }>;
    rules: Array<{ key: string; label: string; depth: number; rule: string; conf: string; href: string }>;
    findings: Array<{ level: string; path: string; message: string; title: string; href: string }>;
    source: string; importHref: string; siteTitle: string; homeHref: string;
    views: Array<{ label: string; href: string; active: boolean; count?: string }>; back: { label: string; href: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const o = opts;
    const css = `<style>
.fhir-studio .sd-h1{margin:0;font-size:24px;line-height:32px;font-weight:600;color:var(--fp-text)}
.fhir-studio .sd-meta{color:var(--fp-text3);font-size:12px;margin-top:2px}
.fhir-studio .sd-body{max-width:760px;font-size:15px;line-height:24px}
.fhir-studio .sd-body h2{font-size:17px;margin:26px 0 8px}
.fhir-studio .sd-body ul{padding-left:20px}
.fhir-studio .sd-body p{margin:10px 0}
.fhir-studio .sd-body li{margin:3px 0}
.fhir-studio .sd-head{max-width:860px;padding-bottom:14px;margin-bottom:4px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .sd-facts{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:10px;font-size:13px;line-height:18px}
.fhir-studio .sd-facts div{min-width:0}
.fhir-studio .sd-facts span{color:var(--fp-text3);margin-right:6px}
.fhir-studio .sd-facts b{font-weight:500;color:var(--fp-text);word-break:break-word}
.fhir-studio .sd-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px;font-size:13px}
.fhir-studio .sd-line>span.l{color:var(--fp-text3)}
.fhir-studio .sd-line a{white-space:nowrap}
.fhir-studio .sd-art{display:inline-flex;gap:6px;align-items:center;padding:1px 8px 1px 2px;border:1px solid var(--fp-border);border-radius:12px}
.fhir-studio .sd-art i{font-style:normal;font-size:10px;line-height:16px;padding:0 6px;border-radius:10px;background:var(--fp-bg3);color:var(--fp-text2)}
.fhir-studio .sd-art:hover{text-decoration:none;border-color:var(--fp-link)}
.fhir-studio .sd-rule{display:inline-block;font-size:11px;line-height:16px;padding:0 7px;border-radius:8px;background:var(--fp-bg3);color:var(--fp-text2);white-space:nowrap}
.fhir-studio .sd-M{background:#fee2e2;color:#991b1b}.fhir-studio .sd-R{background:#ffedd5;color:#9a3412}.fhir-studio .sd-C{background:#ede9fe;color:#5b21b6}
.fhir-studio .sd-O{background:#e0f2fe;color:#075985}.fhir-studio .sd-NP{background:#f1f5f9;color:#64748b}.fhir-studio .sd-calc{background:#dbeafe;color:#1e40af}.fhir-studio .sd-error{background:#fee2e2;color:#991b1b}
.fhir-studio .sd-rules{list-style:none;margin:0;padding:0;max-width:760px;border:1px solid var(--fp-border);border-radius:8px}
.fhir-studio .sd-rules li{display:flex;justify-content:space-between;gap:12px;padding:7px 14px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .sd-rules li:last-child{border-bottom:0}
.fhir-studio .sd-find{list-style:none;margin:0;padding:0;max-width:820px}
.fhir-studio .sd-find li{padding:8px 0;border-bottom:1px solid var(--fp-border)}
.fhir-studio .sd-src{white-space:pre-wrap;font-family:var(--fp-mono);font-size:12px;line-height:18px;background:var(--fp-bg2);border:1px solid var(--fp-border);border-radius:8px;padding:14px 16px;max-width:860px}
.fhir-studio .sd-btn{display:inline-block;margin-top:12px;padding:7px 16px;border-radius:6px;background:var(--fp-text);color:var(--fp-bg);border:0;font:inherit;cursor:pointer}
</style>`;
    const ruleClass = (rule: string) => rule.startsWith("must") ? "M" : rule.startsWith("if known") || rule.startsWith("required") ? "R" : rule.startsWith("only if") ? "C" : rule.startsWith("never") ? "NP" : rule.startsWith("calc") ? "calc" : "O";
    let main = "";
    if (o.empty) main = `<h1 class="sd-h1">No site in ${esc(o.project)} yet</h1><div class="sd-body"><p>A site is a folder of Markdown pages: the dataset as folders and pages, scenarios with plain rules. Start from Kai Heitmann's ART-DECOR vaccination example (demo7).</p>
<form hx-post="${esc(o.importHref)}" hx-swap="none" hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'><input type="hidden" name="project" value="${esc(o.project)}"><button class="sd-btn" type="submit">Import ART-DECOR demo7</button></form></div>`;
    else if (o.missing) main = `<h1 class="sd-h1">Page not found</h1><p>There is no page <code>${esc(o.path)}</code>.</p>`;
    else if (o.tab === "check") {
        const errors = o.findings.filter(f => f.level === "error").length, warnings = o.findings.length - errors;
        main = `<h1 class="sd-h1">Check</h1><div class="sd-meta">${errors} errors · ${warnings} warnings · the whole site</div><div style="height:14px"></div>`
            + (o.findings.length ? `<ul class="sd-find">${o.findings.map(f => `<li><span class="sd-rule ${f.level === "error" ? "sd-error" : "sd-R"}">${esc(f.level)}</span> <a href="${esc(f.href)}" data-canvas-open="replace">${esc(f.title)}</a> — ${esc(f.message)}</li>`).join("")}</ul>` : `<p>No problems found.</p>`);
    } else {
        const facts = o.facts.length ? `<div class="sd-facts">${o.facts.map(f => `<div><span>${esc(f.label)}</span><b>${esc(f.value)}</b></div>`).join("")}</div>` : "";
        const used = o.usedIn.length ? `<div class="sd-line"><span class="l">Used in</span>${o.usedIn.map(x => `<a href="${esc(x.href)}" data-canvas-open="replace">${esc(x.label)}</a><span class="sd-rule sd-${ruleClass(x.rule)}">${esc(x.rule)}</span>`).join("")}</div>` : "";
        const back = o.linkedFrom.length ? `<div class="sd-line"><span class="l">Linked from</span>${o.linkedFrom.map(x => `<a href="${esc(x.href)}" data-canvas-open="replace">${esc(x.label)}</a>`).join(`<span class="l">·</span>`)}</div>` : "";
        const arts = o.artefacts.length ? `<div class="sd-line"><span class="l">Artefacts</span>${o.artefacts.map(x => `<a class="sd-art" href="${esc(x.href)}" data-canvas-open="replace"><i>${esc(x.kind)}</i>${esc(x.label)}</a>`).join("")}</div>` : "";
        const head = `<div class="sd-head"><h1 class="sd-h1">${esc(o.title)}</h1><div class="sd-meta">${esc(o.meta)}</div>${facts}${used}${arts}${back}</div>`;
        const content = o.tab === "source" ? `<pre class="sd-src">${esc(o.source)}</pre>`
            : o.tab === "rules" ? `<ul class="sd-rules">${o.rules.map(r => `<li><span style="padding-left:${r.depth * 18}px">${r.href ? `<a href="${esc(r.href)}" data-canvas-open="replace">${esc(r.label)}</a>` : esc(r.label)}</span><span class="sd-rule sd-${esc(r.conf)}">${esc(r.rule)}</span></li>`).join("")}</ul>`
            : `<div class="sd-body">${o.bodyHtml}</div>`;
        main = head + `<div style="height:4px"></div>` + content;
    }
    const modes = o.empty || o.missing || o.tab === "check" ? [] : o.tabs.map(t => ({ label: t.label, href: t.href, active: t.id === o.tab }));
    return ctx.fns.fhirStudio.siteFrameDraw({ siteTitle: o.siteTitle, homeHref: o.homeHref, views: o.views, back: o.back, nav: o.nav, crumbs: o.tab === "check" ? [] : o.crumbs, modes, main: css + main, aside: "" });
}

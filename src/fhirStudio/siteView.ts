/**
 * Shows one page of a project's site the way a clinician reads it: menu, breadcrumbs, facts, text, backlinks
 *
 * The site is the project's `site/` folder of Markdown pages (ART-DECOR model: dataset folder = groups, files = data
 * elements, scenarios with must / if known / only if / never), in its own documentation-site frame
 * (fhirStudio.siteFrameDraw): top bar with Pages · Map · Check, a two-level menu on the left (sections and their
 * direct children: top groups of the dataset, scenarios, pages per folder), facts and links in the page header.
 * Page modes: Read (facts in plain words, Markdown body, used in
 * scenarios, linked from), Rules (a scenario's items as a tree with their rule; for a concept, the scenarios that use
 * it), Source (the .md file as written), and after
 * fhirStudio.siteBuild an "Artefacts" line in the header: the Library item, the scenario forms that use the concept, a
 * scenario's live form / requirements / JSON, or on the home page all generated Questionnaires. Links between pages
 * stay inside the canvas tab. An empty project offers to import the ART-DECOR demo7 example.
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.path Page path inside the site folder @default "index.md"
 * @param opts.tab read, rules, source, or check (the whole-site findings view) @default "read"
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; path?: string; tab?: string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project, path = opts.path || "index.md", tab = opts.tab || "read";
    const { site } = await ctx.fns.fhirStudio.siteLoad({ project: P });
    const u = (params: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.siteView", params: { project: P, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v && v !== "read" && v !== "index.md")) } });
    const page = site.byPath[path];
    const kindWords: Record<string, string> = { text: "short text", "long-text": "long text", choice: "choice from a list", identifier: "identifier", date: "a date", "date-time": "date and time", time: "time", amount: "amount with a unit", duration: "duration", count: "whole number", number: "number", "yes-no": "yes / no", file: "file", group: "group" };
    const typeWords: Record<string, string> = { project: "Project", dataset: "Dataset", group: "Group", concept: "Data element", scenarios: "Scenarios", scenario: "Scenario", page: "Page" };
    const nav: Array<{ label: string; href: string; depth: number; active: boolean; kind: string }> = [];
    if (site.pages.length) {
        // Two levels only: sections (Home, Dataset, Scenarios, other folders) and their direct children. Deeper groups and
        // data elements are reached from the group page and the breadcrumbs; the top group of the open page is marked.
        nav.push({ label: "Home", href: u({}), depth: 0, active: path === "index.md", kind: "home" });
        const ds = site.concepts[""];
        if (ds) {
            nav.push({ label: "Dataset", href: u({ path: ds.path }), depth: 0, active: ds.path === path, kind: "dataset" });
            for (const k of site.children[""] ?? []) { const c = site.concepts[k]!; nav.push({ label: c.title, href: u({ path: c.path }), depth: 1, active: c.path === path || path.startsWith(`concepts/${k}/`), kind: c.type }); }
        }
        const sc = site.byPath["scenarios/index.md"];
        const scen = site.pages.filter(p => p.type === "scenario");
        if (sc || scen.length) nav.push({ label: "Scenarios", href: u({ path: sc?.path ?? scen[0]!.path }), depth: 0, active: sc?.path === path, kind: "scenarios" });
        for (const p of scen) nav.push({ label: p.title, href: u({ path: p.path }), depth: 1, active: p.path === path, kind: "scenario" });
        const folders = new Map<string, types.fhirStudio.SitePage[]>();
        for (const p of site.pages.filter(p => p.type === "page")) { const f = p.path.includes("/") ? p.path.slice(0, p.path.indexOf("/")) : ""; folders.set(f, [...(folders.get(f) ?? []), p]); }
        for (const [f, ps] of folders) {
            const idx = ps.find(p => p.path === `${f}/index.md`);
            if (f) nav.push({ label: idx?.title ?? f.replace(/[-_]/g, " ").replace(/^./, c => c.toUpperCase()), href: u({ path: (idx ?? ps[0]!).path }), depth: 0, active: idx?.path === path, kind: "section" });
            for (const p of ps.filter(p => p !== idx)) nav.push({ label: p.title, href: u({ path: p.path }), depth: f ? 1 : 0, active: p.path === path, kind: "page" });
        }
    }
    const crumbs: Array<{ label: string; href?: string }> = [{ label: site.title, href: u({}) }];
    if (page && path !== "index.md") {
        const segs = path.split("/"); let acc = "";
        for (let i = 0; i < segs.length - 1; i++) { acc += (acc ? "/" : "") + segs[i]; const ip = site.byPath[`${acc}/index.md`]; if (ip && ip.path !== path) crumbs.push({ label: ip.title, href: u({ path: ip.path }) }); }
        crumbs.push({ label: page.title });
    }
    const facts: Array<{ label: string; value: string }> = [];
    if (page) {
        const y = page.yaml;
        if (y.kind) facts.push({ label: "Kind of data", value: kindWords[y.kind] ?? String(y.kind) });
        if (Array.isArray(y.units) && y.units.length) facts.push({ label: "Units", value: y.units.map((x: any) => typeof x === "string" ? x : [x.unit, x.min != null || x.max != null ? `${x.min ?? ""}–${x.max ?? ""}` : ""].filter(Boolean).join(" ")).join(" · ") });
        if (Array.isArray(y.examples) && y.examples.length) facts.push({ label: "Examples", value: y.examples.join(" · ") });
        if (Array.isArray(y.choices) && y.choices.length) facts.push({ label: "Choices", value: y.choices.map((c: any) => c.label ?? c.code).join(" · ") });
        if (y["value-set"]) facts.push({ label: "Value set", value: String(y["value-set"]) });
        if (Array.isArray(y.synonyms) && y.synonyms.length) facts.push({ label: "Also called", value: y.synonyms.join(", ") });
        if (y.status) facts.push({ label: "Status", value: String(y.status) });
        if (y.decor?.id) facts.push({ label: "ART-DECOR", value: `${y.decor.iddisplay ? y.decor.iddisplay + " · " : ""}${y.decor.id}${y.decor.effective ? " · " + y.decor.effective : ""}` });
        if (y.source) facts.push({ label: "Source", value: String(y.source) });
    }
    const usedIn = page && (page.type === "concept" || page.type === "group") ? (site.usedIn[page.key] ?? []).map(x => ({ label: site.byPath[`scenarios/${x.scenario}.md`]?.title ?? x.scenario, href: u({ path: `scenarios/${x.scenario}.md` }), rule: x.rule })) : [];
    const linkedFrom = page ? (site.linkedFrom[page.path] ?? []).filter(p => site.byPath[p] && !(page.type === "concept" && site.byPath[p]!.type === "scenario")).map(p => ({ label: site.byPath[p]!.title, href: u({ path: p }) })) : [];
    // Markdown → HTML, raw HTML escaped; .md links become in-canvas links to their page.
    const dirOf = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
    const norm = (p: string) => { const out: string[] = []; for (const s of p.split("/")) { if (!s || s === ".") continue; if (s === "..") out.pop(); else out.push(s); } return out.join("/"); };
    const md = (text: string) => Bun.markdown.html(text, { tagFilter: true, noHtmlBlocks: true, noHtmlSpans: true } as any)
        .replace(/<a href="([^"]+\.md)(#[^"]*)?">/g, (_m, href) => /^[a-z]+:/i.test(href) ? `<a href="${href}">` : `<a href="${u({ path: norm(`${dirOf}/${href}`) })}" data-canvas-open="replace">`)
        .replace(/<h1>[\s\S]*?<\/h1>\s*/, "");
    const rules: Array<{ key: string; label: string; depth: number; rule: string; conf: string; href: string }> = [];
    if (page?.type === "scenario") {
        const items = page.yaml.items && typeof page.yaml.items === "object" ? page.yaml.items as Record<string, unknown> : {};
        const walk = (key: string, depth: number) => { for (const k of site.children[key] ?? []) { if (!(k in items)) continue; const r = ctx.fns.fhirStudio.siteRule({ rule: items[k] }); rules.push({ key: k, label: site.concepts[k]!.title, depth, rule: r.words + (r.max === "*" ? " · several" : ""), conf: r.conf, href: u({ path: site.concepts[k]!.path }) }); walk(k, depth + 1); } };
        walk("", 0);
        for (const k of Object.keys(items)) if (!site.concepts[k]) rules.push({ key: k, label: k, depth: 0, rule: "not in the dataset", conf: "error", href: "" });
    }
    const allFindings = site.pages.length ? ctx.fns.fhirStudio.siteCheck({ site }) : [];
    const findings = tab === "check" ? allFindings.map(f => ({ ...f, title: site.byPath[f.path]?.title ?? f.path, href: u({ path: f.path }) })) : [];
    const tabs: Array<{ id: string; label: string; href: string }> = [["read", "Read"], ...(page?.type === "scenario" ? [["rules", "Rules"]] : []), ["source", "Source"]].map(([id, label]) => ({ id: id!, label: label!, href: u({ path, tab: id }) }));
    // After fhirStudio.siteBuild the generated Questionnaires are project drafts: list this page's artefacts.
    const pid = String(site.byPath["index.md"]?.yaml.id ?? P).replace(/[^A-Za-z0-9-.]/g, "-").slice(0, 40);
    const drafts = page ? await ctx.fns.fhirStudio.qDrafts({ project: P }) : [];
    const has = (url: string) => drafts.some(d => d.url === url);
    const qv = (url: string, tab?: string, anchor?: string) => ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url, ...(tab ? { tab } : {}) } }) + (anchor ? `#q-${anchor}` : "");
    const libUrl = `${site.canonical}/Questionnaire/${pid}-library`;
    const artefacts: Array<{ label: string; kind: string; href: string }> = [];
    if (page?.type === "scenario") {
        const u2 = `${site.canonical}/Questionnaire/${pid}-${page.key}`;
        if (has(u2)) artefacts.push({ label: "Live form", kind: "Questionnaire", href: qv(u2, "form") }, { label: "Requirements", kind: "Questionnaire", href: qv(u2, "reqs") }, { label: "JSON", kind: "Questionnaire", href: qv(u2, "json") });
    } else if (page && (page.type === "concept" || page.type === "group" || page.type === "dataset") && has(libUrl)) {
        artefacts.push({ label: page.type === "dataset" ? "Library" : `Library item ${page.key}`, kind: "Questionnaire", href: qv(libUrl, "defs", page.key || undefined) });
        for (const x of page.type === "dataset" ? [] : site.usedIn[page.key] ?? []) { const su = `${site.canonical}/Questionnaire/${pid}-${x.scenario}`; if (has(su)) artefacts.push({ label: `${site.byPath[`scenarios/${x.scenario}.md`]?.title ?? x.scenario} form`, kind: "Questionnaire", href: qv(su, "form") }); }
    } else if (page?.type === "project" || page?.type === "scenarios") {
        for (const d of drafts.filter(d => d.url.startsWith(`${site.canonical}/Questionnaire/${pid}-`))) artefacts.push({ label: d.title, kind: d.role, href: qv(d.url) });
    }
    let source = "";
    if (tab === "source" && page) { const { dir } = await ctx.fns.fhirStudio.siteLoad({ project: P }).then(r => ({ dir: r.dir })); source = await Bun.file(`${dir}/${path}`).text().catch(() => ""); }
    const model = {
        project: P, empty: !site.pages.length, missing: !!site.pages.length && !page, path, tab,
        title: page?.title ?? (site.pages.length ? "Page not found" : "No site yet"), meta: page ? `${typeWords[page.type] ?? page.type} · ${path}` : "",
        crumbs, nav, tabs, facts, artefacts, bodyHtml: page && tab === "read" ? md(page.body) : "", usedIn, linkedFrom, rules, findings,
        source, importHref: "/fhirStudio/siteImport",
        siteTitle: site.title || P, homeHref: u({}),
        views: [
            { label: "Pages", href: u({ path: tab === "check" ? "index.md" : path }), active: tab !== "check", count: String(site.pages.length) },
            { label: "Map", href: ctx.fns.rpc.url({ fn: "fhirStudio.siteMapView", params: { project: P } }), active: false },
            { label: "Check", href: u({ tab: "check" }), active: tab === "check", count: `${allFindings.filter(f => f.level === "error").length} · ${allFindings.filter(f => f.level === "warning").length}` },
        ],
        back: { label: "FHIR artefacts →", href: ctx.fns.rpc.url({ fn: "fhirStudio.qCatalogView", params: { project: P } }) },
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.siteDraw(model);
}

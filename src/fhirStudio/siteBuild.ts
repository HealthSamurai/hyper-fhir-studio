/**
 * Builds a project's site: FHIR Questionnaires into the project drafts and a static HTML website into `site/dist`
 *
 * Reads `<project dir>/site` (fhirStudio.siteLoad), runs fhirStudio.siteCheck, generates the Library and Scenario
 * Questionnaires (fhirStudio.siteToFhir) and saves them as drafts with qSave (replacing earlier builds), so the
 * Questionnaires catalogue, qView and the live form show them. Then writes `site/dist/`: one HTML page per Markdown
 * page (same left menu and facts as siteView, plain links between pages, no scripts), `fhir/*.json` for every
 * generated resource, and `check.html`. The dist folder is self-contained and can be hosted anywhere.
 * @param opts.project Project name
 * @param opts.drafts Also save the Questionnaires as project drafts @default true
 * @returns { dist, pages, resources, errors, warnings, issues }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; drafts?: boolean }): Promise<{ dist: string; pages: number; resources: string[]; errors: number; warnings: number; issues: string[] }> {
    const { dir, site } = await ctx.fns.fhirStudio.siteLoad({ project: opts.project });
    if (!site.pages.length) throw new Error(`siteBuild: project ${opts.project} has no site pages in ${dir}`);
    const { mkdir, rm } = await import("node:fs/promises");
    const findings = ctx.fns.fhirStudio.siteCheck({ site });
    const fhir = ctx.fns.fhirStudio.siteToFhir({ site, id: String(site.byPath["index.md"]?.yaml.id ?? opts.project) });
    const resources = [fhir.library, ...fhir.scenarios];
    if (opts.drafts !== false) {
        const drafts = await ctx.fns.fhirStudio.qDrafts({ project: opts.project });
        for (const q of resources) {
            const old = drafts.find(d => d.id === q.id);
            await ctx.fns.fhirStudio.qSave({ project: opts.project, questionnaire: q, expectedHash: old?.hash });
        }
    }
    const dist = `${dir}/dist`;
    await rm(dist, { recursive: true, force: true });
    await mkdir(`${dist}/fhir`, { recursive: true });
    for (const q of resources) await Bun.write(`${dist}/fhir/Questionnaire-${q.id}.json`, JSON.stringify(q, null, 2));
    // Static pages: render the same model as the canvas view, then turn rpc links into relative .html links.
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const toHtml = (p: string) => p.replace(/\.md$/, ".html");
    const rel = (from: string, to: string) => { const a = from.split("/").slice(0, -1), b = to.split("/"); let i = 0; while (i < a.length && a[i] === b[i]) i++; return [...a.slice(i).map(() => ".."), ...b.slice(i)].join("/") || "index.html"; };
    const pagesOut = [...site.pages.map(p => p.path), "check.md"];
    for (const path of pagesOut) {
        const isCheck = path === "check.md";
        const m: any = await ctx.fns.fhirStudio.siteView({ project: opts.project, path: isCheck ? "index.md" : path, tab: isCheck ? "check" : "read", onlyModel: true });
        m.views = [{ label: "Pages", href: "index.md", active: !isCheck }, { label: "Check", href: "check.md", active: isCheck, count: m.views?.[2]?.count }];
        m.back = { label: "Library JSON", href: `fhir/Questionnaire-${fhir.library.id}.json` };
        m.tabs = []; m.artefacts = [];
        let html = ctx.fns.fhirStudio.siteDraw(m);
        // rpc page links → relative static links; json/check links stay relative to the root.
        html = html.replace(/href="(\/rpc\/fhirStudio\.siteView[^"]*)"/g, (_x, href: string) => {
            const q = decodeURIComponent(href.split("?")[1] ?? "{}").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
            let target = "index.md"; try { target = JSON.parse(q).path ?? "index.md"; } catch { /* home */ }
            return `href="${esc(rel(path, toHtml(target)))}"`;
        }).replace(/href="((?:index|check)\.md|fhir\/[^"]+)"/g, (_x, href: string) => `href="${esc(rel(path, toHtml(href)))}"`).replace(/ data-canvas-open="replace"/g, "");
        const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.title)} — ${esc(site.title)}</title>
<style>html,body{margin:0;height:100%}body{background:#fff}</style></head><body>${html}</body></html>`;
        const file = `${dist}/${toHtml(path)}`;
        await mkdir(file.slice(0, file.lastIndexOf("/")), { recursive: true });
        await Bun.write(file, doc);
    }
    try { ctx.fns.procs.events.refresh({ topic: "fhirStudio" }); } catch { /* no live listeners */ }
    return { dist, pages: pagesOut.length, resources: resources.map(r => r.url), errors: findings.filter(f => f.level === "error").length, warnings: findings.filter(f => f.level === "warning").length, issues: fhir.issues };
}

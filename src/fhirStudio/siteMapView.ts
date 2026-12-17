/**
 * Shows a whole site project on one page for navigation: the dataset tree against every scenario, plus all other pages
 *
 * Rows are the dataset concepts in tree order (groups and data elements, indented), with kind of data and examples;
 * one column per scenario shows that scenario's rule for the concept in words (must, required, if known, only if,
 * never, calculated, or empty when the scenario leaves it out). Every row, cell and column header opens the page in
 * fhirStudio.siteView. Drawn in the same documentation-site frame as siteView (top bar Pages · Map · Check, tree on
 * the left). Above the grid: counts (concepts, scenarios, check errors and warnings) and links to the home
 * page and other pages. A filter narrows rows by title or key (plain GET form, no scripts).
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.q Filter rows by concept title or key (substring, case-insensitive)
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q?: string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project;
    const { site } = await ctx.fns.fhirStudio.siteLoad({ project: P });
    const page = (path: string, tab?: string) => ctx.fns.rpc.url({ fn: "fhirStudio.siteView", params: { project: P, ...(path !== "index.md" ? { path } : {}), ...(tab ? { tab } : {}) } });
    const kindWords: Record<string, string> = { text: "text", "long-text": "long text", choice: "choice", identifier: "identifier", date: "date", "date-time": "date + time", time: "time", amount: "amount", duration: "duration", count: "whole number", number: "number", "yes-no": "yes / no", file: "file", group: "group" };
    const scenarios = site.pages.filter(p => p.type === "scenario").map(p => ({ key: p.key, title: p.title, href: page(p.path), rulesHref: page(p.path, "rules"),
        items: p.yaml.items && typeof p.yaml.items === "object" ? p.yaml.items as Record<string, unknown> : {} }));
    const needle = (opts.q ?? "").trim().toLowerCase();
    const rows: Array<{ key: string; title: string; depth: number; group: boolean; kind: string; examples: string; href: string; cells: Array<{ text: string; conf: string; repeats: boolean }> }> = [];
    const walk = (key: string, depth: number) => {
        for (const k of site.children[key] ?? []) {
            const c = site.concepts[k]!;
            const cells = scenarios.map(s => {
                if (!(k in s.items)) return { text: "", conf: "", repeats: false };
                const r = ctx.fns.fhirStudio.siteRule({ rule: s.items[k] });
                return { text: r.words, conf: r.conf, repeats: r.max !== "1" && r.max !== "0" };
            });
            if (!needle || c.title.toLowerCase().includes(needle) || k.toLowerCase().includes(needle))
                rows.push({ key: k, title: c.title, depth, group: c.type === "group", kind: c.type === "group" ? "" : kindWords[String(c.yaml.kind ?? "")] ?? String(c.yaml.kind ?? "?"),
                    examples: Array.isArray(c.yaml.examples) ? c.yaml.examples.slice(0, 2).join(" · ") : Array.isArray(c.yaml.choices) ? c.yaml.choices.slice(0, 3).map((x: any) => x.label ?? x.code).join(" · ") : "", href: page(c.path), cells });
            walk(k, depth + 1);
        }
    };
    walk("", 0);
    const findings = site.pages.length ? ctx.fns.fhirStudio.siteCheck({ site }) : [];
    const other = site.pages.filter(p => p.type === "page" || p.type === "project" || p.type === "scenarios" || p.type === "dataset").map(p => ({ title: p.type === "project" ? "Home" : p.title, href: page(p.path) }));
    const sv: any = await ctx.fns.fhirStudio.siteView({ project: P, onlyModel: true });
    const model = {
        project: P, empty: !site.pages.length, title: site.title, q: opts.q ?? "",
        frame: { siteTitle: sv.siteTitle, homeHref: sv.homeHref, back: sv.back, nav: sv.nav.map((n: any) => ({ ...n, active: false })),
            views: sv.views.map((v: any) => ({ ...v, active: v.label === "Map", href: v.label === "Pages" ? page("index.md") : v.href })) },
        stats: [
            { label: "data elements", value: String(Object.values(site.concepts).filter(c => c.type === "concept").length) },
            { label: "groups", value: String(Object.values(site.concepts).filter(c => c.type === "group").length) },
            { label: "scenarios", value: String(scenarios.length) },
            { label: "errors", value: String(findings.filter(f => f.level === "error").length), href: page("index.md", "check") },
            { label: "warnings", value: String(findings.filter(f => f.level === "warning").length), href: page("index.md", "check") },
        ],
        other, scenarios: scenarios.map(s => ({ title: s.title, href: s.rulesHref, count: Object.keys(s.items).length })), rows,
        formAction: "/rpc/fhirStudio.siteMapView", siteHref: page("index.md"),
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.siteMapDraw(model);
}

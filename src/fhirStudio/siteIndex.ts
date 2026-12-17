/**
 * Builds a Site from page files: types pages by folder, assembles the dataset tree, scenario usage and backlinks
 *
 * Pure (no disk). Folder grammar, overridable with `type:` in the YAML: `index.md` at the root = project;
 * `concepts/index.md` = dataset (concept key ""); `concepts/<a>/<b>/index.md` = group `a/b`; `concepts/<a>/<b>.md` =
 * item `a/b`; `scenarios/index.md` = scenarios; `scenarios/<s>.md` = scenario; anything else = page. Children follow
 * `order:` in the group's YAML (slugs), then the rest by name. Links are Markdown links to `.md` files, resolved
 * relative to the page; scenario `items:` keys add "used in" edges.
 * @param opts.files Page files: path inside the site folder and text
 * @returns Site
 */
export default function (ctx: Context, _session: Session | null, opts: { files: Array<{ path: string; text: string }> }): types.fhirStudio.Site {
    const norm = (p: string) => { const out: string[] = []; for (const s of p.split("/")) { if (!s || s === ".") continue; if (s === "..") out.pop(); else out.push(s); } return out.join("/"); };
    const dir = (p: string) => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
    const pages: types.fhirStudio.SitePage[] = [];
    for (const f of [...opts.files].sort((a, b) => a.path.localeCompare(b.path))) {
        if (!f.path.endsWith(".md")) continue;
        const parsed = ctx.fns.fhirStudio.siteParse({ text: f.text, path: f.path });
        const p = f.path; let type = "page", key = p;
        if (p === "index.md") type = "project";
        else if (p === "concepts/index.md") { type = "dataset"; key = ""; }
        else if (p.startsWith("concepts/") && p.endsWith("/index.md")) { type = "group"; key = p.slice(9, -9); }
        else if (p.startsWith("concepts/")) { type = "concept"; key = p.slice(9, -3); }
        else if (p === "scenarios/index.md") type = "scenarios";
        else if (p.startsWith("scenarios/")) { type = "scenario"; key = p.slice(10, -3); }
        if (typeof parsed.yaml.type === "string") type = parsed.yaml.type;
        const links = [...parsed.body.matchAll(/\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g)].filter(m => !/^[a-z]+:/i.test(m[1]!)).map(m => norm(`${dir(p)}/${m[1]}`));
        const title = String(parsed.yaml.title ?? (/^# +(.+)$/m.exec(parsed.body)?.[1] ?? key.split("/").pop() ?? p));
        const lead = parsed.lead.replace(/<!--[\s\S]*?-->/g, "").replace(/^# +.+$/m, "").trim();
        pages.push({ path: p, type, key, title, yaml: parsed.yaml, body: parsed.body, lead, sections: parsed.sections, links: [...new Set(links)] });
    }
    const byPath = Object.fromEntries(pages.map(p => [p.path, p]));
    const concepts: Record<string, types.fhirStudio.SitePage> = {};
    for (const p of pages) if (p.type === "dataset" || p.type === "group" || p.type === "concept") concepts[p.key] = p;
    const children: Record<string, string[]> = {};
    for (const k of Object.keys(concepts)) if (k) { const parent = k.includes("/") ? k.slice(0, k.lastIndexOf("/")) : ""; (children[parent] ??= []).push(k); }
    for (const [parent, kids] of Object.entries(children)) {
        const order: string[] = Array.isArray(concepts[parent]?.yaml.order) ? concepts[parent]!.yaml.order.map(String) : [];
        const rank = (k: string) => { const i = order.indexOf(k.split("/").pop()!); return i < 0 ? 1e6 : i; };
        kids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    }
    const usedIn: Record<string, Array<{ scenario: string; rule: string }>> = {};
    const linkedFrom: Record<string, string[]> = {};
    for (const p of pages) {
        for (const l of p.links) (linkedFrom[l] ??= []).push(p.path);
        if (p.type !== "scenario" || !p.yaml.items || typeof p.yaml.items !== "object") continue;
        for (const [k, rule] of Object.entries(p.yaml.items)) {
            (usedIn[k] ??= []).push({ scenario: p.key, rule: ctx.fns.fhirStudio.siteRule({ rule }).words });
            const target = concepts[k]?.path; if (target) (linkedFrom[target] ??= []).push(p.path);
        }
    }
    for (const k of Object.keys(linkedFrom)) linkedFrom[k] = [...new Set(linkedFrom[k])];
    const project = byPath["index.md"];
    return { title: project?.title ?? "Site", canonical: String(project?.yaml.canonical ?? "https://example.org/fhir").replace(/\/$/, ""), pages, byPath, concepts, children, usedIn, linkedFrom };
}

/**
 * Checks a site the way a clinician reviewer would, and reports problems in plain words
 *
 * Pure. Errors: a link to a page that does not exist; a scenario rule for an item that is not in the dataset; a rule
 * that cannot be read; an item without a kind. Warnings: a choice with neither choices nor a value set yet (open for the terminologist), an item
 * without a description, an amount without units, an item with no example, a concept no scenario uses, a mandatory
 * (M) item under a parent group the scenario leaves out. Each finding names the page so a view can link to it.
 * @param opts.site Site from fhirStudio.siteIndex
 * @returns Findings with level, page path and message, errors first
 */
export default function (ctx: Context, _session: Session | null, opts: { site: types.fhirStudio.Site }): Array<{ level: "error" | "warning"; path: string; message: string }> {
    const S = opts.site, out: Array<{ level: "error" | "warning"; path: string; message: string }> = [];
    const add = (level: "error" | "warning", path: string, message: string) => out.push({ level, path, message });
    for (const p of S.pages) for (const l of p.links) if (!S.byPath[l]) add("error", p.path, `links to ${l}, which does not exist`);
    for (const [key, p] of Object.entries(S.concepts)) {
        if (p.type !== "concept") continue;
        const y = p.yaml;
        if (!y.kind) add("error", p.path, "no kind of data (date, amount, choice…)");
        if (y.kind === "choice" && !(Array.isArray(y.choices) && y.choices.length) && !y["value-set"]) add("warning", p.path, "a choice without a choice list or value set yet (for the terminologist)");
        if (!p.lead || p.lead === p.title) add("warning", p.path, "no description of what it means");
        if (y.kind === "amount" && !(Array.isArray(y.units) && y.units.length)) add("warning", p.path, "an amount without units");
        if (!(Array.isArray(y.examples) && y.examples.length) && y.kind !== "choice" && y.kind !== "yes-no") add("warning", p.path, "no example");
        if (!S.usedIn[key]?.length) add("warning", p.path, "not used in any scenario");
    }
    for (const p of S.pages.filter(p => p.type === "scenario")) {
        const items = p.yaml.items && typeof p.yaml.items === "object" ? p.yaml.items as Record<string, unknown> : {};
        if (!Object.keys(items).length) add("error", p.path, "the scenario lists no items");
        for (const [k, rule] of Object.entries(items)) {
            if (!S.concepts[k]) { add("error", p.path, `uses "${k}", which is not in the dataset`); continue; }
            const r = ctx.fns.fhirStudio.siteRule({ rule });
            if (!r.ok) add("error", p.path, `cannot read the rule for "${k}": ${JSON.stringify(rule)}`);
            const parent = k.includes("/") ? k.slice(0, k.lastIndexOf("/")) : "";
            if (r.conf === "M" && parent && !(parent in items)) add("warning", p.path, `"${k}" is a must, but its group "${parent}" is not in the scenario`);
        }
    }
    return out.sort((a, b) => (a.level === b.level ? 0 : a.level === "error" ? -1 : 1) || a.path.localeCompare(b.path));
}

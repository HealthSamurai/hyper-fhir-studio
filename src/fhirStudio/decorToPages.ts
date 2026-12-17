/**
 * Converts an ART-DECOR dataset and its transactions (API `$extract` JSON) into site pages: Markdown with YAML on top
 *
 * Pure. Dataset → `concepts/index.md`; a group concept → folder with `index.md`; an item → `<slug>.md` (slug from
 * shortName). DECOR fields land where a clinician reads them: name → title, desc → lead text, rationale → `## Why`,
 * operationalization → `## Use`, comment → `## Notes`, source → `## Source`; valueDomain type → `kind` in plain words,
 * examples, units (quantity properties), conceptList → inline `choices`, value set → `value-set` canonical;
 * id/effectiveDate kept under `decor:` for the round trip. Each transaction → `scenarios/<slug>.md` whose `items:` map
 * concept keys to ART-DECOR rules (`M 1..1`, `R 0..*`, `C 0..1`, `NP`). Also writes the home page and the scenario list.
 * @param opts.title Project title for the home page
 * @param opts.id Short project id (letters, digits, dashes) used for generated FHIR ids
 * @param opts.canonical Canonical base for generated FHIR resources
 * @param opts.dataset ART-DECOR dataset `$extract` JSON
 * @param opts.transactions ART-DECOR transaction `$extract` JSON documents (one per scenario)
 * @param opts.source Where the content came from (shown on the home page)
 * @param opts.language Preferred language for names and texts @default "en-US"
 * @returns Files: path inside the site folder and text
 */
export default function (_ctx: Context, _session: Session | null, opts: { title: string; id: string; canonical: string; dataset: any; transactions?: any[]; source?: string; language?: string }): Array<{ path: string; text: string }> {
    const lang = opts.language ?? "en-US";
    const txt = (v: any): string => {
        const arr = Array.isArray(v) ? v : v ? [v] : [];
        const hit = arr.find((x: any) => x?.language === lang) ?? arr[0];
        const s = typeof hit === "string" ? hit : String(hit?.["#text"] ?? "");
        return s.replace(/<\/p>\s*<p>|<br\s*\/?>/gi, "\n\n").replace(/<b>([^<]*)<\/b>/gi, "**$1**").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+\n/g, "\n").trim();
    };
    const slug = (c: any) => String(c.shortName || txt(c.name) || c.id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
    const kinds: Record<string, string> = { string: "text", text: "long-text", code: "choice", ordinal: "choice", identifier: "identifier", date: "date", datetime: "date-time", time: "time", quantity: "amount", duration: "duration", count: "count", decimal: "number", boolean: "yes-no", blob: "file", complex: "group" };
    const day = (s: any) => typeof s === "string" ? s.slice(0, 10) : undefined;
    const yaml = (o: Record<string, any>) => Bun.YAML.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length))), null, 2).replace(/[ \t]+$/gm, "").trim();
    const page = (y: Record<string, any>, body: string) => `---\n${yaml(y)}\n---\n${body.trim()}\n`;
    const sections = (c: any) => [["Why", c.rationale], ["Use", c.operationalization], ["Notes", c.comment], ["Source", c.source]]
        .map(([h, v]) => [h, txt(v)]).filter(([, v]) => v).map(([h, v]) => `\n## ${h}\n${v}\n`).join("");
    const files: Array<{ path: string; text: string }> = [];
    const keyOf = new Map<string, string>();
    const walk = (cs: any[], parent: string) => {
        for (const c of cs ?? []) {
            const key = parent ? `${parent}/${slug(c)}` : slug(c);
            keyOf.set(String(c.id), key);
            const decor = { id: c.id, effective: day(c.effectiveDate), iddisplay: c.iddisplay };
            const status = c.statusCode;
            const lead = txt(c.desc) === txt(c.name) ? "" : txt(c.desc); // a desc that only repeats the name says nothing
            if (c.type === "group") {
                const kids = (c.concept ?? []) as any[];
                const list = kids.map(k => `- [${txt(k.name) || slug(k)}](${k.type === "group" ? `${slug(k)}/index.md` : `${slug(k)}.md`})${txt(k.desc) && txt(k.desc) !== txt(k.name) ? ` — ${txt(k.desc).split("\n")[0]}` : ""}`).join("\n");
                files.push({ path: `concepts/${key}/index.md`, text: page({ title: txt(c.name) || slug(c), kind: "group", status, order: kids.map(slug), decor }, `${lead ? lead + "\n\n" : ""}${list}${sections(c)}`) });
                walk(kids, key);
            } else {
                const vd = (c.valueDomain ?? [])[0] ?? {};
                const kind = kinds[String(vd.type ?? "string")] ?? "text";
                const examples = [...(vd.example ?? []), ...(c.example ?? [])].map((e: any) => String(e?.["#text"] ?? e ?? "").trim()).filter(Boolean);
                const units = (vd.property ?? []).filter((p: any) => p.unit).map((p: any) => p.minInclude || p.maxInclude || p.fractionDigits ? { unit: p.unit, min: p.minInclude, max: p.maxInclude, decimals: p.fractionDigits } : p.unit);
                const choices = ((vd.conceptList ?? [])[0]?.concept ?? []).map((o: any) => ({ code: String(txt(o.name) || o.id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), label: txt(o.name) || String(o.id) }));
                const vs = (c.valueSet ?? [])[0];
                files.push({ path: `concepts/${key}.md`, text: page({ title: txt(c.name) || slug(c), kind, status, synonyms: (c.synonym ?? []).map(txt).filter(Boolean), units, examples, choices, "value-set": vs ? (vs.canonicalUri || `urn:oid:${vs.id}`) : undefined, decor }, `${lead || "<!-- What does it mean? Add a description for clinicians. -->"}${sections(c)}`) });
            }
        }
    };
    const ds = opts.dataset ?? {};
    const top = (ds.concept ?? []) as any[];
    walk(top, "");
    files.push({ path: "concepts/index.md", text: page({ title: txt(ds.name) || "Dataset", status: ds.statusCode, order: top.map(slug), decor: { id: ds.id, effective: day(ds.effectiveDate) } },
        `${txt(ds.desc)}\n\n${top.map(c => `- [${txt(c.name) || slug(c)}](${c.type === "group" ? `${slug(c)}/index.md` : `${slug(c)}.md`})`).join("\n")}`) });
    const scen: Array<{ slug: string; title: string; desc: string; n: number }> = [];
    for (const t of opts.transactions ?? []) {
        const title = txt(t.name) || String(t.transactionId ?? t.id);
        const s = title.toLowerCase().replace(/^create an? /, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "scenario";
        const items: Record<string, any> = {};
        const take = (cs: any[], parent: string) => {
            for (const c of cs ?? []) {
                const key = keyOf.get(String(c.id)) ?? (parent ? `${parent}/${slug(c)}` : slug(c));
                const conf = c.isMandatory === "true" || c.isMandatory === true ? "M" : String(c.conformance || "O");
                const count = `${c.minimumMultiplicity ?? (conf === "M" ? 1 : 0)}..${c.maximumMultiplicity ?? 1}`;
                const cond = txt(c.condition?.[0]?.desc ?? c.condition?.[0]);
                items[key] = conf === "NP" ? "NP" : cond ? { [conf]: cond, count } : `${conf} ${count}`;
                take(c.concept ?? [], key);
            }
        };
        take(t.concept ?? [], "");
        scen.push({ slug: s, title, desc: txt(t.desc), n: Object.keys(items).length });
        files.push({ path: `scenarios/${s}.md`, text: page({ title, status: t.statusCode, actors: undefined, items, decor: { id: t.transactionId ?? t.id, effective: day(t.transactionEffectiveDate ?? t.effectiveDate), type: t.transactionType } },
            `${txt(t.desc) && txt(t.desc) !== title ? txt(t.desc) : `The data the ${title.replace(/^Create an? /i, "").toLowerCase()} needs: which items, and how strict each one is.`}\n\nRules: **must** = always filled · **if known** = fill when available · **only if** = depends on another answer · **never** = not allowed here.`) });
    }
    files.push({ path: "scenarios/index.md", text: page({ title: "Scenarios" }, `Each scenario is one use case. It picks items from the [dataset](../concepts/index.md) and says how strict each one is.\n\n${scen.map(s => `- [${s.title}](${s.slug}.md) — ${s.n} items`).join("\n")}`) });
    files.push({ path: "index.md", text: page({ title: opts.title, id: opts.id, canonical: opts.canonical, source: opts.source, status: "draft" },
        `# ${opts.title}\n\n${txt(ds.desc) || "A clinical data set and its use cases."}\n\n## The model\n- [Dataset](concepts/index.md) — ${keyOf.size} concepts in ${top.length} top groups\n- [Scenarios](scenarios/index.md) — ${scen.map(s => `[${s.title}](scenarios/${s.slug}.md)`).join(" · ")}\n\n## How to read this site\nEvery page is a Markdown file with facts on top (YAML). Folders under *concepts* are groups; files are data elements. Scenarios say which elements a use case needs and how strict each one is.${opts.source ? `\n\nImported from ${opts.source}.` : ""}`) });
    return files;
}

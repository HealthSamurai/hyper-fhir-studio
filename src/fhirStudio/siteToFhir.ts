/**
 * Generates FHIR Questionnaires from a site: the dataset as a Library, each scenario as a Scenario Questionnaire
 *
 * Pure. Library: SDC modular-library profile + question-library useContext (fhirStudio.qRole → Library); one item per
 * concept with linkId = concept key, text = title, type from `kind`, answerOption from inline `choices`, answerValueSet
 * from `value-set` (a choice with neither becomes open-choice), the page's narrative (lead + Why / Use / Notes …) as a
 * help display item with plain text and a rendering-markdown copy, the site page path as extension site-page (also on
 * each Questionnaire), entryFormat from the example, unitOption from units; no
 * required/repeats (the dataset leaves them to scenarios). Scenario: the questionnaire-scenario extension (→ Scenario);
 * only the items listed in `items:`, nested like the dataset, each with item.definition = `<library url>#<key>`;
 * M/R/O/C → required = min ≥ 1 and the parent is present, repeats = max ≠ 1; NP and items without a rule are left out;
 * `calc` items are readOnly; R adds the "if known" hint; C keeps its condition as a hint and, when the rule has
 * `when: "<key> <op> <value>"`, becomes enableWhen on that concept (choice code, yes/no, number, date or text answer).
 * @param opts.site Site from fhirStudio.siteIndex
 * @param opts.id Short project id used for resource ids @default "site"
 * @returns { library, scenarios, issues }
 */
export default function (ctx: Context, _session: Session | null, opts: { site: types.fhirStudio.Site; id?: string }): { library: any; scenarios: any[]; issues: string[] } {
    const S = opts.site, base = S.canonical, pid = String(opts.id ?? S.byPath["index.md"]?.yaml.id ?? "site").replace(/[^A-Za-z0-9-.]/g, "-").slice(0, 40);
    const issues: string[] = [];
    const types: Record<string, string> = { text: "string", "long-text": "text", choice: "choice", identifier: "string", date: "date", "date-time": "dateTime", time: "time", amount: "quantity", duration: "quantity", count: "integer", number: "decimal", "yes-no": "boolean", file: "attachment", group: "group", url: "url" };
    const SDC = "http://hl7.org/fhir/StructureDefinition";
    const SITE_PAGE = "https://fhir-studio.dev/StructureDefinition/site-page";
    const ext = (url: string, value: Record<string, any>) => ({ url, ...value });
    const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`#>]/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const libUrl = `${base}/Questionnaire/${pid}-library`;
    const item = (key: string): any => {
        const p = S.concepts[key]!; const y = p.yaml;
        const kind = String(y.kind ?? (p.type === "group" ? "group" : "text"));
        const type = types[kind] ?? (issues.push(`${p.path}: unknown kind "${kind}", used text`), "string");
        const it: any = { linkId: key, text: p.title, type };
        const extension: any[] = [];
        if (type === "quantity" && Array.isArray(y.units)) for (const u of y.units) { const code = typeof u === "string" ? u : u?.unit; if (code) extension.push(ext(`${SDC}/questionnaire-unitOption`, { valueCoding: { system: "http://unitsofmeasure.org", code, display: code } })); }
        if (Array.isArray(y.examples) && y.examples.length && type !== "group") extension.push(ext(`${SDC}/entryFormat`, { valueString: `e.g. ${y.examples.join(", ")}` }));
        if (y.decor?.id) extension.push(ext("http://art-decor.org/fhir/questionnaire/StructureDefinition/ArtDecorDefinitionSource", { valueString: `${y.decor.id}${y.decor.effective ? "--" + String(y.decor.effective).replace(/-/g, "") : ""}` }));
        if (type === "choice" && Array.isArray(y.choices) && y.choices.length) it.answerOption = y.choices.map((c: any) => ({ valueCoding: { system: `${base}/CodeSystem/${pid}-${key.replace(/\//g, "-")}`, code: String(c.code ?? c.label), display: String(c.label ?? c.code) } }));
        else if (type === "choice" && typeof y["value-set"] === "string") it.answerValueSet = y["value-set"];
        else if (type === "choice") it.type = "open-choice";
        const kids = (S.children[key] ?? []).map(item);
        const secs = Object.entries(p.sections).filter(([h, v]) => v && h !== "Source").map(([h, v]) => `**${h}.** ${v}`);
        const narrative = [p.lead.split(/\n- \[/)[0]!.trim(), ...secs].filter(Boolean).join("\n\n");
        extension.push(ext(SITE_PAGE, { valueString: p.path }));
        it.extension = extension;
        const helpItem = narrative && narrative !== p.title ? [{ linkId: `${key}.help`, text: plain(narrative), _text: { extension: [ext(`${SDC}/rendering-markdown`, { valueMarkdown: narrative })] }, type: "display", extension: [ext(`${SDC}/questionnaire-itemControl`, { valueCodeableConcept: { coding: [{ system: "http://hl7.org/fhir/questionnaire-item-control", code: "help" }] } })] }] : [];
        if (type === "group") it.item = [...helpItem, ...kids]; else if (helpItem.length) it.item = helpItem;
        if (type === "group" && !it.item.length) { it.type = "display"; delete it.item; }
        return it;
    };
    const top = S.children[""] ?? [];
    const library = {
        resourceType: "Questionnaire", id: `${pid}-library`, url: libUrl, version: String(S.byPath["index.md"]?.yaml.version ?? "0.1.0"), name: `${pid.replace(/[^A-Za-z0-9]/g, "")}Library`,
        title: /dataset/i.test(S.concepts[""]?.title ?? "") ? S.concepts[""]!.title : `${S.concepts[""]?.title ?? S.title} — dataset`, status: "draft", experimental: true,
        description: plain(S.concepts[""]?.lead ?? "") || `Dataset of ${S.title}`,
        meta: { profile: ["http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-modular-library"] },
        extension: [ext(SITE_PAGE, { valueString: S.concepts[""]?.path ?? "concepts/index.md" })],
        useContext: [{ code: { system: "http://terminology.hl7.org/CodeSystem/usage-context-type", code: "workflow" }, valueCodeableConcept: { coding: [{ system: "http://hl7.org/fhir/uv/sdc/CodeSystem/temp", code: "question-library" }] } }],
        item: top.map(item),
    };
    const scenarios = S.pages.filter(p => p.type === "scenario").map(p => {
        const rules: Record<string, any> = p.yaml.items && typeof p.yaml.items === "object" ? p.yaml.items : {};
        for (const k of Object.keys(rules)) if (!S.concepts[k]) issues.push(`${p.path}: item "${k}" is not in the dataset`);
        const pick = (key: string): any | null => {
            if (!(key in rules)) return null;
            const r = ctx.fns.fhirStudio.siteRule({ rule: rules[key] });
            if (!r.ok) issues.push(`${p.path}: cannot read rule for "${key}"`);
            if (r.conf === "NP") return null;
            const src = item(key);
            const it: any = { linkId: key, text: src.text, type: src.type, definition: `${libUrl}#${key}` };
            for (const f of ["answerOption", "answerValueSet", "extension"]) if (src[f]) it[f] = src[f];
            if (r.min >= 1 && (r.conf === "M" || r.conf === "R")) it.required = true;
            if (r.max !== "1" && r.max !== "0") it.repeats = true;
            if (r.conf === "calc") it.readOnly = true;
            if (r.when) {
                const m = /^([A-Za-z0-9/_-]+)\s*(!=|>=|<=|=|>|<|exists)\s*(.*)$/.exec(r.when);
                const q = m ? S.concepts[m[1]!] : undefined;
                if (!m || !q) issues.push(`${p.path}: cannot read when "${r.when}" for "${key}"`);
                else {
                    const qt = types[String(q.yaml.kind ?? "text")] ?? "string", raw = m[3]!.trim().replace(/^["']|["']$/g, "");
                    const answer = m[2] === "exists" ? { answerBoolean: raw !== "false" }
                        : qt === "boolean" ? { answerBoolean: /^(yes|true)$/i.test(raw) }
                        : qt === "choice" ? { answerCoding: Array.isArray(q.yaml.choices) ? { system: `${base}/CodeSystem/${pid}-${m[1]!.replace(/\//g, "-")}`, code: raw } : { code: raw } }
                        : qt === "integer" ? { answerInteger: Number(raw) } : qt === "decimal" ? { answerDecimal: Number(raw) } : qt === "date" ? { answerDate: raw } : { answerString: raw };
                    it.enableWhen = [{ question: m[1], operator: m[2], ...answer }];
                    if (it.required && r.conf === "C") delete it.required;
                    if (r.min >= 1) it.required = true;
                }
            }
            const hint = r.conf === "R" ? "if known" : r.conf === "C" ? `only if ${r.condition || "the condition applies"}` : r.conf === "calc" ? "calculated" : "";
            const kids = src.type === "group" ? (S.children[key] ?? []).map(pick).filter(Boolean) : [];
            const helps = (src.item ?? []).filter((x: any) => x.type === "display");
            const hintItem = hint ? [{ linkId: `${key}.rule`, text: hint, type: "display", extension: [ext(`${SDC}/questionnaire-itemControl`, { valueCodeableConcept: { coding: [{ system: "http://hl7.org/fhir/questionnaire-item-control", code: "flyover" }] } })] }] : [];
            if (src.type === "group") { it.item = [...helps, ...hintItem, ...kids]; if (!kids.length) { it.type = "display"; delete it.required; delete it.repeats; delete it.item; } }
            else if (helps.length || hintItem.length) it.item = [...helps, ...hintItem];
            return it;
        };
        return {
            resourceType: "Questionnaire", id: `${pid}-${p.key}`.slice(0, 64), url: `${base}/Questionnaire/${pid}-${p.key}`, version: String(p.yaml.version ?? "0.1.0"),
            name: `${pid}-${p.key}`.replace(/[^A-Za-z0-9]/g, ""), title: p.title, status: "draft", experimental: true,
            description: plain(p.lead) || p.title,
            extension: [{ url: "https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario", valueCode: "scenario" }, ext(SITE_PAGE, { valueString: p.path })],
            derivedFrom: [libUrl], item: top.map(pick).filter(Boolean),
        };
    });
    return { library, scenarios, issues };
}

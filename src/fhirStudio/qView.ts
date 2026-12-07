/**
 * Shows one Questionnaire the Questionnaire-first way: its role (Library, Module, Scenario, Form) decides the tabs
 *
 * Library: Definitions grid (linkId, text, type and answers, requirements — "Not specified" when absent, ART-DECOR
 * source) and Used by. Module: the same grid plus Reused from, Preview, Used by. Scenario: Requirements (description,
 * required / optional / repeating tree with the library item each one reuses), Form preview. Form: Form and Structure.
 * Every role has JSON. Answer value sets are expanded on the terminology server (first 25 codes) for the form preview.
 * The preview saves nothing and does not evaluate enableWhen, expressions or SDC assembly.
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.url Questionnaire canonical (drafts first, then installed packages)
 * @param opts.tab defs, reqs, form, usage or json
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; tab?: string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project;
    const g = await ctx.fns.fhirStudio.qGet({ project: P, url: opts.url });
    if (!g) throw new Error(`fhir-studio: Questionnaire not found: ${opts.url}`);
    const q = g.questionnaire, role = g.role;
    const tabsFor: Record<string, string[][]> = {
        Library: [["defs", "Definitions"], ["usage", "Used by"], ["json", "JSON"]],
        Module: [["defs", "Definitions"], ["form", "Preview"], ["usage", "Used by"], ["json", "JSON"]],
        Scenario: [["reqs", "Requirements"], ["form", "Form"], ["usage", "Reuse"], ["json", "JSON"]],
        Form: [["form", "Form"], ["defs", "Structure"], ["usage", "Reuse"], ["json", "JSON"]],
    };
    const tabIds = tabsFor[role]!;
    const tab = tabIds.some(t => t[0] === opts.tab) ? opts.tab! : tabIds[0]![0]!;
    const self = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url: opts.url, ...p } });
    const tail = (u: string) => u.split("|")[0]!.split("#")[0]!.replace(/\/$/, "").split("/").pop() ?? u;
    const qHref = (ref: string) => { const [base, frag] = ref.split("#"); return ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url: base!.split("|")[0]! } }) + (frag ? `#q-${frag}` : ""); };
    const art = (it: any) => (it.extension ?? []).find((e: any) => e.url === "http://art-decor.org/fhir/questionnaire/StructureDefinition/ArtDecorDefinitionSource")?.valueUrl as string | undefined;
    const usage = await ctx.fns.fhirStudio.qUsage({ project: P, url: q.url });
    const usedBy = usage.edges.filter(e => e.toUrl === q.url);
    const reuses = usage.edges.filter(e => e.fromUrl === q.url);
    const answers = (it: any) => [
        ...(it.answerOption ?? []).map((o: any) => o.valueCoding ? (o.valueCoding.display ?? o.valueCoding.code) : String(o.valueString ?? o.valueInteger ?? o.valueDate ?? "")),
    ];
    type Row = { linkId: string; depth: number; text: string; type: string; answers: string[]; valueSet: string; valueSetHref?: string; required: string; repeats: string; card: string; cardTitle: string; source?: string; reuse?: { label: string; href: string }; usedIn: number; usedBy: Array<{ label: string; role: string; href: string }>; group: boolean; prefix: string; definitionUrl: string; open: boolean };
    const rows: Row[] = [];
    const walk = (xs: any[], depth: number) => { for (const it of xs ?? []) {
        const ref = typeof it.definition === "string" && it.definition.includes("#") ? it.definition : "";
        rows.push({
            linkId: it.linkId, depth, text: it.text ?? "", type: it.type, answers: answers(it),
            valueSet: it.answerValueSet ? tail(it.answerValueSet) : "", valueSetHref: it.answerValueSet ? ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: P, url: it.answerValueSet, tab: "server" } }) : undefined,
            required: it.required === true ? "required" : it.required === false ? "optional" : role === "Library" ? "Not specified" : "optional",
            repeats: it.repeats === true ? "repeats" : it.repeats === false ? "once" : role === "Library" ? "Not specified" : "once",
            source: art(it), reuse: ref ? { label: `${tail(ref)}#${ref.split("#")[1]}`, href: qHref(ref) } : undefined,
            usedIn: usedBy.filter(e => e.toLinkId === it.linkId).length, group: it.type === "group",
            usedBy: usedBy.filter(e => e.toLinkId === it.linkId).map(e => ({ label: `${e.fromTitle} #${e.fromLinkId}`, role: e.fromRole, href: qHref(`${e.fromUrl}#${e.fromLinkId}`) })),
            card: role === "Library" && it.required === undefined && it.repeats === undefined ? "—" : `${it.required ? 1 : 0}..${it.repeats ? "*" : "1"}`,
            cardTitle: role === "Library" && it.required === undefined && it.repeats === undefined ? "Not specified in the library — set by scenarios" : `${it.required ? "required" : "optional"}, ${it.repeats ? "repeats" : "once"}`,
            prefix: it.prefix ?? "", definitionUrl: typeof it.definition === "string" ? it.definition : "", open: false,
        });
        walk(it.item, depth + 1);
    } };
    walk(q.item, 0);
    let form: any = null;
    if (tab === "form") {
        const vsCache = new Map<string, string[]>();
        const fitems = async (xs: any[]): Promise<any[]> => Promise.all((xs ?? []).map(async (it: any) => {
            let opts2 = answers(it), note = "";
            if (it.answerValueSet && !opts2.length) {
                if (!vsCache.has(it.answerValueSet)) {
                    try { const e = await ctx.fns.fhirStudio.txExpand({ project: P, url: it.answerValueSet, count: 25 }); vsCache.set(it.answerValueSet, e.contains.map(c => c.display || c.code).concat(e.total && e.total > 25 ? [`… ${e.total - 25} more`] : [])); }
                    catch (err) { vsCache.set(it.answerValueSet, []); note = `value set not expanded: ${String((err as Error).message).slice(0, 120)}`; }
                }
                opts2 = vsCache.get(it.answerValueSet)!;
            }
            return { linkId: it.linkId, text: it.text ?? it.linkId, type: it.type, required: it.required === true, repeats: it.repeats === true, options: opts2, note, items: await fitems(it.item) };
        }));
        form = { items: await fitems(q.item) };
    }
    let source: any = null;
    if (tab === "json") source = await ctx.fns.markdown.highlight({ code: JSON.stringify(q, null, 2), lang: "json" }).then((html: any) => ({ lang: "json", html: String(html) })).catch(() => ({ lang: "json", html: `<pre>${ctx.fns.w.escape({ text: JSON.stringify(q, null, 2) })}</pre>` }));
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: P, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }) }, { label: "Questionnaires", href: ctx.fns.rpc.url({ fn: "fhirStudio.qCatalogView", params: { project: P } }) }, { label: q.id ?? tail(q.url ?? "") }],
        links: [
            { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }), active: false },
            { id: "q", label: "Questionnaires", href: ctx.fns.rpc.url({ fn: "fhirStudio.qCatalogView", params: { project: P } }), active: false },
            { id: "tx", label: "Terminology", href: ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: { project: P } }), active: false },
        ],
        title: q.title ?? q.name ?? q.id, role,
        meta: `${role} · ${q.url ?? ""}${q.version ? "|" + q.version : ""} · ${g.source === "draft" ? "project draft" : `package ${g.package}`}`,
        description: q.description ?? "",
        roleNote: ({ Library: "Clinical definitions without use-case requirements. Required and repeats are left to scenarios.", Module: "Reusable block of library definitions (SDC assemble-child).", Scenario: "Use case: picks library definitions and sets requirements.", Form: "Plain Questionnaire." } as Record<string, string>)[role]!,
        tab, tabs: tabIds.map(([id, label]) => ({ id: id!, label: label!, href: self({ tab: id }), count: id === "usage" ? (role === "Library" || role === "Module" ? usedBy.length : reuses.length) : undefined })),
        rows: tab === "defs" || tab === "reqs" ? rows : [],
        showRequirements: role !== "Library" || rows.some(r => r.required !== "Not specified" || r.repeats !== "Not specified"),
        form,
        usage: tab === "usage" ? (role === "Library" || role === "Module" ? usedBy : reuses).map(e => ({
            ...e, fromHref: qHref(`${e.fromUrl}#${e.fromLinkId}`), toHref: qHref(`${e.toUrl}#${e.toLinkId}`),
        })) : [],
        usageDir: role === "Library" || role === "Module" ? "in" : "out",
        source,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.qDraw(model);
}

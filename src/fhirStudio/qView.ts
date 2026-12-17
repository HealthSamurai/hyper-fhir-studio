/**
 * Shows one Questionnaire the Questionnaire-first way: its role (Library, Module, Scenario, Form) decides the tabs
 *
 * Questionnaires built from a site project (fhirStudio.siteBuild) carry their narrative as a help display item and the
 * site page path (extension site-page): each row shows the narrative under its text and its drawer links to the page;
 * the header links to the dataset or scenario page.
 * Library: Definitions grid (linkId, text, type and answers, requirements — "Not specified" when absent, ART-DECOR
 * source) and Used by. Module: the same grid plus Reused from, Preview, Used by. Scenario: Requirements (description,
 * required / optional / repeating tree with the library item each one reuses), Form preview. Form: Form and Structure.
 * Every role has JSON. Answer value sets are expanded on the terminology server (first 25 codes) for the form preview.
 * Form is live: enableWhen applied on every change, QuestionnaireResponse shown and savable as test data. Drafts get an
 * Edit tab (item add/update/remove/reorder, hash-checked save); Library and Module a New scenario tab (pick items,
 * set required/repeats, copy into a new or existing Scenario with item.definition links). No SDC assembly/expressions.
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.url Questionnaire canonical (drafts first, then installed packages)
 * @param opts.tab defs, reqs, form, edit, derive, usage or json
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; tab?: string; onlyModel?: boolean }): Promise<any> {
    const P = opts.project;
    const g = await ctx.fns.fhirStudio.qGet({ project: P, url: opts.url });
    if (!g) throw new Error(`fhir-studio: Questionnaire not found: ${opts.url}`);
    const q = g.questionnaire, role = g.role;
    const tabsFor: Record<string, string[][]> = {
        Library: [["defs", "Definitions"], ["derive", "New scenario"], ["usage", "Used by"], ["json", "JSON"]],
        Module: [["defs", "Definitions"], ["form", "Preview"], ["derive", "New scenario"], ["usage", "Used by"], ["json", "JSON"]],
        Scenario: [["reqs", "Requirements"], ["form", "Form"], ["usage", "Reuse"], ["json", "JSON"]],
        Form: [["form", "Form"], ["defs", "Structure"], ["usage", "Reuse"], ["json", "JSON"]],
    };
    const tabIds = [...tabsFor[role]!];
    if (g.source === "draft") tabIds.splice(tabIds.length - 1, 0, ["edit", "Edit"]);
    const tab = tabIds.some(t => t[0] === opts.tab) ? opts.tab! : tabIds[0]![0]!;
    const self = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url: opts.url, ...p } });
    const tail = (u: string) => u.split("|")[0]!.split("#")[0]!.replace(/\/$/, "").split("/").pop() ?? u;
    const qHref = (ref: string) => { const [base, frag] = ref.split("#"); return ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project: P, url: base!.split("|")[0]! } }) + (frag ? `#q-${frag}` : ""); };
    const SITE_PAGE = "https://fhir-studio.dev/StructureDefinition/site-page";
    const sitePage = (x: any) => (x?.extension ?? []).find((e: any) => e.url === SITE_PAGE)?.valueString as string | undefined;
    const siteHref = (path?: string) => path ? ctx.fns.rpc.url({ fn: "fhirStudio.siteView", params: { project: P, ...(path !== "index.md" ? { path } : {}) } }) : undefined;
    const helpOf = (it: any) => (it.item ?? []).filter((c: any) => c.type === "display" && /\.help$/.test(String(c.linkId))).map((c: any) => c._text?.extension?.find((e: any) => /rendering-markdown$/.test(e.url))?.valueMarkdown ?? c.text ?? "").join("\n\n");
    const art = (it: any) => (it.extension ?? []).find((e: any) => e.url === "http://art-decor.org/fhir/questionnaire/StructureDefinition/ArtDecorDefinitionSource")?.valueUrl as string | undefined;
    const usage = await ctx.fns.fhirStudio.qUsage({ project: P, url: q.url });
    const usedBy = usage.edges.filter(e => e.toUrl === q.url);
    const reuses = usage.edges.filter(e => e.fromUrl === q.url);
    const answers = (it: any) => [
        ...(it.answerOption ?? []).map((o: any) => o.valueCoding ? (o.valueCoding.display ?? o.valueCoding.code) : String(o.valueString ?? o.valueInteger ?? o.valueDate ?? "")),
    ];
    type Row = { narrativeHtml?: string; pageHref?: string; linkId: string; depth: number; text: string; type: string; answers: string[]; valueSet: string; valueSetHref?: string; required: string; repeats: string; card: string; cardTitle: string; source?: string; reuse?: { label: string; href: string }; usedIn: number; usedBy: Array<{ label: string; role: string; href: string }>; group: boolean; prefix: string; definitionUrl: string; open: boolean };
    const rows: Row[] = [];
    const walk = (xs: any[], depth: number) => { for (const it of xs ?? []) {
        if (it.type === "display" && /\.(help|rule)$/.test(String(it.linkId))) continue; // narrative / rule hint: shown on its parent row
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
            narrativeHtml: helpOf(it) ? Bun.markdown.html(helpOf(it), { tagFilter: true, noHtmlBlocks: true, noHtmlSpans: true } as any).replace(/<a href="[^"]*">([^<]*)<\/a>/g, "$1") : "",
            pageHref: siteHref(sitePage(it)),
        });
        walk(it.item, depth + 1);
    } };
    walk(q.item, 0);
    const form = tab === "form" ? ctx.fns.fhirStudio.qFormDraw(await ctx.fns.fhirStudio.qFormModel({ project: P, url: opts.url })) : "";
    const flatItems: any[] = []; const fl = (xs: any[], d: number) => { for (const it of xs ?? []) { flatItems.push({ it, d }); fl(it.item, d + 1); } }; fl(q.item, 0);
    const edit = tab === "edit" ? {
        project: P, url: q.url, hash: g.hash ?? "",
        types: ["string", "text", "boolean", "integer", "decimal", "date", "dateTime", "time", "choice", "open-choice", "quantity", "attachment", "url", "group", "display"],
        rows: flatItems.map(({ it, d }) => ({ linkId: it.linkId, depth: d, text: it.text ?? "", type: it.type, required: it.required === true ? "true" : it.required === false ? "false" : "", repeats: it.repeats === true ? "true" : it.repeats === false ? "false" : "", answerValueSet: it.answerValueSet ?? "", options: ctx.fns.fhirStudio.qOptionsText({ answerOption: it.answerOption }), rules: ctx.fns.fhirStudio.qRulesText({ enableWhen: it.enableWhen }), behavior: it.enableBehavior ?? "", reuse: typeof it.definition === "string" && it.definition.includes("#") ? tail(it.definition) + "#" + it.definition.split("#")[1] : "", group: it.type === "group" })),
        groups: flatItems.filter(x => x.it.type === "group").map(x => x.it.linkId),
    } : null;
    const derive = tab === "derive" ? {
        project: P, from: q.url,
        rows: flatItems.map(({ it, d }) => ({ linkId: it.linkId, depth: d, text: it.text ?? "", type: it.type, top: d === 0 })),
        targets: (await ctx.fns.fhirStudio.qDrafts({ project: P })).filter(x => x.role === "Scenario" || x.role === "Module").map(x => ({ url: x.url, title: x.title, role: x.role })),
    } : null;
    let source: any = null;
    if (tab === "json") source = await ctx.fns.markdown.highlight({ code: JSON.stringify(q, null, 2), lang: "json" }).then((html: any) => ({ lang: "json", html: String(html) })).catch(() => ({ lang: "json", html: `<pre>${ctx.fns.w.escape({ text: JSON.stringify(q, null, 2) })}</pre>` }));
    const model = {
        crumbs: [{ label: "FHIR Studio" }, { label: P, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }) }, { label: "Questionnaires", href: ctx.fns.rpc.url({ fn: "fhirStudio.qCatalogView", params: { project: P } }) }, { label: q.id ?? tail(q.url ?? "") }],
        links: ctx.fns.fhirStudio.navLinks({ project: P }),
        title: q.title ?? q.name ?? q.id, role,
        meta: `${role} · ${q.url ?? ""}${q.version ? "|" + q.version : ""} · ${g.source === "draft" ? "project draft" : `package ${g.package}`}`,
        description: q.description ?? "",
        pageHref: siteHref(sitePage(q)),
        roleNote: ({ Library: "Clinical definitions without use-case requirements. Required and repeats are left to scenarios.", Module: "Reusable block of library definitions (SDC assemble-child).", Scenario: "Use case: picks library definitions and sets requirements.", Form: "Plain Questionnaire." } as Record<string, string>)[role]!,
        tab, tabs: tabIds.map(([id, label]) => ({ id: id!, label: label!, href: self({ tab: id }), count: id === "usage" ? (role === "Library" || role === "Module" ? usedBy.length : reuses.length) : undefined })),
        rows: tab === "defs" || tab === "reqs" ? rows : [],
        showRequirements: role !== "Library" || rows.some(r => r.required !== "Not specified" || r.repeats !== "Not specified"),
        form, edit, derive,
        usage: tab === "usage" ? (role === "Library" || role === "Module" ? usedBy : reuses).map(e => ({
            ...e, fromHref: qHref(`${e.fromUrl}#${e.fromLinkId}`), toHref: qHref(`${e.toUrl}#${e.toLinkId}`),
        })) : [],
        usageDir: role === "Library" || role === "Module" ? "in" : "out",
        source,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.qDraw(model);
}

/**
 * Questionnaire authoring actions from the canvas (POST /fhirStudio/qAction)
 *
 * Signed-in user + CSRF header. Field `action`: create (role, id, title → qCreate), derive (from, id, title, role,
 * pick=<linkId> with req:<linkId>/rep:<linkId> → qDerive), item (url, hash, op, linkId, parent, text, type, required,
 * repeats, answerValueSet, options (qOptionsParse), rules (qRulesParse), behavior → qItemOps + qSave; answers the redrawn
 * Edit tab with HX-Retarget to the page), form (url, values by path, count:<path>, add=<path>, save=1 →
 * qFormModel/qFormDraw; check=1 validates, save=1 validates and saves only when valid via qSaveResponse). Answers HTML: the form block, or a short status with a link that moves the
 * canvas tab; saves refresh the live fhirStudio topic so open pages redraw.
 * @param opts.req Incoming form request
 * @param opts.params Route parameters
 */
export default async function (ctx: Context, _session: Session | null, opts: { req: Request; params: Record<string, string> }): Promise<Response> {
    const req = opts.req;
    const who = await ctx.fns.auth.currentUser({ req });
    const html = (body: string, status = 200) => { const r = new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }); if (who.setCookie) r.headers.append("set-cookie", who.setCookie); return r; };
    const esc = (text: string) => ctx.fns.w.escape({ text });
    if (who.required && !who.user && !who.legacy) return html("Authentication required", 401);
    if (!await ctx.fns.auth.verifyCsrf({ req, token: req.headers.get("x-csrf-token") ?? "" })) return html("Invalid CSRF token", 403);
    if (Number(req.headers.get("content-length") ?? 0) > 200_000) return html("Form too large", 413);
    let data: FormData; try { data = await req.formData(); } catch { return html("Invalid form", 400); }
    const s = (k: string) => String(data.get(k) ?? "").trim();
    const project = s("project"), action = s("action");
    const open = (url: string, label: string, tab?: string) => `<a href="${esc(ctx.fns.rpc.url({ fn: "fhirStudio.qView", params: { project, url, ...(tab ? { tab } : {}) } }))}" data-canvas-open="replace">${esc(label)}</a>`;
    const bool = (v: string) => v === "true" ? true : v === "false" ? false : null;
    try {
        if (action === "create") {
            const r = await ctx.fns.fhirStudio.qCreate({ project, role: s("role"), id: s("id"), title: s("title") });
            return html(`<span class="fp-q-ok">Created ${esc(r.role)} · ${open(r.url, "open " + s("title"))}</span>`);
        }
        if (action === "derive") {
            const items = data.getAll("pick").map(String).map(linkId => ({ linkId, required: bool(s(`req:${linkId}`)), repeats: bool(s(`rep:${linkId}`)) }));
            if (!items.length) return html(`<span class="fp-q-err">Pick at least one item</span>`);
            const r = await ctx.fns.fhirStudio.qDerive({ project, from: s("from"), items, id: s("id"), title: s("title"), role: s("role") || "Scenario", ...(s("into") ? { into: s("into"), parent: s("parent") || undefined } : {}) });
            return html(`<span class="fp-q-ok">Copied ${r.copied.length} item(s) · ${open(r.url, "open " + (s("title") || s("into") || r.url), "reqs")}</span>`);
        }
        if (action === "item") {
            const g = await ctx.fns.fhirStudio.qGet({ project, url: s("url") });
            if (!g || g.source !== "draft") return html(`<span class="fp-q-err">Only project drafts can be edited</span>`, 400);
            const fields: Record<string, unknown> = {};
            for (const k of ["text", "type", "answerValueSet", "prefix"]) if (data.has(k)) fields[k] = s(k);
            for (const k of ["required", "repeats"]) if (data.has(k)) fields[k] = bool(s(k));
            if (data.has("options")) fields.answerOption = ctx.fns.fhirStudio.qOptionsParse({ text: s("options") });
            if (data.has("rules")) fields.enableWhen = ctx.fns.fhirStudio.qRulesParse({ questionnaire: g.questionnaire, text: s("rules") });
            if (data.has("behavior")) fields.enableBehavior = s("behavior") === "any" ? "any" : (fields.enableWhen as any[] | undefined)?.length! > 1 ? "all" : null;
            const next = ctx.fns.fhirStudio.qItemOps({ questionnaire: g.questionnaire, op: s("op"), linkId: s("linkId"), parent: s("parent") || undefined, fields });
            await ctx.fns.fhirStudio.qSave({ project, questionnaire: next, expectedHash: s("hash") || g.hash });
            const page = await ctx.fns.fhirStudio.qView({ project, url: s("url"), tab: "edit" });
            const r = html(String(page)); r.headers.set("HX-Retarget", "closest section.fhir-studio"); r.headers.set("HX-Reswap", "outerHTML"); return r;
        }
        if (action === "form") {
            const values: Record<string, string | string[]> = {}, counts: Record<string, number> = {};
            for (const k of new Set([...data.keys()])) {
                if (["action", "project", "url", "add", "save", "check"].includes(k)) continue;
                if (k.startsWith("count:")) { counts[k.slice(6)] = Number(data.get(k)) || 1; continue; }
                const all = data.getAll(k).map(String); values[k] = all.length > 1 ? all : all[0]!;
            }
            const add = s("add"); if (add) counts[add] = (counts[add] ?? 1) + 1;
            const model = await ctx.fns.fhirStudio.qFormModel({ project, url: s("url"), values, counts, check: !!(s("save") || s("check")) });
            if (s("save") && model.errorCount) return html(ctx.fns.fhirStudio.qFormDraw(model));
            if (s("save")) { const r = await ctx.fns.fhirStudio.qSaveResponse({ project, response: JSON.parse(model.responseJson) }); model.saved = r.id; }
            return html(ctx.fns.fhirStudio.qFormDraw(model));
        }
        return html("Unknown action", 400);
    } catch (e: any) {
        return html(`<span class="fp-q-err" role="alert">${esc(String(e?.message ?? e))}</span>`, 200);
    }
}

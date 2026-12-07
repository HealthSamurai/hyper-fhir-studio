/**
 * Builds the live form model of a Questionnaire: controls with current values, enableWhen applied, the resulting
 * QuestionnaireResponse
 *
 * Values and repeating-group counts come from the form post (paths as in fhirStudio.qResponse). Choice answers come
 * from answerOption or, for answerValueSet, from a terminology-server expansion (first 50 codes). Disabled items
 * (fhirStudio.qEnable) are kept in the model but marked, so the form shows them greyed out.
 * @param opts.project Project name
 * @param opts.url Questionnaire canonical
 * @param opts.values Form values by path
 * @param opts.counts Repeating-group instance counts by path
 * @returns { project, url, items, counts, responseJson, answered, disabled, saved? }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; values?: Record<string, string | string[]>; counts?: Record<string, number> }): Promise<any> {
    const g = await ctx.fns.fhirStudio.qGet({ project: opts.project, url: opts.url });
    if (!g) throw new Error(`fhir-studio: Questionnaire not found: ${opts.url}`);
    const q = g.questionnaire, V = opts.values ?? {}, counts: Record<string, number> = { ...(opts.counts ?? {}) };
    const first = ctx.fns.fhirStudio.qResponse({ questionnaire: q, values: V, counts });
    const disabled = ctx.fns.fhirStudio.qEnable({ questionnaire: q, answers: first.answers });
    const { response, answers } = ctx.fns.fhirStudio.qResponse({ questionnaire: q, values: V, counts, disabled });
    const off = new Set(disabled);
    const vsCache = new Map<string, Array<{ value: string; label: string }>>();
    const options = async (it: any): Promise<{ list: Array<{ value: string; label: string }>; note: string }> => {
        const fromOpt = (it.answerOption ?? []).map((o: any) => {
            const k = Object.keys(o).find(x => x.startsWith("value"))!; const v = o[k];
            return { value: JSON.stringify({ [k]: v }), label: k === "valueCoding" ? (v.display ?? v.code) : String(v) };
        });
        if (fromOpt.length || !it.answerValueSet) return { list: fromOpt, note: "" };
        if (!vsCache.has(it.answerValueSet)) {
            try {
                const e = await ctx.fns.fhirStudio.txExpand({ project: opts.project, url: it.answerValueSet, count: 50 });
                vsCache.set(it.answerValueSet, e.contains.map(c => ({ value: JSON.stringify({ valueCoding: { system: c.system, code: c.code, display: c.display } }), label: c.display || c.code })));
            } catch (err) { vsCache.set(it.answerValueSet, []); return { list: [], note: `value set not expanded: ${String((err as Error).message).slice(0, 100)}` }; }
        }
        return { list: vsCache.get(it.answerValueSet)!, note: "" };
    };
    const list = (v: unknown) => (Array.isArray(v) ? v : v === undefined ? [] : [v]).map(String);
    const build = async (xs: any[], base: string): Promise<any[]> => {
        const out: any[] = [];
        for (const it of xs ?? []) {
            const path = `${base}/${it.linkId}`;
            const node: any = { linkId: it.linkId, path, text: it.text ?? it.linkId, prefix: it.prefix ?? "", type: it.type, required: it.required === true, repeats: it.repeats === true, disabled: off.has(it.linkId), conditional: (it.enableWhen ?? []).length > 0 };
            if (it.type === "group") {
                const n = it.repeats ? Math.max(1, Number(counts[path] ?? 1)) : 1;
                if (it.repeats) counts[path] = n;
                node.instances = [];
                for (let i = 0; i < n; i++) node.instances.push(await build(it.item, it.repeats ? `${path}#${i}` : path));
            } else {
                const o = ["choice", "open-choice", "coding"].includes(it.type) ? await options(it) : { list: [], note: "" };
                node.options = o.list; node.note = o.note;
                node.value = list(V[path]); node.qtyValue = list(V[`${path}.value`])[0] ?? ""; node.qtyUnit = list(V[`${path}.unit`])[0] ?? "";
                node.children = await build(it.item, path);
            }
            out.push(node);
        }
        return out;
    };
    const items = await build(q.item, "");
    return { project: opts.project, url: opts.url, items, counts, responseJson: JSON.stringify(response, null, 2), answered: Object.keys(answers).length, disabled: disabled.length };
}

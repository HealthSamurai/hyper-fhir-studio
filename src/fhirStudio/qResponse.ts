/**
 * Builds a QuestionnaireResponse from form values (pure) and collects answers by linkId for enableWhen
 *
 * Form value names are item paths: "/linkId" for top-level items, "/group#0/child" inside repeating-group instances,
 * "/group/child" inside a single group; quantity uses "<path>.value" and "<path>.unit". Choice values are JSON of an
 * answer object ({"valueCoding":{…}} or {"valueString":…}); other types are converted by item.type. Repeating groups
 * take their instance count from opts.counts[path] (default 1). Items in opts.disabled and empty answers are left out.
 * @param opts.questionnaire Questionnaire resource
 * @param opts.values Form values by path (string or string[] for multi-select)
 * @param opts.counts Instance counts of repeating groups by path
 * @param opts.disabled linkIds to skip (from fhirStudio.qEnable)
 * @returns { response, answers } — response is a QuestionnaireResponse (status in-progress), answers by linkId
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; values: Record<string, string | string[]>; counts?: Record<string, number>; disabled?: string[] }): { response: any; answers: Record<string, any[]> } {
    const q = opts.questionnaire ?? {}, V = opts.values ?? {}, off = new Set(opts.disabled ?? []);
    const answers: Record<string, any[]> = {};
    const list = (v: unknown) => (Array.isArray(v) ? v : v === undefined ? [] : [v]).map(String).filter(x => x !== "");
    const conv = (it: any, raw: string): any => {
        switch (it.type) {
            case "boolean": return raw === "true" ? { valueBoolean: true } : raw === "false" ? { valueBoolean: false } : null;
            case "integer": return /^-?\d+$/.test(raw) ? { valueInteger: Number(raw) } : null;
            case "decimal": return raw !== "" && !isNaN(Number(raw)) ? { valueDecimal: Number(raw) } : null;
            case "date": return { valueDate: raw };
            case "dateTime": return { valueDateTime: raw.length === 16 ? raw + ":00" : raw };
            case "time": return { valueTime: raw.length === 5 ? raw + ":00" : raw };
            case "url": return { valueUri: raw };
            case "choice": case "open-choice": case "coding":
                try { const o = JSON.parse(raw); if (o && typeof o === "object") return o; } catch { /* free text */ }
                return { valueString: raw };
            default: return { valueString: raw };
        }
    };
    const items = (xs: any[], base: string): any[] => {
        const out: any[] = [];
        for (const it of xs ?? []) {
            if (off.has(it.linkId) || it.type === "display") continue;
            const path = `${base}/${it.linkId}`;
            if (it.type === "group") {
                const n = it.repeats ? Math.max(1, Number(opts.counts?.[path] ?? 1)) : 1;
                for (let i = 0; i < n; i++) {
                    const kids = items(it.item, it.repeats ? `${path}#${i}` : path);
                    if (kids.length) out.push({ linkId: it.linkId, ...(it.text ? { text: it.text } : {}), item: kids });
                }
                continue;
            }
            let ans: any[] = [];
            if (it.type === "quantity") {
                const v = list(V[`${path}.value`])[0], u = list(V[`${path}.unit`])[0];
                if (v !== undefined && !isNaN(Number(v))) ans = [{ valueQuantity: { value: Number(v), ...(u ? { unit: u } : {}) } }];
            } else ans = list(V[path]).map(r => conv(it, r)).filter(Boolean);
            const kids = items(it.item, path);
            if (ans.length) (answers[it.linkId] ??= []).push(...ans);
            if (ans.length || kids.length) out.push({ linkId: it.linkId, ...(it.text ? { text: it.text } : {}), ...(ans.length ? { answer: ans } : {}), ...(kids.length ? { item: kids } : {}) });
        }
        return out;
    };
    const item = items(q.item, "");
    return {
        response: { resourceType: "QuestionnaireResponse", status: "in-progress", questionnaire: q.url ? `${q.url}${q.version ? "|" + q.version : ""}` : undefined, item },
        answers,
    };
}

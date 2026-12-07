/**
 * Evaluates Questionnaire enableWhen against given answers and returns the linkIds that are disabled (pure)
 *
 * Supports operators exists, =, !=, >, <, >=, <= over boolean, integer, decimal, date, dateTime, time, string and
 * Coding answers (Coding compares system+code, system optional on either side); enableBehavior all (default) or any.
 * A disabled item disables its descendants. Answers are matched by question linkId (any instance).
 * @param opts.questionnaire Questionnaire resource
 * @param opts.answers Answers by linkId: arrays of FHIR answer objects ({ valueString } / { valueCoding } …)
 * @returns Disabled linkIds
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; answers: Record<string, any[]> }): string[] {
    const val = (o: any) => { for (const [k, v] of Object.entries(o ?? {})) if (k.startsWith("value") || k.startsWith("answer")) return { t: k.replace(/^(value|answer)/, ""), v }; return { t: "", v: undefined }; };
    const eq = (a: any, b: any) => {
        if (a && typeof a === "object" && b && typeof b === "object") return a.code === b.code && (!a.system || !b.system || a.system === b.system);
        return String(a) === String(b);
    };
    const cmp = (a: any, b: any) => typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
    const test = (w: any) => {
        const got = (opts.answers[w.question] ?? []).map(val).map(x => x.v);
        const want = val(w).v;
        switch (w.operator) {
            case "exists": return (got.length > 0) === (want === true);
            case "=": return got.some(g => eq(g, want));
            case "!=": return got.length > 0 && !got.some(g => eq(g, want));
            case ">": return got.some(g => cmp(g, want) > 0);
            case "<": return got.some(g => cmp(g, want) < 0);
            case ">=": return got.some(g => cmp(g, want) >= 0);
            case "<=": return got.some(g => cmp(g, want) <= 0);
            default: return true;
        }
    };
    const off: string[] = [];
    const walk = (xs: any[], parentOff: boolean) => {
        for (const it of xs ?? []) {
            let disabled = parentOff;
            if (!disabled && (it.enableWhen ?? []).length) {
                const r = (it.enableWhen as any[]).map(test);
                disabled = !(it.enableBehavior === "any" ? r.some(Boolean) : r.every(Boolean));
            }
            if (disabled) off.push(it.linkId);
            walk(it.item, disabled);
        }
    };
    walk(opts.questionnaire?.item, false);
    return off;
}

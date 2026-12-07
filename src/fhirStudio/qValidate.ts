/**
 * Validates form answers against a Questionnaire (pure): required, maxLength, the SDC regex extension, minValue /
 * maxValue (and the SDC minValue/maxValue extensions) on numbers and dates
 *
 * Disabled items (enableWhen) are skipped. Messages are short and human, keyed by linkId.
 * @param opts.questionnaire Questionnaire resource
 * @param opts.answers Answers by linkId (FHIR answer objects)
 * @param opts.disabled linkIds hidden by enableWhen
 * @returns Errors by linkId
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; answers: Record<string, any[]>; disabled?: string[] }): Record<string, string> {
    const off = new Set(opts.disabled ?? []), errors: Record<string, string> = {};
    const ext = (it: any, tail: string) => (it.extension ?? []).find((e: any) => String(e.url).endsWith(tail));
    const val = (a: any) => { for (const [k, v] of Object.entries(a ?? {})) if (k.startsWith("value")) return k === "valueQuantity" ? (v as any).value : v; return undefined; };
    const walk = (xs: any[]) => {
        for (const it of xs ?? []) {
            if (off.has(it.linkId)) continue;
            walk(it.item);
            if (it.type === "group" || it.type === "display") continue;
            const ans = opts.answers?.[it.linkId] ?? [];
            if (it.required && !ans.length) { errors[it.linkId] = "Required"; continue; }
            for (const a of ans) {
                const v = val(a);
                if (typeof v === "string") {
                    if (it.maxLength && v.length > it.maxLength) errors[it.linkId] = `At most ${it.maxLength} characters`;
                    const re = ext(it, "/regex")?.valueString;
                    if (re) { try { if (!new RegExp(`^(?:${re})$`).test(v)) errors[it.linkId] = "Does not match the expected format"; } catch { /* bad pattern */ } }
                }
                const mn = ext(it, "minValue"), mx = ext(it, "maxValue");
                const lim = (e: any) => e ? Object.entries(e).find(([k]) => k.startsWith("value"))?.[1] : undefined;
                const lo = lim(mn), hi = lim(mx);
                if (v !== undefined && lo !== undefined && (typeof v === "number" ? v < Number(lo) : String(v) < String(lo))) errors[it.linkId] = `At least ${lo}`;
                if (v !== undefined && hi !== undefined && (typeof v === "number" ? v > Number(hi) : String(v) > String(hi))) errors[it.linkId] = `At most ${hi}`;
            }
        }
    };
    walk(opts.questionnaire?.item);
    return errors;
}

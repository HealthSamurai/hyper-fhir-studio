/**
 * Formats Questionnaire enableWhen as editable text (pure); the inverse of qRulesParse
 * @param opts.enableWhen enableWhen array
 * @returns Rules joined by "; ", each `<linkId> <op> <value>`
 */
export default function (_ctx: Context, _session: Session | null, opts: { enableWhen?: any[] }): string {
    return (opts.enableWhen ?? []).map((w: any) => {
        const k = Object.keys(w).find(x => x.startsWith("answer")); const v = k ? w[k] : "";
        const s = v && typeof v === "object" ? (v.code !== undefined ? `${v.system ? v.system + "#" : ""}${v.code}` : `${v.value}${v.unit ? " " + v.unit : ""}`) : String(v);
        return `${w.question} ${w.operator} ${s}`;
    }).join("; ");
}

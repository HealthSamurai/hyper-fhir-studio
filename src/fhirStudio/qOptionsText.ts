/**
 * Formats Questionnaire answerOption as editable text (pure); the inverse of qOptionsParse
 *
 * valueCoding → `system#code=Display` (system and display when present), other value types → their value.
 * @param opts.answerOption answerOption array
 * @returns Entries joined by "; "
 */
export default function (_ctx: Context, _session: Session | null, opts: { answerOption?: any[] }): string {
    return (opts.answerOption ?? []).map((o: any) => {
        if (o.valueCoding) { const c = o.valueCoding; return `${c.system ? c.system + "#" : c.display ? "" : "#"}${c.code}${c.display ? "=" + c.display : ""}`; }
        const k = Object.keys(o).find(x => x.startsWith("value")); return k ? String(o[k]) : "";
    }).filter(Boolean).join("; ");
}

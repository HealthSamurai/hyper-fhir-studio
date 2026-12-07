/**
 * Parses an answer list typed as text into Questionnaire answerOption (pure); the inverse of qOptionsText
 *
 * Entries separated by ";" or new lines. `system#code=Display` or `code=Display` → valueCoding (system optional);
 * `#code` → valueCoding without display; anything else → valueString. Empty text → [].
 * @param opts.text Answer list text
 * @returns answerOption array
 */
export default function (_ctx: Context, _session: Session | null, opts: { text: string }): Array<Record<string, unknown>> {
    return String(opts.text ?? "").split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(e => {
        const m = e.match(/^(?:([^#=\s]+)#)?([^=#\s]+)=(.+)$/) ?? e.match(/^(?:([^#=\s]*)#)([^=#\s]+)$/);
        if (!m) return { valueString: e };
        const coding: Record<string, string> = { code: m[2]! };
        if (m[1]) coding.system = m[1];
        if (m[3]) coding.display = m[3].trim();
        return { valueCoding: { ...(coding.system ? { system: coding.system } : {}), code: coding.code, ...(coding.display ? { display: coding.display } : {}) } };
    });
}

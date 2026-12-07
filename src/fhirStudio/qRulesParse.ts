/**
 * Parses enableWhen rules typed as text into Questionnaire enableWhen (pure); the inverse of qRulesText
 *
 * Rules separated by ";" or new lines, each `<question linkId> <operator> <value>` with operators exists, =, !=, >, <,
 * >=, <=. The answer type follows the question item's type: boolean → answerBoolean, integer, decimal, date,
 * dateTime, time, choice/open-choice/coding → answerCoding (`system#code` or `code`), quantity → answerQuantity
 * (`<number> <unit>`), otherwise answerString. `exists` takes true/false. Throws on an unknown question or operator.
 * @param opts.questionnaire Questionnaire (to look up question types)
 * @param opts.text Rules text
 * @returns enableWhen array
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; text: string }): Array<Record<string, unknown>> {
    const types = new Map<string, string>();
    const walk = (xs: any[]) => { for (const i of xs ?? []) { types.set(i.linkId, i.type); walk(i.item); } };
    walk(opts.questionnaire?.item);
    return String(opts.text ?? "").split(/[;\n]/).map(s => s.trim()).filter(Boolean).map(rule => {
        const m = rule.match(/^(\S+)\s+(exists|!=|>=|<=|=|>|<)\s*(.*)$/);
        if (!m) throw new Error(`enableWhen: cannot read "${rule}" — use: <linkId> <op> <value>`);
        const [, question, operator, raw0] = m as unknown as [string, string, string, string];
        const raw = raw0.trim().replace(/^"(.*)"$/, "$1");
        const t = types.get(question);
        if (!t) throw new Error(`enableWhen: no question ${question}`);
        if (operator === "exists") return { question, operator, answerBoolean: raw !== "false" };
        const num = (x: string) => { const n = Number(x); if (x === "" || isNaN(n)) throw new Error(`enableWhen: ${question} needs a number, got "${x}"`); return n; };
        switch (t) {
            case "boolean": return { question, operator, answerBoolean: raw === "true" || raw === "yes" };
            case "integer": return { question, operator, answerInteger: Math.trunc(num(raw)) };
            case "decimal": return { question, operator, answerDecimal: num(raw) };
            case "date": return { question, operator, answerDate: raw };
            case "dateTime": return { question, operator, answerDateTime: raw };
            case "time": return { question, operator, answerTime: raw };
            case "quantity": { const [v, ...u] = raw.split(/\s+/); return { question, operator, answerQuantity: { value: num(v ?? ""), ...(u.length ? { unit: u.join(" ") } : {}) } }; }
            case "choice": case "open-choice": case "coding": {
                const [a, b] = raw.includes("#") ? raw.split("#") : ["", raw];
                return { question, operator, answerCoding: { ...(a ? { system: a } : {}), code: b } };
            }
            default: return { question, operator, answerString: raw };
        }
    });
}

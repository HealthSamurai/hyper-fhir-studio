/**
 * Scores a filled Questionnaire (pure): the sum of the ordinal of every chosen coded answer and the maximum reachable
 *
 * Ordinal = the questionnaire-ordinalValue extension (or SDC itemWeight) on the answerOption, else the option's 0-based
 * position — what a Likert scale (PHQ-9, GAD-7: Not at all = 0 … Nearly every day = 3) means by convention. Only
 * single-answer choice items count (when any option carries an ordinal, only items with ordinals), and only when the form is a scale: options carry ordinals, or 3+ questions in a
 * row share the same answers. Returns null otherwise, so an intake asking "Sex" is not "0 of 3". Ported from
 * health-workspaces libs/questionnaire score.ts.
 * @param opts.questionnaire Questionnaire resource
 * @param opts.answers Answers by linkId (FHIR answer objects)
 * @returns { total, max, answered, scored } or null when nothing is scorable
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; answers: Record<string, any[]> }): null | { total: number; max: number; answered: number; scored: number } {
    const ORD = (o: any) => (o.extension ?? []).find((e: any) => /ordinalValue$|itemWeight$/.test(String(e.url)));
    const key = (it: any) => it && it.type === "choice" && !it.repeats && (it.answerOption ?? []).length >= 2 ? (it.answerOption as any[]).map(o => o.valueCoding?.code ?? JSON.stringify(o)).join("|") : null;
    let isScale = false, hasOrd = false;
    const scan = (xs: any[]) => {
        for (let i = 0; i < (xs ?? []).length; i++) {
            const it = xs[i];
            if ((it.answerOption ?? []).some((o: any) => ORD(o))) { isScale = true; hasOrd = true; }
            const k = key(it);
            if (k && key(xs[i + 1]) === k && key(xs[i + 2]) === k) isScale = true;
            scan(it.item);
        }
    };
    scan(opts.questionnaire?.item);
    if (!isScale) return null;
    let total = 0, max = 0, answered = 0, scored = 0;
    const walk = (xs: any[]) => {
        for (const it of xs ?? []) {
            walk(it.item);
            if (it.type !== "choice" || it.repeats || !(it.answerOption ?? []).length) continue;
            if (hasOrd && !(it.answerOption as any[]).some(o => ORD(o))) continue; // with ordinals, only weighted items count
            const ord = (it.answerOption as any[]).map((o, i) => { const e = ORD(o); return e ? Number(e.valueDecimal ?? e.valueInteger ?? 0) : i; });
            scored++; max += Math.max(...ord);
            const got = opts.answers?.[it.linkId]?.[0];
            if (!got) continue;
            const idx = (it.answerOption as any[]).findIndex(o => o.valueCoding && got.valueCoding ? o.valueCoding.code === got.valueCoding.code : JSON.stringify(Object.values(o)[0]) === JSON.stringify(Object.values(got)[0]));
            if (idx >= 0) { total += ord[idx]!; answered++; }
        }
    };
    walk(opts.questionnaire?.item);
    return { total, max, answered, scored };
}

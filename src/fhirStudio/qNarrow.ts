/**
 * Checks that a reused Questionnaire item only narrows its source item (pure review hints, not FHIR validation)
 *
 * Copy vs source: type changed; required dropped; repeats widened (when the source is not a Library — a library
 * leaves repeats unspecified); answers added that the source does not offer (answerOption codes/values); value set
 * replaced. Text may change freely. A Library source that sets required/repeats is flagged too.
 * @param opts.source Source item
 * @param opts.copy Reusing item
 * @param opts.sourceRole Role of the source Questionnaire (Library, Module, Scenario, Form)
 * @returns Issue strings, empty when the copy only narrows
 */
export default function (_ctx: Context, _session: Session | null, opts: { source: any; copy: any; sourceRole: string }): string[] {
    const s = opts.source ?? {}, c = opts.copy ?? {}, issues: string[] = [];
    if (s.type && c.type && s.type !== c.type) issues.push(`type ${s.type} → ${c.type}`);
    if (opts.sourceRole === "Library" && (s.required !== undefined || s.repeats !== undefined)) issues.push("library item sets required/repeats");
    if (s.required === true && c.required !== true) issues.push("drops required");
    if (opts.sourceRole !== "Library" && s.repeats !== true && c.repeats === true) issues.push("widens to repeating");
    const key = (o: any) => o?.valueCoding ? `${o.valueCoding.system ?? ""}|${o.valueCoding.code}` : JSON.stringify(Object.entries(o ?? {}).find(([k]) => k.startsWith("value"))?.[1]);
    if ((s.answerOption ?? []).length && (c.answerOption ?? []).length) {
        const allowed = new Set((s.answerOption as any[]).map(key));
        const extra = (c.answerOption as any[]).filter(o => !allowed.has(key(o)));
        if (extra.length) issues.push(`adds ${extra.length} answer(s) not in source`);
    }
    if (s.answerValueSet && c.answerValueSet && s.answerValueSet !== c.answerValueSet) issues.push("value set replaced");
    if (s.answerValueSet && !c.answerValueSet && (c.answerOption ?? []).length) issues.push("value set replaced by answer list");
    return issues;
}

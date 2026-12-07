/**
 * Lays out a list of form nodes (pure): runs of questions that share the same answers become one matrix, runs of short
 * fields share a row, everything else stays a single block
 *
 * A matrix: 3+ consecutive single-answer choice nodes (or 2+ when they have 3–7 options) with identical options and no
 * itemControl that asks otherwise. A row: 2–3 consecutive short fields (string, integer, decimal, date, dateTime, time,
 * quantity) with question text ≤ 48 characters. Ported from health-workspaces libs/questionnaire form.ts.
 * @param opts.nodes Form nodes from fhirStudio.qFormModel (each with type, repeats, control, options, text)
 * @returns Blocks: { kind: "matrix", options, rows } | { kind: "row", items } | { kind: "single", item }
 */
export default function (_ctx: Context, _session: Session | null, opts: { nodes: any[] }): Array<{ kind: "matrix"; options: Array<{ value: string; label: string }>; rows: any[] } | { kind: "row"; items: any[] } | { kind: "single"; item: any }> {
    const n = opts.nodes ?? [];
    const mkey = (x: any) => x && x.type !== "group" && ["choice", "boolean"].includes(x.type) && !x.repeats && !x.disabled && !(x.children ?? []).length
        && (!x.control || x.control === "radio-button") && (x.options ?? []).length >= 2 && (x.options ?? []).length <= 11
        ? x.options.map((o: any) => o.label).join("|") : null;
    const SHORT = new Set(["string", "integer", "decimal", "date", "dateTime", "time", "quantity"]);
    const short = (x: any) => x && SHORT.has(x.type) && !x.repeats && !(x.children ?? []).length && String(x.text ?? "").length <= 48 && x.control !== "slider";
    const out: any[] = [];
    for (let i = 0; i < n.length;) {
        const k = mkey(n[i]);
        if (k) {
            let j = i; while (j < n.length && mkey(n[j]) === k) j++;
            const len = j - i, opt = n[i].options.length;
            if (len >= 3 || (len >= 2 && opt >= 3 && opt <= 7)) { out.push({ kind: "matrix", options: n[i].options, rows: n.slice(i, j) }); i = j; continue; }
        }
        if (short(n[i]) && short(n[i + 1])) {
            let j = i; while (j < n.length && j - i < 3 && short(n[j])) j++;
            out.push({ kind: "row", items: n.slice(i, j) }); i = j; continue;
        }
        out.push({ kind: "single", item: n[i] }); i++;
    }
    return out;
}

/**
 * Reads one scenario rule line in ART-DECOR terms: conformance, count and an optional condition
 *
 * Pure. Short form `M 1..1`, `R 0..*`, `O 0..1`, `C 0..1`, `NP`, `calc`; long form `{ C: "only if …", count: "0..1",
 * when: "<concept key> = <code>" }` — `when` is the machine form of the condition (also `!=`, `exists`, `>`, `<`).
 * M = mandatory (never empty), R = required if known, O = optional, C = conditional, NP = not permitted, calc =
 * calculated from other answers. Missing count defaults to 1..1 for M and 0..1 otherwise. Clinician words are returned
 * too (must, required — R with at least one —, if known, may, only if, never, calculated) so views never show the letters
 * alone.
 * @param opts.rule The YAML value of one scenario item
 * @returns { conf, min, max, condition, when, words, ok }
 */
export default function (_ctx: Context, _session: Session | null, opts: { rule: unknown }): { conf: "M" | "R" | "O" | "C" | "NP" | "calc"; min: number; max: string; condition: string; when: string; words: string; ok: boolean } {
    const words: Record<string, string> = { M: "must", R: "if known", O: "may", C: "only if", NP: "never", calc: "calculated" };
    let conf = "", count = "", condition = "", when = "";
    const r = opts.rule;
    if (typeof r === "string") { const m = /^\s*(M|R|O|C|NP|calc)\b\s*(\d+\.\.(?:\d+|\*))?\s*(.*)$/.exec(r); if (m) { conf = m[1]!; count = m[2] ?? ""; condition = (m[3] ?? "").replace(/^["']|["']$/g, "").trim(); } }
    else if (r && typeof r === "object") {
        const o = r as Record<string, any>;
        for (const k of ["M", "R", "O", "C", "NP", "calc"]) if (k in o) { conf = k; if (typeof o[k] === "string") condition = o[k]; }
        if (typeof o.count === "string") count = o.count;
        if (typeof o.when === "string") when = o.when.trim();
    }
    if (!conf) return { conf: "O", min: 0, max: "1", condition: "", when: "", words: "may", ok: false };
    const [lo, hi] = count ? count.split("..") : conf === "M" ? ["1", "1"] : conf === "NP" ? ["0", "0"] : ["0", "1"];
    const word = conf === "R" && Number(lo) >= 1 ? "required" : words[conf]!;
    return { conf: conf as any, min: Number(lo), max: String(hi), condition, when, words: word + (condition ? `: ${condition}` : ""), ok: true };
}

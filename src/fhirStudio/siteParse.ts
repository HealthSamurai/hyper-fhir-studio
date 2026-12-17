/**
 * Splits one site page (Markdown with optional YAML front-matter) into YAML facts, body, lead text and `##` sections
 *
 * Pure. Front-matter is the block between the first two `---` lines, parsed with Bun.YAML; a broken block throws with
 * the page path so `siteCheck` and the person see where. Sections are keyed by their `## ` heading text.
 * @param opts.text Page text
 * @param opts.path Page path, for error messages
 * @returns { yaml, body, lead, sections }
 */
export default function (_ctx: Context, _session: Session | null, opts: { text: string; path?: string }): { yaml: Record<string, any>; body: string; lead: string; sections: Record<string, string> } {
    const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(opts.text ?? "");
    let yaml: Record<string, any> = {};
    const body = (m ? m[2]! : opts.text ?? "").trim();
    if (m) {
        try { const y = Bun.YAML.parse(m[1]!); yaml = y && typeof y === "object" && !Array.isArray(y) ? y as Record<string, any> : {}; }
        catch (e: any) { throw new Error(`siteParse: bad YAML in ${opts.path ?? "page"}: ${e?.message ?? e}`); }
    }
    const parts = body.split(/^## +/m);
    const sections: Record<string, string> = {};
    for (const p of parts.slice(1)) { const nl = p.indexOf("\n"); const h = (nl < 0 ? p : p.slice(0, nl)).trim(); sections[h] = (nl < 0 ? "" : p.slice(nl + 1)).trim(); }
    return { yaml, body, lead: parts[0]!.trim(), sections };
}

/**
 * Lists StructureDefinition elements as a compact table
 *
 * Reads the profile from Postgres (by url, or ref from fhirStudio.find) and returns one line per ElementDefinition of the
 * snapshot or differential: id, card (min..max), types with target profiles, flags (S must-support, Σ summary, ?! modifier),
 * binding (strength + valueSet), fixed/pattern values, slicing and short. prefix keeps only elements whose id starts
 * with it (e.g. "Patient.identifier"); then fhirStudio.get with path "snapshot.element[id=…]" gives the full element.
 * @param opts.project Project name (prefer its packages)
 * @param opts.url Canonical url of the StructureDefinition
 * @param opts.ref Row ref "<pkg>@<ver>/<file>"
 * @param opts.view "snapshot" (default) or "differential"
 * @param opts.prefix Element id prefix filter
 * @param opts.mustSupport Only mustSupport elements
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; url?: string; ref?: string; view?: "snapshot" | "differential"; prefix?: string; mustSupport?: boolean }): Promise<{ ref: string; url?: string; type?: string; base?: string; view: string; count: number; lines: string[] }> {
    const view = opts.view ?? "snapshot";
    const g = await ctx.fns.fhirStudio.get({ project: opts.project, url: opts.url, ref: opts.ref, format: "json", maxChars: 1e9, omit: [] });
    const sd = JSON.parse(g.text);
    if (sd.resourceType !== "StructureDefinition") throw new Error(`fhirStudio.elements: ${g.ref} is ${sd.resourceType}`);
    let els: any[] = sd[view]?.element ?? [];
    if (opts.prefix) els = els.filter(e => e.id === opts.prefix || String(e.id).startsWith(opts.prefix + ".") || String(e.id).startsWith(opts.prefix + ":"));
    if (opts.mustSupport) els = els.filter(e => e.mustSupport);
    const lines = els.map(e => {
        const parts = [String(e.id ?? e.path)];
        if (e.min !== undefined || e.max !== undefined) parts.push(`${e.min ?? ""}..${e.max ?? ""}`);
        const types = (e.type ?? []).map((t: any) => {
            const tail = (u: string) => u.split("/").pop();
            const prof = [...(t.profile ?? []), ...(t.targetProfile ?? [])].map(tail);
            return prof.length ? `${t.code}(${prof.join("|")})` : t.code;
        });
        if (types.length) parts.push(types.join(" | "));
        const flags = [e.mustSupport && "S", e.isSummary && "Σ", e.isModifier && "?!"].filter(Boolean);
        if (flags.length) parts.push(flags.join(""));
        if (e.binding) parts.push(`bind:${e.binding.strength}${e.binding.valueSet ? " " + e.binding.valueSet : ""}`);
        for (const k of Object.keys(e)) if (/^(fixed|pattern)/.test(k)) parts.push(`${k}=${JSON.stringify(e[k])}`);
        if (e.slicing) parts.push(`sliced by ${(e.slicing.discriminator ?? []).map((d: any) => `${d.type}:${d.path}`).join(",")} (${e.slicing.rules})`);
        if (e.short) parts.push(`— ${e.short}`);
        return parts.join("  ");
    });
    return { ref: g.ref, url: sd.url, type: sd.type, base: sd.baseDefinition, view, count: lines.length, lines };
}

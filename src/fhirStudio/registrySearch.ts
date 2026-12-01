/**
 * Searches a FHIR package registry by name and description
 *
 * Filters the rows of fhirStudio.registryCatalog for the chosen registry (packages2.fhir.org: the whole catalog;
 * get-ig.org: its own search result for q): every word of q must occur in the package name, description or author. Ranked like a package picker: exact name, name prefix, whole name segments (hl7.fhir.uv.ips for "ips"),
 * segment prefixes, any name match, then description-only matches;
 * newer packages first within a rank. fhirVersion narrows to R4 / R4B / R5 / STU3 / R2 (or a raw version prefix).
 * @param opts.registry packages2 or get-ig @default "packages2"
 * @param opts.q Search words, e.g. "ips" or "us core"
 * @param opts.fhirVersion R4, R4B, R5, STU3, R2 or a version prefix like 4.0
 * @param opts.limit Maximum rows @default 50
 */
export default async function (ctx: Context, _session: Session | null, opts: { registry?: "packages2" | "get-ig"; q?: string; fhirVersion?: string; limit?: number }): Promise<{ total: number; rows: Array<{ name: string; version: string; fhirVersion: string; fhirVersions: string[]; release: string; canonical: string; kind: string; date: string; description: string; author: string; versionCount: number }> }> {
    const all = await ctx.fns.fhirStudio.registryCatalog({ registry: opts.registry, q: opts.registry === "get-ig" ? opts.q : undefined });
    const release = (v: string) => v.startsWith("4.0") ? "R4" : v.startsWith("4.3") ? "R4B" : v.startsWith("5.") ? "R5" : v.startsWith("6.") ? "R6" : v.startsWith("3.") ? "STU3" : v.startsWith("1.") ? "R2" : v;
    const fv = (opts.fhirVersion ?? "").trim();
    const words = (opts.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    const q = words.join(" ");
    const scored: Array<{ r: (typeof all)[number]; s: number }> = [];
    for (const r of all) {
        if (fv && !r.fhirVersions.some(v => release(v) === fv || v.startsWith(fv))) continue;
        const name = r.name.toLowerCase(), desc = `${r.description} ${r.author}`.toLowerCase();
        if (!words.every(w => name.includes(w) || desc.includes(w))) continue;
        const segs = name.split(/[.\-_]/);
        const s = !q ? 0 : name === q ? 6 : name.startsWith(q) ? 5 : words.every(w => segs.includes(w)) ? 4
            : words.every(w => segs.some(g => g.startsWith(w))) ? 3 : words.every(w => name.includes(w)) ? 2 : 1;
        scored.push({ r, s });
    }
    scored.sort((a, b) => b.s - a.s || (q ? a.r.name.length - b.r.name.length || b.r.date.localeCompare(a.r.date) : a.r.name.localeCompare(b.r.name)));
    const limit = Math.max(1, Math.min(opts.limit ?? 50, 500));
    return { total: scored.length, rows: scored.slice(0, limit).map(({ r }) => ({ ...r, release: [...new Set(r.fhirVersions.map(release))].join(", ") })) };
}

/**
 * Must-support elements of a profile that no example of the project fills
 *
 * Takes the profile's snapshot (fhirStudio.store resolve), keeps elements with mustSupport, and checks
 * fhir_studio.example_values (fhirStudio.indexExampleValues) of resources claiming the profile: an element counts as
 * filled when some value path equals its path or lies below it; a choice element (value[x]) matches any typed
 * variant (valueQuantity…). A composite value indexed above (a Period, a CodeableConcept) fills its children;
 * an extension slice is filled when its extension url is seen at the parent's .extension path. Other slices are
 * checked by element path only (the index does not tell them apart).
 * @param opts.project Project name
 * @param opts.profile Profile canonical url
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; profile: string }): Promise<{ profile: string; examples: number; mustSupport: number; filled: number; missing: { id: string; path: string; min: number; max: string; short: string }[] }> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const sd = await m.resolve(opts.profile);
    const els: any[] = (sd?.snapshot?.element ?? []).filter((e: any) => e.mustSupport && String(e.path).includes("."));
    const rows = await ctx.fns.procs.db.select({
        sql: `SELECT DISTINCT v.path, coalesce(v.ext, '') ext FROM fhir_studio.example_values v JOIN fhir_studio.project_packages pp ON pp.name = v.pkg_name AND pp.version = v.pkg_version
              WHERE pp.project = ? AND v.profile = ?`,
        params: [opts.project, opts.profile],
    });
    const cnt = await ctx.fns.procs.db.select({
        sql: `SELECT count(DISTINCT (v.pkg_name, v.file))::int n FROM fhir_studio.example_values v JOIN fhir_studio.project_packages pp ON pp.name = v.pkg_name AND pp.version = v.pkg_version
              WHERE pp.project = ? AND v.profile = ?`,
        params: [opts.project, opts.profile],
    });
    const hits = (rows as any[]).map(r => ({ path: String(r.path), ext: String(r.ext) }));
    const paths = hits.map(h => h.path);
    // Extension slices: the index keeps extension values at the parent's ".extension" path with the extension url in ext.
    const byId = new Map<string, any>((sd?.snapshot?.element ?? []).map((e: any) => [String(e.id), e]));
    const extUrl = (id: string): { path: string; url: string } | null => {
        const m = id.match(/^(.*?\.(?:modifierExtension|extension):[^.]+)/);
        if (!m) return null;
        const url = byId.get(m[1]!)?.type?.[0]?.profile?.[0];
        return url ? { path: String(byId.get(m[1]!)?.path), url: String(url).split("|")[0]! } : null;
    };
    const filled = (e: any) => {
        const p = String(e.path), x = extUrl(String(e.id ?? e.path));
        if (x) return hits.some(h => h.path === x.path && h.ext === x.url);
        if (p.endsWith("[x]")) { const pre = p.slice(0, -3); return paths.some(q => q.startsWith(pre) && /^[A-Z]/.test(q.slice(pre.length))); }
        // filled at or below the element, or a composite leaf above it (a Period / CodeableConcept value) is filled
        return paths.some(q => q === p || q.startsWith(p + ".") || p.startsWith(q + ".") || (/\[x\]/.test(p) && p.replace(/\[x\].*$/, "") !== p && q.startsWith(p.replace(/\[x\].*$/, ""))));
    };
    const missing = els.filter(e => !filled(e)).map(e => ({ id: String(e.id ?? e.path), path: String(e.path), min: Number(e.min ?? 0), max: String(e.max ?? ""), short: String(e.short ?? "") }));
    return { profile: opts.profile, examples: Number((cnt[0] as any)?.n ?? 0), mustSupport: els.length, filled: els.length - missing.length, missing };
}

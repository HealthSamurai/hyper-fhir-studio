/**
 * Lists the published versions of a FHIR package, newest first
 *
 * Reads the npm-style document of the install registry fcm uses (https://fs.get-ig.org/pkgs/<name>, 15 s timeout):
 * version, FHIR versions and publication date of each, plus the latest dist-tag. Cached for an hour in
 * ctx.state.fhirStudio.versions. A package unknown to that registry returns no versions.
 * @param opts.name Package name, e.g. hl7.fhir.uv.ips
 */
export default async function (ctx: Context, _session: Session | null, opts: { name: string }): Promise<{ name: string; latest: string; versions: Array<{ version: string; fhirVersions: string[]; date: string }> }> {
    if (!/^[A-Za-z0-9._-]+$/.test(opts.name)) throw new Error("fhir-studio: bad package name");
    const st = ((ctx.state as any).fhirStudio ??= {}) as any;
    st.managers ??= {}; st.pending ??= {};
    const cache = (st.versions ??= {}) as Record<string, { at: number; value: any }>;
    const hit = cache[opts.name];
    if (hit && Date.now() - hit.at < 3_600_000) return hit.value;
    const res = await fetch(`https://fs.get-ig.org/pkgs/${opts.name}`, { signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
    if (res.status === 404) return { name: opts.name, latest: "", versions: [] };
    if (!res.ok) throw new Error(`fhir-studio: registry versions of ${opts.name}: HTTP ${res.status}`);
    const doc = await res.json() as any;
    const parts = (v: string) => { const [core, pre] = v.split("-", 2); return { n: core!.split(".").map(x => Number(x) || 0), pre: pre ?? null }; };
    const cmp = (a: string, b: string) => {
        const x = parts(a), y = parts(b);
        for (let i = 0; i < Math.max(x.n.length, y.n.length); i++) { const d = (y.n[i] ?? 0) - (x.n[i] ?? 0); if (d) return d; }
        if (x.pre === y.pre) return 0;
        return x.pre === null ? -1 : y.pre === null ? 1 : y.pre.localeCompare(x.pre);
    };
    const versions = Object.entries(doc.versions ?? {}).map(([version, v]: [string, any]) => ({
        version,
        fhirVersions: Array.isArray(v?.fhirVersions) ? v.fhirVersions.map(String) : v?.fhirVersion ? [String(v.fhirVersion)] : [],
        date: /^\d{8}/.test(String(v?.date ?? "")) ? `${String(v.date).slice(0, 4)}-${String(v.date).slice(4, 6)}-${String(v.date).slice(6, 8)}` : "",
    })).sort((a, b) => cmp(a.version, b.version));
    const value = { name: opts.name, latest: String(doc["dist-tags"]?.latest ?? versions[0]?.version ?? ""), versions };
    cache[opts.name] = { at: Date.now(), value };
    return value;
}

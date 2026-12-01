/**
 * Returns package rows of a FHIR package registry, cached for an hour per registry
 *
 * packages2 — one GET of https://packages2.fhir.org/packages/catalog: the whole registry (~1500 packages: name,
 * latest version, FHIR version, canonical, kind, date, description); q is ignored, filtering is done by
 * fhirStudio.registrySearch. get-ig — fs.get-ig.org (the registry fcm installs from) has no catalog file, so this asks
 * the search of get-ig.org (`/?search=<q>`, its own UI, at most ~100 rows) and parses the table: name, latest,
 * author, FHIR versions, version count; cached per q. Timeouts 20 s; a failed refresh keeps serving the previous copy
 * and throws only when there is none.
 * @param opts.registry packages2 or get-ig @default "packages2"
 * @param opts.q Search words (get-ig only)
 * @param opts.refresh Fetch again even when the cached copy is fresh
 */
export default async function (ctx: Context, _session: Session | null, opts: { registry?: "packages2" | "get-ig"; q?: string; refresh?: boolean }): Promise<Array<{ name: string; version: string; fhirVersion: string; fhirVersions: string[]; canonical: string; kind: string; date: string; description: string; author: string; versionCount: number }>> {
    const registry = opts.registry === "get-ig" ? "get-ig" : "packages2";
    const q = registry === "get-ig" ? (opts.q ?? "").trim().toLowerCase() : "";
    const st = ((ctx.state as any).fhirStudio ??= {}) as any;
    st.managers ??= {}; st.pending ??= {};
    const caches = (st.catalogs ??= {}) as Record<string, { at: number; rows: any[] }>;
    const key = `${registry}:${q}`;
    const c = caches[key];
    if (c && !opts.refresh && Date.now() - c.at < 3_600_000) return c.rows;
    const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
    try {
        let rows: any[];
        if (registry === "packages2") {
            const res = await fetch("https://packages2.fhir.org/packages/catalog", { signal: AbortSignal.timeout(20_000), headers: { accept: "application/json" } });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const byName = new Map<string, any>();
            for (const x of await res.json() as any[]) {
                if (!x?.name) continue;
                const prev = byName.get(x.name);
                if (!prev || String(x.date ?? "") > String(prev.date ?? "")) byName.set(x.name, x);
            }
            rows = [...byName.values()].map(x => ({ name: String(x.name), version: String(x.version ?? ""), fhirVersion: String(x.fhirVersion ?? ""), fhirVersions: x.fhirVersion ? [String(x.fhirVersion)] : [], canonical: String(x.canonical ?? ""), kind: String(x.kind ?? ""), date: String(x.date ?? "").slice(0, 10), description: String(x.description ?? "").trim(), author: "", versionCount: 0 }));
        } else {
            const res = await fetch(`https://get-ig.org/?search=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(20_000), headers: { "hx-request": "true", accept: "text/html" } });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const html = await res.text();
            rows = [];
            for (const tr of html.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? []) {
                const td = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => text(m[1]!));
                if (td.length < 5 || !td[0]) continue;
                const fv = td[3]!.split(",").map(s => s.trim()).filter(Boolean);
                rows.push({ name: td[0], version: td[1] ?? "", fhirVersion: fv[fv.length - 1] ?? "", fhirVersions: fv, canonical: "", kind: "", date: "", description: "", author: td[2] ?? "", versionCount: Number(td[4]) || 0 });
            }
        }
        rows.sort((a, b) => a.name.localeCompare(b.name));
        caches[key] = { at: Date.now(), rows };
        return rows;
    } catch (e: any) {
        if (c) return c.rows;
        throw new Error(`fhir-studio: ${registry} registry unavailable: ${e?.message ?? e}`);
    }
}

/**
 * Calls the terminology server (Termbox) and returns the parsed FHIR JSON
 *
 * Base url from opts.server, else the fhirStudio.txServer setting (default https://tx.health-samurai.io/fhir).
 * GET with query params, or POST with a FHIR JSON body. An OperationOutcome or a non-2xx answer throws an Error whose
 * message is the server's diagnostics. 30 s timeout.
 * @param opts.path Path after the base, e.g. "ValueSet/$expand"
 * @param opts.params Query parameters; undefined values are dropped, arrays repeat the key
 * @param opts.body FHIR resource to POST (usually Parameters)
 * @param opts.server Base url override
 * @returns { server, ms, data } — data is the FHIR JSON answer
 */
export default async function (ctx: Context, _session: Session | null, opts: { path: string; params?: Record<string, string | number | boolean | undefined | Array<string>>; body?: unknown; server?: string }): Promise<{ server: string; ms: number; data: any }> {
    const server = (opts.server || await ctx.fns.settings.getString({ module: "fhirStudio", scopeType: "global", key: "txServer", fallback: "https://tx.health-samurai.io/fhir" }) || "https://tx.health-samurai.io/fhir").replace(/\/+$/, "");
    const u = new URL(`${server}/${opts.path.replace(/^\/+/, "")}`);
    for (const [k, v] of Object.entries(opts.params ?? {})) {
        if (v === undefined || v === "") continue;
        for (const x of Array.isArray(v) ? v : [v]) u.searchParams.append(k, String(x));
    }
    const t0 = Date.now();
    const res = await fetch(u, {
        method: opts.body ? "POST" : "GET",
        headers: { accept: "application/fhir+json", ...(opts.body ? { "content-type": "application/fhir+json" } : {}) },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(30000),
    });
    const text = await res.text();
    let data: any = null;
    try { data = JSON.parse(text); } catch { /* not json */ }
    const ms = Date.now() - t0;
    if (!res.ok || data?.resourceType === "OperationOutcome") {
        const msg = (data?.issue ?? []).map((i: any) => i.diagnostics ?? i.details?.text).filter(Boolean).join("; ") || text.slice(0, 200) || res.statusText;
        throw new Error(`terminology server ${res.status}: ${msg}`);
    }
    return { server, ms, data };
}

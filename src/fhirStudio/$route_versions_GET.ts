/**
 * Version options of a registry package for the install picker (GET /fhirStudio/versions?name=&current=)
 *
 * Answers bare `<option>` elements, newest first, each labelled with its FHIR release and date; `current` stays
 * selected. When the registry cannot be reached the current version is the only option.
 * @param opts.req Incoming request
 * @param opts.params Route parameters
 */
export default async function (ctx: Context, _session: Session | null, opts: { req: Request; params: Record<string, string> }): Promise<Response> {
    const u = new URL(opts.req.url);
    const name = u.searchParams.get("name") ?? "", current = u.searchParams.get("current") ?? "";
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const rel = (v: string) => v.startsWith("4.0") ? "R4" : v.startsWith("4.3") ? "R4B" : v.startsWith("5.") ? "R5" : v.startsWith("3.") ? "STU3" : v;
    let opts2: string;
    try {
        const r = await ctx.fns.fhirStudio.registryVersions({ name });
        const list = r.versions.length ? r.versions : [{ version: current, fhirVersions: [], date: "" }];
        const sel = list.some(v => v.version === current) ? current : r.latest;
        opts2 = list.map(v => `<option value="${esc(v.version)}"${v.version === sel ? " selected" : ""}>${esc([v.version, v.fhirVersions.map(rel).join("/"), v.date].filter(Boolean).join(" · "))}</option>`).join("");
    } catch {
        opts2 = `<option value="${esc(current)}" selected>${esc(current)}</option>`;
    }
    return new Response(opts2, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

/**
 * Saves an own example from the JSON editor of the example page (POST /fhirStudio/exampleSave)
 *
 * Form fields project, file, json. Checks the signed-in user and the CSRF header, calls fhirStudio.exampleSave
 * (file, row, validation, value index) and answers with a one-line status for the form.
 * @param opts.req Incoming form request
 * @param opts.params Route parameters
 */
export default async function (ctx: Context, _session: Session | null, opts: { req: Request; params: Record<string, string> }): Promise<Response> {
    const req = opts.req;
    const who = await ctx.fns.auth.currentUser({ req });
    const res = (body: string, status = 200) => { const r = new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } }); if (who.setCookie) r.headers.append("set-cookie", who.setCookie); return r; };
    const esc = (text: string) => ctx.fns.w.escape({ text });
    if (who.required && !who.user && !who.legacy) return res("Authentication required", 401);
    if (!await ctx.fns.auth.verifyCsrf({ req, token: req.headers.get("x-csrf-token") ?? "" })) return res("Invalid CSRF token", 403);
    if (Number(req.headers.get("content-length") ?? 0) > 5_000_000) return res("Too large", 413);
    let data: FormData; try { data = await req.formData(); } catch { return res("Invalid form", 400); }
    try {
        const r = await ctx.fns.fhirStudio.exampleSave({ project: String(data.get("project") ?? ""), file: String(data.get("file") ?? ""), resource: String(data.get("json") ?? "") });
        return res(r.valid ? `<span class="fp-ex-st fp-ex-st-valid">saved · valid</span>` : `<span class="fp-ex-st fp-ex-st-errors">saved · ${r.errors} error${r.errors === 1 ? "" : "s"}</span> <span class="fp-dr-note">reload to see them on the Tree and Issues tabs</span>`);
    } catch (e: any) { return res(`<span class="fp-ex-st fp-ex-st-errors">not saved</span> <span class="fp-dr-note">${esc(String(e?.message ?? e))}</span>`); }
}

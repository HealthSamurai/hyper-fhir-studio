/**
 * Loads the vaccination Questionnaire example into a project's drafts (POST /fhirStudio/qExample)
 *
 * Form field project. Checks the signed-in user and the CSRF header, calls fhirStudio.qExample; qSave refreshes the
 * live topic so the open catalogue redraws.
 * @param opts.req Incoming form request
 * @param opts.params Route parameters
 */
export default async function (ctx: Context, _session: Session | null, opts: { req: Request; params: Record<string, string> }): Promise<Response> {
    const req = opts.req;
    const who = await ctx.fns.auth.currentUser({ req });
    const res = (body: string, status = 200) => { const r = new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } }); if (who.setCookie) r.headers.append("set-cookie", who.setCookie); return r; };
    if (who.required && !who.user && !who.legacy) return res("Authentication required", 401);
    if (!await ctx.fns.auth.verifyCsrf({ req, token: req.headers.get("x-csrf-token") ?? "" })) return res("Invalid CSRF token", 403);
    if (Number(req.headers.get("content-length") ?? 0) > 2_000) return res("Form too large", 413);
    let data: FormData; try { data = await req.formData(); } catch { return res("Invalid form", 400); }
    try { const r = await ctx.fns.fhirStudio.qExample({ project: String(data.get("project") ?? "") }); return res(`written ${r.written.length}`); }
    catch (e: any) { return res(String(e?.message ?? e), 400); }
}

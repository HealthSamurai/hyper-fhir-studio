/**
 * Starts a package install from the registry page (POST /fhirStudio/install)
 *
 * Form fields project, name, version. Checks the signed-in user and the CSRF header, starts fhirStudio.install in the
 * background and answers the row's action cell in the "installing" state; the live page redraws when it is done.
 * @param opts.req Incoming form request
 * @param opts.params Route parameters
 */
export default async function (ctx: Context, _session: Session | null, opts: { req: Request; params: Record<string, string> }): Promise<Response> {
    const req = opts.req;
    const who = await ctx.fns.auth.currentUser({ req });
    const html = (body: string, status = 200) => {
        const r = new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
        if (who.setCookie) r.headers.append("set-cookie", who.setCookie);
        return r;
    };
    const esc = (text: string) => ctx.fns.w.escape({ text });
    if (who.required && !who.user && !who.legacy) return html("Authentication required", 401);
    if (!await ctx.fns.auth.verifyCsrf({ req, token: req.headers.get("x-csrf-token") ?? "" })) return html("Invalid CSRF token", 403);
    if (Number(req.headers.get("content-length") ?? 0) > 8_000) return html("Form too large", 413);
    let data: FormData;
    try { data = await req.formData(); } catch { return html("Invalid form", 400); }
    const project = String(data.get("project") ?? ""), name = String(data.get("name") ?? ""), version = String(data.get("version") ?? "");
    try {
        const job = await ctx.fns.fhirStudio.install({ project, package: `${name}@${version}` });
        return html(`<span class="fp-badge fp-busy"><span class="fp-spin" aria-hidden="true"></span>Installing ${esc(job.spec.split("@")[1] ?? version)}…</span>`);
    } catch (e: any) {
        return html(`<span class="fp-badge fp-bad" role="alert">${esc(String(e?.message ?? e))}</span>`);
    }
}

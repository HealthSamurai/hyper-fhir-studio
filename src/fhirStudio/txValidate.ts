/**
 * Checks a code on the terminology server ($validate-code) against a value set or a code system
 *
 * With opts.url (or opts.project + opts.url — the project copy is POSTed inline) validates against the value set;
 * without it validates against the code system alone.
 * @param opts.system Code system url of the code
 * @param opts.code Code
 * @param opts.display Display to check as well
 * @param opts.url ValueSet canonical to validate against
 * @param opts.project Project whose copy of the ValueSet to send
 * @param opts.server Base url override
 * @returns { server, ms, result, display, message }
 */
export default async function (ctx: Context, _session: Session | null, opts: { system: string; code: string; display?: string; url?: string; project?: string; server?: string }): Promise<{ server: string; ms: number; result: boolean; display: string; message: string }> {
    let r;
    if (opts.url) {
        let vs: any = null;
        if (opts.project) { const m: any = await ctx.fns.fhirStudio.store({ project: opts.project }); const [u, v] = opts.url.split("|"); vs = await m.resolve(u!, { version: v }).catch(() => null); }
        const parameter: any[] = [{ name: "system", valueUri: opts.system }, { name: "code", valueCode: opts.code }, ...(opts.display ? [{ name: "display", valueString: opts.display }] : [])];
        r = vs
            ? await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "ValueSet/$validate-code", body: { resourceType: "Parameters", parameter: [{ name: "valueSet", resource: (({ text, expansion, ...rest }: any) => rest)(vs) }, ...parameter] } })
            : await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "ValueSet/$validate-code", params: { url: opts.url, system: opts.system, code: opts.code, display: opts.display } });
    } else r = await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "CodeSystem/$validate-code", params: { url: opts.system, code: opts.code, display: opts.display } });
    const ps: any[] = r.data?.parameter ?? [];
    const get = (n: string) => ps.find(p => p.name === n);
    return { server: r.server, ms: r.ms, result: !!get("result")?.valueBoolean, display: get("display")?.valueString ?? "", message: get("message")?.valueString ?? "" };
}

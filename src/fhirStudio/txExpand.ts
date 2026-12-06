/**
 * Expands a value set on the terminology server ($expand), with text filter and paging
 *
 * Three ways to name the value set: opts.valueSet (a ValueSet resource, POSTed inline), opts.project + opts.url (the
 * project's own copy is POSTed inline — works for IG value sets the server does not hold; falls back to GET by url when
 * the project has none), or opts.url alone (GET by canonical). opts.system expands a whole code system
 * (an inline ValueSet including the system). Hierarchical expansions are flattened with depth.
 * @param opts.project Project whose copy of the ValueSet to send
 * @param opts.url ValueSet canonical (|version honoured)
 * @param opts.valueSet ValueSet resource to expand
 * @param opts.system Code system url — expand all its codes
 * @param opts.filter Text filter (server-side, code and display)
 * @param opts.count Page size @default 50
 * @param opts.offset Offset @default 0
 * @param opts.server Base url override
 * @returns { server, ms, total, offset, count, mode, usedSystems, contains: [{ system, code, display, version, depth, inactive, abstract }] }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; url?: string; valueSet?: any; system?: string; filter?: string; count?: number; offset?: number; server?: string }): Promise<{ server: string; ms: number; total: number | null; offset: number; count: number; mode: string; usedSystems: string[]; contains: Array<{ system: string; code: string; display: string; version: string; depth: number; inactive: boolean; abstract: boolean }> }> {
    const count = Math.max(1, Math.min(1000, Number(opts.count) || 50)), offset = Math.max(0, Number(opts.offset) || 0);
    let vs: any = opts.valueSet, mode = "inline";
    if (!vs && opts.system) vs = { resourceType: "ValueSet", status: "active", compose: { include: [{ system: opts.system }] } };
    if (!vs && opts.project && opts.url) {
        const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
        const [u, v] = opts.url.split("|");
        vs = await m.resolve(u!, { version: v }).catch(() => null);
        mode = vs ? "project copy" : "by url";
    }
    if (!vs && !opts.url) throw new Error("txExpand: give valueSet, system, or url");
    const extra = [
        ...(opts.filter ? [{ name: "filter", valueString: opts.filter }] : []),
        { name: "count", valueInteger: count }, { name: "offset", valueInteger: offset },
    ];
    const r = vs
        ? await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "ValueSet/$expand", body: { resourceType: "Parameters", parameter: [{ name: "valueSet", resource: (({ text, expansion, ...rest }: any) => rest)(vs) }, ...extra] } })
        : await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "ValueSet/$expand", params: { url: opts.url, filter: opts.filter, count, offset } });
    if (!vs) mode = "by url";
    const e = r.data?.expansion ?? {};
    const contains: any[] = [];
    const walk = (xs: any[], depth: number) => { for (const c of xs ?? []) { if (c.code) contains.push({ system: c.system ?? "", code: c.code, display: c.display ?? "", version: c.version ?? "", depth, inactive: !!c.inactive, abstract: !!c.abstract }); walk(c.contains, depth + 1); } };
    walk(e.contains, 0);
    const usedSystems = (e.parameter ?? []).filter((p: any) => p.name === "used-codesystem").map((p: any) => String(p.valueUri ?? p.valueCanonical ?? ""));
    return { server: r.server, ms: r.ms, total: typeof e.total === "number" ? e.total : null, offset, count, mode, usedSystems, contains };
}

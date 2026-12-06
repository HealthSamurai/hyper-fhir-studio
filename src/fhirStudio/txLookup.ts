/**
 * Looks up one code on the terminology server ($lookup): display, designations and properties
 *
 * Properties keep the server's order; parent/child/coded values stay as codes (resolve their display with another
 * lookup when needed). SNOMED attribute properties come with numeric codes.
 * @param opts.system Code system url
 * @param opts.code Code
 * @param opts.version Code system version
 * @param opts.server Base url override
 * @returns { server, ms, system, code, display, name, version, abstract, inactive, designations: [{ language, use, value }], properties: [{ code, value, type }] }
 */
export default async function (ctx: Context, _session: Session | null, opts: { system: string; code: string; version?: string; server?: string }): Promise<{ server: string; ms: number; system: string; code: string; display: string; name: string; version: string; abstract: boolean; inactive: boolean; designations: Array<{ language: string; use: string; value: string }>; properties: Array<{ code: string; value: string; type: string }> }> {
    const r = await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "CodeSystem/$lookup", params: { system: opts.system, code: opts.code, version: opts.version } });
    const ps: any[] = r.data?.parameter ?? [];
    const val = (p: any) => { for (const [k, v] of Object.entries(p ?? {})) if (k.startsWith("value")) return { type: k.slice(5), v }; return { type: "", v: undefined }; };
    const str = (x: any) => x === undefined || x === null ? "" : typeof x === "object" ? (x.code ? `${x.code}${x.display ? " " + x.display : ""}` : JSON.stringify(x)) : String(x);
    const one = (n: string) => str(val(ps.find(p => p.name === n)).v);
    const part = (p: any, n: string) => (p.part ?? []).find((x: any) => x.name === n);
    const properties = ps.filter(p => p.name === "property").map(p => { const v = val(part(p, "value")); return { code: str(val(part(p, "code")).v), value: str(v.v), type: v.type }; });
    const designations = ps.filter(p => p.name === "designation").map(p => ({ language: str(val(part(p, "language")).v), use: (() => { const u: any = val(part(p, "use")).v; return u?.display ?? u?.code ?? ""; })(), value: str(val(part(p, "value")).v) }));
    const prop = (c: string) => properties.find(p => p.code === c)?.value;
    return {
        server: r.server, ms: r.ms, system: one("system") || opts.system, code: one("code") || opts.code, display: one("display"), name: one("name"), version: one("version"),
        abstract: one("abstract") === "true" || prop("notSelectable") === "true", inactive: prop("inactive") === "true" || prop("status") === "retired",
        designations, properties,
    };
}

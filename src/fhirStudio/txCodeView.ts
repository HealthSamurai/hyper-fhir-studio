/**
 * Shows one code from the terminology server: $lookup card with designations and properties
 *
 * Display, system and version; designations (language, use, value); properties as a table where parent/child and
 * other coded values of the same system link to their own card. With opts.valueSet also checks the code against that
 * value set ($validate-code) and shows the verdict.
 * @view
 * @param opts.system Code system url
 * @param opts.code Code
 * @param opts.project Project (breadcrumbs, value set copy)
 * @param opts.valueSet ValueSet canonical to validate the code against
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { system: string; code: string; project?: string; valueSet?: string; onlyModel?: boolean }): Promise<any> {
    const tail = (u: string) => u.split("|")[0]!.replace(/\/$/, "").split("/").pop() ?? u;
    const card = (code: string) => ctx.fns.rpc.url({ fn: "fhirStudio.txCodeView", params: Object.fromEntries(Object.entries({ system: opts.system, code, project: opts.project }).filter(([, v]) => v)) });
    const P = opts.project;
    const links = P ? [
        { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }), active: false },
        { id: "tx", label: "Terminology", href: ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: { project: P, system: opts.system } }), active: false },
    ] : [{ id: "tx", label: "Terminology", href: ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: { system: opts.system } }), active: false }];
    const crumbs = [{ label: "FHIR Studio" }, ...(P ? [{ label: P, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: P } }) }] : []),
        { label: tail(opts.system), href: ctx.fns.rpc.url({ fn: "fhirStudio.txSearchView", params: Object.fromEntries(Object.entries({ project: P, system: opts.system }).filter(([, v]) => v)) }) }, { label: opts.code }];
    let l: any = null, error = "", check: null | { ok: boolean; text: string; href?: string } = null;
    try { l = await ctx.fns.fhirStudio.txLookup({ system: opts.system, code: opts.code }); } catch (e) { error = String((e as Error).message ?? e); }
    if (opts.valueSet) {
        try {
            const v = await ctx.fns.fhirStudio.txValidate({ system: opts.system, code: opts.code, url: opts.valueSet, project: P });
            check = { ok: v.result, text: v.result ? `In value set ${tail(opts.valueSet)}` : (v.message || `Not in value set ${tail(opts.valueSet)}`), href: P ? ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: P, url: opts.valueSet, tab: "server" } }) : undefined };
        } catch (e) { check = { ok: false, text: String((e as Error).message ?? e) }; }
    }
    const coded = new Set(["parent", "child"]);
    const names: Record<string, string> = { "116680003": "is a", "363698007": "finding site", "116676008": "associated morphology", "246075003": "causative agent", "370135005": "pathological process", "900000000000444006": "definition status", "263502005": "clinical course", "42752001": "due to", "47429007": "associated with" };
    const model = {
        crumbs, links, title: l?.display || opts.code,
        meta: `${opts.code} · ${opts.system}${l?.version ? " | " + l.version : ""}${l ? ` · ${l.ms} ms` : ""}`,
        error, check,
        flags: l ? [...(l.abstract ? ["abstract"] : []), ...(l.inactive ? ["inactive"] : [])] : [],
        designations: (l?.designations ?? []).map((d: any) => ({ language: d.language, use: d.use, value: d.value })),
        properties: (l?.properties ?? []).map((p: any) => ({
            code: p.code, label: names[p.code] ?? p.code, value: p.value,
            href: p.type === "Code" && (coded.has(p.code) || /^\d+$/.test(p.code) || /^LP|^\d+-\d$/.test(p.value)) && !/^\d{18}$/.test(p.value) ? card(p.value) : undefined,
        })),
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.txCodeDraw(model);
}

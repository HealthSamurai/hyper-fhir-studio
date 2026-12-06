/**
 * Builds the txTableDraw model for one page of a terminology-server expansion
 *
 * Calls fhirStudio.txExpand (50 codes a page), turns errors into model.error, links every code to
 * fhirStudio.txCodeView (with the value set url when there is one) and builds pager links through opts.selfParams.
 * @param opts.project Project (for the project copy of the value set and for code links)
 * @param opts.url ValueSet canonical
 * @param opts.system Code system url — expand the whole system instead
 * @param opts.q Text filter
 * @param opts.page Page from 1
 * @param opts.view View function the form and pager point to, e.g. "fhirStudio.resourceView"
 * @param opts.selfParams Params of that view, without q and page
 * @returns The txTableDraw model
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; url?: string; system?: string; q?: string; page?: number | string; view: string; selfParams: Record<string, string> }): Promise<any> {
    const size = 50, page = Math.max(1, Math.floor(Number(opts.page) || 1)), q = (opts.q ?? "").trim();
    const host = (s: string) => s.replace(/^https?:\/\//, "").split("/")[0]!;
    const href = (p: Record<string, unknown>) => ctx.fns.rpc.url({ fn: opts.view, params: Object.fromEntries(Object.entries({ ...opts.selfParams, ...p }).filter(([, v]) => v !== undefined && v !== "")) });
    const form = { action: `/rpc/${opts.view}`, hidden: Object.entries(opts.selfParams).map(([name, value]) => ({ name, value })), q, placeholder: "Search codes on the terminology server…" };
    try {
        const e = await ctx.fns.fhirStudio.txExpand({ project: opts.project, url: opts.url, system: opts.system, filter: q || undefined, count: size, offset: (page - 1) * size });
        const total = e.total, from = e.offset + 1, to = e.offset + e.contains.length;
        const systems = [...new Set(e.contains.map(c => c.system))];
        return {
            form, error: "", showSystem: systems.length > 1,
            summary: `${total ?? "?"} codes · ${host(e.server)} · ${e.ms} ms`,
            notes: [
                ...(opts.url ? [e.mode === "project copy" ? "Expanded by the server from the project's copy of this ValueSet" : "Expanded by the server from its own copy (by url)"] : []),
                ...(e.usedSystems.length ? [`Used: ${e.usedSystems.join(", ")}`] : []),
            ],
            rows: e.contains.map(c => ({ ...c, href: ctx.fns.rpc.url({ fn: "fhirStudio.txCodeView", params: Object.fromEntries(Object.entries({ system: c.system, code: c.code, project: opts.project, valueSet: opts.url }).filter(([, v]) => v)) }) })),
            page: e.contains.length ? `${from}–${to}${total !== null ? ` of ${total}` : ""}` : "",
            prevHref: page > 1 ? href({ q, page: page - 1 }) : undefined,
            nextHref: (total !== null ? to < total : e.contains.length === size) ? href({ q, page: page + 1 }) : undefined,
        };
    } catch (err) {
        return { form, error: String((err as Error).message ?? err), summary: "", notes: [], showSystem: false, rows: [], page: "" };
    }
}

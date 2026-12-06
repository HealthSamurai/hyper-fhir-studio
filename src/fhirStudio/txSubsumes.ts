/**
 * Tests the hierarchy relation of two codes of one code system on the terminology server ($subsumes)
 * @param opts.system Code system url
 * @param opts.codeA First code
 * @param opts.codeB Second code
 * @param opts.server Base url override
 * @returns { server, ms, outcome } — equivalent | subsumes (A is an ancestor of B) | subsumed-by | not-subsumed
 */
export default async function (ctx: Context, _session: Session | null, opts: { system: string; codeA: string; codeB: string; server?: string }): Promise<{ server: string; ms: number; outcome: string }> {
    const r = await ctx.fns.fhirStudio.txFetch({ server: opts.server, path: "CodeSystem/$subsumes", params: { system: opts.system, codeA: opts.codeA, codeB: opts.codeB } });
    return { server: r.server, ms: r.ms, outcome: (r.data?.parameter ?? []).find((p: any) => p.name === "outcome")?.valueCode ?? "" };
}

/**
 * Searches canonicals of a project with FCM smartSearch
 *
 * Words are matched by FCM's smartSearch (prefix match over url and name parts). Filters go to FCM as is:
 * resourceType, type, kind, and package (name; the installed version is taken from packages()).
 * @param opts.project Project name
 * @param opts.q Search words, space separated
 * @param opts.resourceType Canonical resource type, e.g. StructureDefinition
 * @param opts.type StructureDefinition type, e.g. Claim or Extension
 * @param opts.kind StructureDefinition kind: resource, complex-type, primitive-type, logical
 * @param opts.package Package name to search in
 * @param opts.limit Max rows, default 50
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; q: string; resourceType?: string; type?: string; kind?: string; package?: string; limit?: number }): Promise<{ total: number; rows: { resourceType: string; url: string; version: string | null; type: string | null; kind: string | null; package: string }[] }> {
    const m: any = await ctx.fns.fhirStudio.manager({ project: opts.project });
    if (!m) return { total: 0, rows: [] };
    const filters: any = {};
    if (opts.resourceType) filters.resourceType = opts.resourceType;
    if (opts.type) filters.type = opts.type;
    if (opts.kind) filters.kind = opts.kind;
    if (opts.package) {
        const p = (await m.packages() as { name: string; version: string }[]).find((x) => x.name === opts.package);
        if (!p) throw new Error(`package ${opts.package} is not installed in project ${opts.project}`);
        filters.package = p;
    }
    const words = String(opts.q ?? "").split(/\s+/).filter(Boolean);
    const hits: any[] = await m.smartSearch(words, filters);
    return { total: hits.length, rows: hits.slice(0, opts.limit ?? 50).map((e) => ({ resourceType: e.resourceType, url: e.url, version: e.version ?? null, type: e.type ?? null, kind: e.kind ?? null, package: `${e.package?.name}@${e.package?.version}` })) };
}

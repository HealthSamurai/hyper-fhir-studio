/**
 * Canonical statistics of a project or one package, counted over the FCM index
 *
 * Groups the project's CanonicalManager searchEntries() by resource type, and StructureDefinitions additionally by
 * kind (resource profile, extension, logical, datatype…) when the index entry carries it.
 * @param opts.project Project name
 * @param opts.package Package name to count only its canonicals
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package?: string }): Promise<{ total: number; packages: number; byType: { type: string; count: number }[]; byPackage: { package: string; count: number }[] }> {
    const m: any = await ctx.fns.fhirStudio.manager({ project: opts.project });
    if (!m) return { total: 0, packages: 0, byType: [], byPackage: [] };
    let entries: any[] = await m.searchEntries({});
    if (opts.package) entries = entries.filter((e) => e.package?.name === opts.package);
    const t: Record<string, number> = {}, p: Record<string, number> = {};
    for (const e of entries) {
        const sd = e.resourceType === "StructureDefinition" && e.kind ? `StructureDefinition/${e.type === "Extension" ? "extension" : e.kind}` : e.resourceType;
        t[sd] = (t[sd] ?? 0) + 1;
        const k = `${e.package?.name}@${e.package?.version}`; p[k] = (p[k] ?? 0) + 1;
    }
    const sort = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
    return { total: entries.length, packages: Object.keys(p).length, byType: sort(t).map(([type, count]) => ({ type, count })), byPackage: sort(p).map(([pkg, count]) => ({ package: pkg, count })) };
}

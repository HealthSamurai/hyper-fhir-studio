/**
 * Lists the packages of a project through FCM, with declared dependencies and canonical counts
 *
 * Everything comes from the project's CanonicalManager (fhirStudio.manager): packages(), packageJson() and
 * searchEntries(). Postgres is not read. For each package: name, version, FHIR versions, canonical count, and the
 * dependencies it declares, each marked ok / mismatch (another version is installed) / missing.
 * @param opts.project Project name
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<{ name: string; version: string; fhirVersions: string[]; canonicals: number; description: string; dependencies: { name: string; version: string; installed: string | null; status: "ok" | "mismatch" | "missing" }[] }[]> {
    const m: any = await ctx.fns.fhirStudio.manager({ project: opts.project });
    if (!m) return [];
    const pkgs: { name: string; version: string }[] = await m.packages();
    const entries: any[] = await m.searchEntries({});
    const count: Record<string, number> = {};
    for (const e of entries) { const k = `${e.package?.name}@${e.package?.version}`; count[k] = (count[k] ?? 0) + 1; }
    const installed = new Map(pkgs.map((p) => [p.name, p.version]));
    const out = [];
    for (const p of pkgs) {
        const pj: any = await m.packageJson(p.name).catch(() => ({}));
        const dependencies = Object.entries(pj.dependencies ?? {}).map(([name, version]) => {
            const have = installed.get(name) ?? null;
            const status: "ok" | "mismatch" | "missing" = have == null ? "missing" : have === version ? "ok" : "mismatch";
            return { name, version: String(version), installed: have, status };
        });
        out.push({ name: p.name, version: p.version, fhirVersions: pj.fhirVersions ?? [], canonicals: count[`${p.name}@${p.version}`] ?? 0, description: String(pj.description ?? ""), dependencies });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
}

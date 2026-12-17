/**
 * Dependency tree of one package of a project, read through FCM
 *
 * Walks packageJson().dependencies of the project's CanonicalManager from the given package down. A node whose
 * package is not installed, or is installed in another version, is marked missing / mismatch and not expanded.
 * A package already shown higher in the tree is marked seen and not expanded again.
 * @param opts.project Project name
 * @param opts.package Root package name
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package: string }): Promise<{ depth: number; name: string; version: string; installed: string | null; status: "ok" | "mismatch" | "missing" | "seen" }[]> {
    const m: any = await ctx.fns.fhirStudio.manager({ project: opts.project });
    if (!m) return [];
    const installed = new Map((await m.packages() as { name: string; version: string }[]).map((p) => [p.name, p.version]));
    const rows: { depth: number; name: string; version: string; installed: string | null; status: "ok" | "mismatch" | "missing" | "seen" }[] = [];
    const seen = new Set<string>();
    const walk = async (name: string, version: string, depth: number) => {
        const have = installed.get(name) ?? null;
        if (have == null) { rows.push({ depth, name, version, installed: null, status: "missing" }); return; }
        if (seen.has(name)) { rows.push({ depth, name, version, installed: have, status: have === version ? "seen" : "mismatch" }); return; }
        seen.add(name);
        rows.push({ depth, name, version, installed: have, status: have === version || !version ? "ok" : "mismatch" });
        const pj: any = await m.packageJson(name).catch(() => ({}));
        for (const [n, v] of Object.entries(pj.dependencies ?? {})) await walk(n, String(v), depth + 1);
    };
    await walk(opts.package, installed.get(opts.package) ?? "", 0);
    return rows;
}

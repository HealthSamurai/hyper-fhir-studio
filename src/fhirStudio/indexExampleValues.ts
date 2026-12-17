/**
 * Fills the path → value index of a project's example instances (fhir_studio.example_values)
 *
 * For every example of the project's packages (fhir_studio.examples) it walks fhirStudio.exampleTree and stores one
 * row per value leaf: rt (resource type of the nearest resource), profile (its first meta.profile), path without
 * indexes (Claim.item.servicedDate), ext (extension url when the value sits in an extension), value (cut to 500
 * chars), note (display / unit next to the value) and type. A package that already has rows is skipped unless force.
 * @param opts.project Project name
 * @param opts.force Rebuild packages that are already indexed
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; force?: boolean }): Promise<{ packages: { package: string; examples: number; values: number; skipped: boolean }[]; values: number; ms: number }> {
    const t0 = Date.now();
    const pkgs = await ctx.fns.procs.db.select({
        sql: `SELECT pp.name, pp.version, count(e.file)::int n,
                     EXISTS (SELECT 1 FROM fhir_studio.example_values v WHERE v.pkg_name = pp.name AND v.pkg_version = pp.version) indexed
              FROM fhir_studio.project_packages pp JOIN fhir_studio.examples e ON e.pkg_name = pp.name AND e.pkg_version = pp.version
              WHERE pp.project = ? GROUP BY pp.name, pp.version ORDER BY pp.name`,
        params: [opts.project],
    });
    const out: { package: string; examples: number; values: number; skipped: boolean }[] = [];
    let total = 0;
    for (const p of pkgs as any[]) {
        if (p.indexed && !opts.force) { out.push({ package: `${p.name}@${p.version}`, examples: Number(p.n), values: 0, skipped: true }); continue; }
        await ctx.fns.procs.db.run({ sql: `DELETE FROM fhir_studio.example_values WHERE pkg_name = ? AND pkg_version = ?`, params: [p.name, p.version] });
        const ex = await ctx.fns.procs.db.select({ sql: `SELECT file, resource FROM fhir_studio.examples WHERE pkg_name = ? AND pkg_version = ?`, params: [p.name, p.version] });
        const cols: string[][] = [[], [], [], [], [], [], [], []];
        for (const e of ex as any[]) {
            const { rows } = ctx.fns.fhirStudio.exampleTree({ resource: e.resource, maxRows: 20000 });
            for (const r of rows) {
                if (r.kind !== "value" || !r.path || r.value === "") continue;
                const vals = [e.file, r.rt ?? "", r.profile ?? "", r.path, r.ext ?? "", String(r.value).slice(0, 500), r.note ?? "", r.type ?? ""];
                vals.forEach((v, i) => cols[i]!.push(v));
            }
        }
        const n = cols[0]!.length;
        for (let i = 0; i < n; i += 5000) {
            const part = cols.map(c => c.slice(i, i + 5000));
            await ctx.fns.procs.db.run({
                sql: `INSERT INTO fhir_studio.example_values (pkg_name, pkg_version, file, rt, profile, path, ext, value, note, type)
                      SELECT ?, ?, f, rt, NULLIF(pr,''), pa, NULLIF(ex,''), va, no, NULLIF(ty,'')
                      FROM unnest(?::text[], ?::text[], ?::text[], ?::text[], ?::text[], ?::text[], ?::text[], ?::text[]) AS t(f, rt, pr, pa, ex, va, no, ty)`,
                params: [p.name, p.version, ...part],
            });
        }
        total += n;
        out.push({ package: `${p.name}@${p.version}`, examples: ex.length, values: n, skipped: false });
    }
    return { packages: out, values: total, ms: Date.now() - t0 };
}

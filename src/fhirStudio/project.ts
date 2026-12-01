/**
 * Reads one FHIR package project by name
 *
 * Returns the fhir_studio.projects row (id, name, dir, packages, created_at) or throws when it does not exist.
 * @param opts.project Project name
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<{ id: number; name: string; dir: string; packages: string[]; created_at: string }> {
    const [row] = await ctx.fns.procs.db.select({ sql: "SELECT id, name, dir, packages, created_at FROM fhir_studio.projects WHERE name = ?", params: [opts.project] });
    if (!row) throw new Error(`fhir-studio: project not found: ${opts.project}`);
    return { id: Number(row.id), name: String(row.name), dir: String(row.dir), packages: (row.packages ?? []) as string[], created_at: String(row.created_at) };
}

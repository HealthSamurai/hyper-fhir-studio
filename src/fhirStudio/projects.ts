/**
 * Lists FHIR package projects
 *
 * Returns every project row with its directory and requested package specs, newest first.
 */
export default async function (ctx: Context, _session: Session | null, _opts?: {}): Promise<Array<{ id: number; name: string; dir: string; packages: string[]; created_at: string }>> {
    const rows = await ctx.fns.procs.db.select({ sql: "SELECT id, name, dir, packages, created_at FROM fhir_studio.projects ORDER BY created_at DESC", params: [] });
    return rows.map((r: any) => ({ id: Number(r.id), name: String(r.name), dir: String(r.dir), packages: (r.packages ?? []) as string[], created_at: String(r.created_at) }));
}

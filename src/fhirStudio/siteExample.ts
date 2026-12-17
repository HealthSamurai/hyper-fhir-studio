/**
 * Copies a bundled example site into a project's `site/` folder (creates the project when missing)
 *
 * Examples live in the plugin's `examples/<name>/` as Markdown pages. "vaccination-site" is a hand-written clinical
 * model in ART-DECOR style: a vaccination dataset (person, vaccination, reaction) with descriptions, examples, choice
 * lists, three scenarios (record today's vaccination, certificate, reported history) with must / if known / only if /
 * never rules and conditions, and three decisions. Existing pages are kept unless overwrite is set.
 * @param opts.project Project name
 * @param opts.example Example folder name @default "vaccination-site"
 * @param opts.overwrite Replace pages that already exist @default false
 * @returns { dir, written, kept }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; example?: string; overwrite?: boolean }): Promise<{ dir: string; written: string[]; kept: string[] }> {
    const { dirname, join } = await import("node:path");
    const { mkdir } = await import("node:fs/promises");
    const name = opts.example ?? "vaccination-site";
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`siteExample: bad example name ${name}`);
    const exists = await ctx.fns.procs.db.select({ sql: "SELECT 1 FROM fhir_studio.projects WHERE name = ?", params: [opts.project] });
    if (!exists.length) await ctx.fns.fhirStudio.createProject({ name: opts.project });
    const meta: any = await ctx.fns.procs.dev.where({ name: "fhirStudio.siteExample" });
    const src = join(dirname(String(meta.abs)), "../../examples", name);
    const dir = `${(await ctx.fns.fhirStudio.project({ project: opts.project })).dir}/site`;
    const written: string[] = [], kept: string[] = [];
    for await (const rel of new Bun.Glob("**/*.md").scan({ cwd: src })) {
        const file = `${dir}/${rel}`;
        if (!opts.overwrite && await Bun.file(file).exists()) { kept.push(rel); continue; }
        await mkdir(dirname(file), { recursive: true });
        await Bun.write(file, Bun.file(`${src}/${rel}`));
        written.push(rel);
    }
    try { ctx.fns.procs.events.refresh({ topic: "fhirStudio" }); } catch { /* no live listeners */ }
    return { dir, written: written.sort(), kept: kept.sort() };
}

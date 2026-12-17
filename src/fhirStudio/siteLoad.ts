/**
 * Reads a project's site folder from disk and indexes it: every `.md` page under `<project dir>/site`
 *
 * Skips `_*` and dot folders (tooling) and the build output `dist/`. Returns the Site (fhirStudio.siteIndex) and the
 * folder path. An empty or missing folder gives a Site with no pages.
 * @param opts.project Project name
 * @returns { dir, site }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<{ dir: string; site: types.fhirStudio.Site }> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const dir = `${p.dir}/site`;
    const files: Array<{ path: string; text: string }> = [];
    const glob = new Bun.Glob("**/*.md");
    try {
        for await (const rel of glob.scan({ cwd: dir, onlyFiles: true })) {
            if (rel.split("/").some(s => s.startsWith("_") || s.startsWith(".")) || rel.startsWith("dist/")) continue;
            files.push({ path: rel, text: await Bun.file(`${dir}/${rel}`).text() });
        }
    } catch { /* no site folder yet: an empty site */ }
    return { dir, site: ctx.fns.fhirStudio.siteIndex({ files }) };
}

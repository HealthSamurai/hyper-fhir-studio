import { readdir, readFile, stat } from "node:fs/promises";
import { join, basename } from "node:path";

/**
 * Loads a user's FHIR JSON file, or every .json file of a folder, into a project as own examples
 *
 * Each file goes through fhirStudio.exampleSave (copied to <project dir>/examples/, stored, validated, indexed).
 * Without path it re-reads <project dir>/examples/ itself — fhirStudio.load calls this to keep own examples linked
 * after it rebuilds the project's package list. Files that are not JSON or have no resourceType are listed in skipped.
 * @param opts.project Project name
 * @param opts.path A .json file or a folder; omitted = the project's own examples folder
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; path?: string }): Promise<{ saved: Array<{ file: string; valid: boolean; errors: number }>; skipped: Array<{ file: string; reason: string }> }> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const src = opts.path ?? join(p.dir, "examples");
    const st = await stat(src).catch(() => null);
    if (!st) { if (opts.path) throw new Error(`no such file or folder: ${src}`); return { saved: [], skipped: [] }; }
    const files = st.isDirectory() ? (await readdir(src)).filter(f => f.endsWith(".json") && !f.startsWith(".")).map(f => join(src, f)) : [src];
    const saved: Array<{ file: string; valid: boolean; errors: number }> = [], skipped: Array<{ file: string; reason: string }> = [];
    for (const f of files) {
        let r: any;
        try { r = JSON.parse(await readFile(f, "utf8")); } catch { skipped.push({ file: basename(f), reason: "not JSON" }); continue; }
        if (!r || typeof r.resourceType !== "string") { skipped.push({ file: basename(f), reason: "no resourceType" }); continue; }
        try { const s = await ctx.fns.fhirStudio.exampleSave({ project: opts.project, file: basename(f), resource: r }); saved.push({ file: s.file, valid: s.valid, errors: s.errors }); }
        catch (e: any) { skipped.push({ file: basename(f), reason: String(e?.message ?? e).slice(0, 200) }); }
    }
    return { saved, skipped };
}

import { mkdir, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";

/**
 * Saves one own example of a project: file, row, validation and value index
 *
 * Own examples live in <project dir>/examples/<file> and in fhir_studio.examples under the project's pseudo-package
 * <project>.examples@local (a row in fhir_studio.packages, linked in fhir_studio.project_packages), so every examples
 * function and view sees them next to the package examples. On save: the JSON is parsed (resourceType required), the
 * file written, the row upserted (title, profiles, Bundle types), the resource validated (fhirStudio.validate, issues
 * stored on the row) and its values re-indexed (fhir_studio.example_values).
 * @param opts.project Project name
 * @param opts.file File name, e.g. claim-draft.json (only the base name is used; .json added when missing)
 * @param opts.resource The resource as an object or JSON text
 * @param opts.terminology Check bindings on the terminology server @default false
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; file: string; resource: any; terminology?: boolean }): Promise<{ package: string; file: string; path: string; valid: boolean; errors: number; warnings: number; issues: Array<{ severity: string; code: string; path: string; message: string }> }> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    let r: any = opts.resource;
    if (typeof r === "string") { try { r = JSON.parse(r); } catch (e: any) { throw new Error(`not valid JSON: ${e?.message ?? e}`); } }
    if (!r || typeof r !== "object" || typeof r.resourceType !== "string") throw new Error("not a FHIR resource: resourceType is missing");
    let file = basename(String(opts.file || `${r.resourceType}-${r.id ?? Date.now()}`)).replace(/[^\w.\-]+/g, "-");
    if (!file.endsWith(".json")) file += ".json";
    const name = `${opts.project}.examples`, version = "local";
    const dir = join(p.dir, "examples"), path = join(dir, file);
    await mkdir(dir, { recursive: true });
    await writeFile(path, JSON.stringify(r, null, 2) + "\n");
    await ctx.fns.procs.db.run({
        sql: `INSERT INTO fhir_studio.packages(name, version, fhir_versions, title, description, manifest, files, loaded_at, examples)
              VALUES (?, ?, '[]'::jsonb, ?, 'Own examples of the project', ?::jsonb, 0, now(), 0) ON CONFLICT (name, version) DO NOTHING`,
        params: [name, version, `${opts.project} examples`, JSON.stringify({ name, version })],
    });
    await ctx.fns.procs.db.run({ sql: "INSERT INTO fhir_studio.project_packages(project, name, version) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", params: [opts.project, name, version] });
    const inner: any[] = r.resourceType === "Bundle" ? (r.entry ?? []).map((e: any) => e?.resource).filter((x: any) => x && typeof x === "object") : [];
    const profiles = [...new Set([r, ...inner].flatMap((x: any) => (x.meta?.profile ?? []).map((u: string) => String(u).split("|")[0])))];
    const types = [...new Set(inner.map((x: any) => String(x.resourceType)))];
    const title = String(r.title ?? (typeof r.name === "string" ? r.name : r.name?.[0]?.text) ?? r.id ?? file);
    await ctx.fns.procs.db.run({
        sql: `INSERT INTO fhir_studio.examples(pkg_name, pkg_version, file, path, resource_type, id, title, profiles, types, entries, resource)
              VALUES (?, ?, ?, ?, ?, ?, ?, ARRAY(SELECT jsonb_array_elements_text(?::jsonb)), ARRAY(SELECT jsonb_array_elements_text(?::jsonb)), ?, ?::jsonb)
              ON CONFLICT (pkg_name, pkg_version, file) DO UPDATE SET path = EXCLUDED.path, resource_type = EXCLUDED.resource_type, id = EXCLUDED.id, title = EXCLUDED.title,
                profiles = EXCLUDED.profiles, types = EXCLUDED.types, entries = EXCLUDED.entries, resource = EXCLUDED.resource, errors = NULL, warnings = NULL, issues = NULL, checked_at = NULL`,
        params: [name, version, file, path, r.resourceType, r.id ?? null, title, JSON.stringify(profiles), JSON.stringify(types), inner.length, JSON.stringify(r)],
    });
    await ctx.fns.procs.db.run({ sql: "UPDATE fhir_studio.packages SET examples = (SELECT count(*) FROM fhir_studio.examples WHERE pkg_name = ? AND pkg_version = ?) WHERE name = ? AND version = ?", params: [name, version, name, version] });
    const v = await ctx.fns.fhirStudio.validate({ project: opts.project, resource: r, terminology: opts.terminology ?? false });
    await ctx.fns.procs.db.run({
        sql: "UPDATE fhir_studio.examples SET errors = ?, warnings = ?, issues = ?::jsonb, checked_at = now() WHERE pkg_name = ? AND pkg_version = ? AND file = ?",
        params: [v.errors, v.warnings, JSON.stringify(v.issues), name, version, file],
    });
    // value index for this one file
    await ctx.fns.procs.db.run({ sql: "DELETE FROM fhir_studio.example_values WHERE pkg_name = ? AND pkg_version = ? AND file = ?", params: [name, version, file] });
    const cols: string[][] = [[], [], [], [], [], [], []];
    for (const x of ctx.fns.fhirStudio.exampleTree({ resource: r, maxRows: 20000 }).rows) {
        if (x.kind !== "value" || !x.path || x.value === "") continue;
        [x.rt ?? "", x.profile ?? "", x.path, x.ext ?? "", String(x.value).slice(0, 500), x.note ?? "", x.type ?? ""].forEach((s, i) => cols[i]!.push(s));
    }
    if (cols[0]!.length) await ctx.fns.procs.db.run({
        sql: `INSERT INTO fhir_studio.example_values (pkg_name, pkg_version, file, rt, profile, path, ext, value, note, type)
              SELECT ?, ?, ?, rt, NULLIF(pr,''), pa, NULLIF(ex,''), va, no, NULLIF(ty,'')
              FROM unnest(?::text[], ?::text[], ?::text[], ?::text[], ?::text[], ?::text[], ?::text[]) AS t(rt, pr, pa, ex, va, no, ty)`,
        params: [name, version, file, ...cols],
    });
    try { await ctx.fns.procs.events.refresh({ topic: `fhirStudio:example:${opts.project}` }); } catch {}
    return { package: `${name}@${version}`, file, path, valid: v.valid, errors: v.errors, warnings: v.warnings, issues: v.issues };
}

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Loads the example instances of a project's installed packages into fhir_studio.examples
 *
 * Reads every *.json in each package's example/ folder (the folder fhirStudio.load skips: it keeps canonical resources
 * only). One row per file: resource type, id, a title (Bundle → its first Patient's name or Claim/… type, else
 * resource.title/name/id), the profiles it claims (meta.profile of the resource and, for a Bundle, of every entry) and the
 * resource types inside a Bundle. Rows are keyed by package name@version, shared between projects; a package already
 * loaded is skipped unless force. Sets packages.examples to the count.
 * @param opts.project Project name
 * @param opts.force Reload packages whose examples are already in the database
 * @param opts.packages Only these package names (default: every installed package)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; force?: boolean; packages?: string[] }): Promise<{ project: string; loaded: Array<{ package: string; examples: number }>; skipped: string[]; ms: number }> {
    const t0 = Date.now();
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const roots: string[] = [];
    for (const d of await readdir(p.dir, { withFileTypes: true }).catch(() => [])) {
        if (!d.isDirectory()) continue;
        const nm = join(p.dir, d.name, "node", "node_modules");
        for (const pk of await readdir(nm, { withFileTypes: true }).catch(() => [])) {
            if (pk.isDirectory() && !pk.name.startsWith(".")) roots.push(join(nm, pk.name));
        }
    }
    const loaded: Array<{ package: string; examples: number }> = [];
    const skipped: string[] = [];
    const seen = new Set<string>();
    for (const root of roots) {
        let manifest: any;
        try { manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")); } catch { continue; }
        const name = String(manifest.name), version = String(manifest.version), key = `${name}@${version}`;
        if (seen.has(key) || (opts.packages && !opts.packages.includes(name))) continue;
        seen.add(key);
        const pkg: any[] = await ctx.fns.procs.db.select({ sql: "SELECT examples FROM fhir_studio.packages WHERE name = ? AND version = ?", params: [name, version] });
        if (!pkg.length) continue; // fhirStudio.load has not stored this package yet
        if (pkg[0].examples !== null && pkg[0].examples !== undefined && !opts.force) { skipped.push(key); continue; }
        await ctx.fns.procs.db.run({ sql: "DELETE FROM fhir_studio.examples WHERE pkg_name = ? AND pkg_version = ?", params: [name, version] });
        const dir = join(root, "example");
        const files = (await readdir(dir).catch(() => [] as string[])).filter(f => f.endsWith(".json") && !f.startsWith("."));
        let batch: any[] = [], bytes = 0, count = 0;
        const flush = async () => {
            if (!batch.length) return;
            await ctx.fns.procs.db.run({
                sql: `INSERT INTO fhir_studio.examples(pkg_name, pkg_version, file, path, resource_type, id, title, profiles, types, entries, resource)
                      SELECT ?, ?, x->>'file', x->>'path', x->'r'->>'resourceType', x->'r'->>'id', x->>'title',
                             ARRAY(SELECT jsonb_array_elements_text(x->'profiles')), ARRAY(SELECT jsonb_array_elements_text(x->'types')),
                             (x->>'entries')::int, x->'r'
                      FROM jsonb_array_elements(?::jsonb) x ON CONFLICT DO NOTHING`,
                params: [name, version, JSON.stringify(batch)],
            });
            count += batch.length; batch = []; bytes = 0;
        };
        for (const f of files) {
            const path = join(dir, f);
            const text = await readFile(path, "utf8");
            let r: any;
            try { r = JSON.parse(text.replace(/\u0000/g, "")); } catch { continue; }
            if (!r || typeof r !== "object" || typeof r.resourceType !== "string") continue;
            const inner: any[] = r.resourceType === "Bundle" ? (r.entry ?? []).map((e: any) => e?.resource).filter((x: any) => x && typeof x === "object") : [];
            const profiles = [...new Set([r, ...inner].flatMap((x: any) => (x.meta?.profile ?? []).map((u: string) => String(u).split("|")[0])))];
            const types = [...new Set(inner.map((x: any) => String(x.resourceType)))];
            const pat = inner.find((x: any) => x.resourceType === "Patient");
            const human = (n: any) => n ? [n.given?.join(" "), n.family].filter(Boolean).join(" ") || n.text : "";
            const title = r.title ?? r.name?.[0]?.text ?? (typeof r.name === "string" ? r.name : "") ?? "";
            batch.push({ file: f, path, r, profiles, types, entries: inner.length, title: String(title || (pat ? human(pat.name?.[0]) : "") || r.id || f) });
            bytes += text.length;
            if (bytes > 16_000_000 || batch.length >= 500) await flush();
        }
        await flush();
        await ctx.fns.procs.db.run({ sql: "UPDATE fhir_studio.packages SET examples = ? WHERE name = ? AND version = ?", params: [count, name, version] });
        loaded.push({ package: key, examples: count });
    }
    return { project: opts.project, loaded, skipped, ms: Date.now() - t0 };
}

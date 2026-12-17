import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Loads a project's installed FHIR packages into Postgres as jsonb
 *
 * Walks the package folders the canonical manager installed under the project dir (…/node/node_modules/<pkg>), stores
 * each package manifest in fhir_studio.packages and every top-level *.json resource in fhir_studio.resources (one row per
 * file: resource jsonb plus url, id, version, name, title, status, kind, type, base, derivation columns for indexes),
 * builds the package's "used by" index in fhir_studio.refs (fhirStudio.indexRefs), loads the example/ folder into
 * fhir_studio.examples (fhirStudio.loadExamples), and links the project to its packages in fhir_studio.project_packages. A package already loaded (same name@version) is
 * skipped unless force. Packages are shared between projects — rows are keyed by name@version, not by project.
 * @param opts.project Project name
 * @param opts.force Reload packages that are already in the database
 * @param opts.packages Only these package names (default: every installed package)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; force?: boolean; packages?: string[] }): Promise<{ project: string; loaded: Array<{ package: string; resources: number }>; skipped: string[]; ms: number }> {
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
    const loaded: Array<{ package: string; resources: number }> = [];
    const skipped: string[] = [];
    const links: Array<[string, string]> = [];
    for (const root of roots) {
        let manifest: any;
        try { manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")); } catch { continue; }
        const name = String(manifest.name), version = String(manifest.version);
        if (opts.packages && !opts.packages.includes(name)) continue;
        links.push([name, version]);
        const exists = await ctx.fns.procs.db.select({ sql: "SELECT 1 FROM fhir_studio.packages WHERE name = ? AND version = ?", params: [name, version] });
        if (exists.length && !opts.force) { skipped.push(`${name}@${version}`); continue; }
        await ctx.fns.procs.db.run({ sql: "DELETE FROM fhir_studio.packages WHERE name = ? AND version = ?", params: [name, version] });
        await ctx.fns.procs.db.run({
            sql: "INSERT INTO fhir_studio.packages(name, version, fhir_versions, canonical, title, description, manifest) VALUES (?, ?, ?::jsonb, ?, ?, ?, ?::jsonb)",
            params: [name, version, JSON.stringify(manifest.fhirVersions ?? manifest["fhir-version-list"] ?? []), manifest.canonical ?? null, manifest.title ?? null, manifest.description ?? null, JSON.stringify(manifest)],
        });
        const files = (await readdir(root)).filter(f => f.endsWith(".json") && f !== "package.json" && !f.startsWith("."));
        let batch: any[] = [], bytes = 0, count = 0;
        const flush = async () => {
            if (!batch.length) return;
            await ctx.fns.procs.db.run({
                sql: `INSERT INTO fhir_studio.resources(pkg_name, pkg_version, file, resource_type, id, url, version, name, title, status, kind, type, base, derivation, resource)
                      SELECT ?, ?, x->>'file', x->'r'->>'resourceType', x->'r'->>'id', x->'r'->>'url', x->'r'->>'version', x->'r'->>'name', x->'r'->>'title',
                             x->'r'->>'status', x->'r'->>'kind', x->'r'->>'type', x->'r'->>'baseDefinition', x->'r'->>'derivation', x->'r'
                      FROM jsonb_array_elements(?::jsonb) x
                      ON CONFLICT DO NOTHING`,
                params: [name, version, JSON.stringify(batch)],
            });
            count += batch.length; batch = []; bytes = 0;
        };
        for (const f of files) {
            const text = await readFile(join(root, f), "utf8");
            let r: any;
            try { r = JSON.parse(text.replace(/\u0000/g, "")); } catch { continue; }
            if (!r || typeof r !== "object" || typeof r.resourceType !== "string") continue;
            batch.push({ file: f, r }); bytes += text.length;
            if (bytes > 16_000_000 || batch.length >= 1000) await flush();
        }
        await flush();
        await ctx.fns.procs.db.run({ sql: "UPDATE fhir_studio.packages SET files = ? WHERE name = ? AND version = ?", params: [count, name, version] });
        await ctx.fns.fhirStudio.indexRefs({ name, version });
        loaded.push({ package: `${name}@${version}`, resources: count });
    }
    if (!opts.packages) await ctx.fns.procs.db.run({ sql: "DELETE FROM fhir_studio.project_packages WHERE project = ?", params: [opts.project] });
    if (links.length) {
        await ctx.fns.procs.db.run({
            sql: "INSERT INTO fhir_studio.project_packages(project, name, version) SELECT ?, x->>0, x->>1 FROM jsonb_array_elements(?::jsonb) x ON CONFLICT DO NOTHING",
            params: [opts.project, JSON.stringify(links)],
        });
    }
    // Example instances (each package's example/ folder) go to fhir_studio.examples; packages already done are skipped.
    await ctx.fns.fhirStudio.loadExamples({ project: opts.project, force: opts.force, packages: opts.packages });
    // Own examples (fhirStudio.exampleSave) sit in the pseudo-package <project>.examples@local — keep it linked.
    await ctx.fns.procs.db.run({
        sql: `INSERT INTO fhir_studio.project_packages(project, name, version) SELECT ?, name, version FROM fhir_studio.packages WHERE name = ? AND version = 'local' ON CONFLICT DO NOTHING`,
        params: [opts.project, `${opts.project}.examples`],
    });
    const st = (ctx.state as any).fhirStudio; if (st?.urls) delete st.urls[opts.project];
    return { project: opts.project, loaded, skipped, ms: Date.now() - t0 };
}

import { join } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";

/**
 * Builds the FHIRSchema validation registry of a project from its installed packages
 *
 * Every StructureDefinition of every package of the project's FHIR release (the release of its own packages, e.g. 4.0;
 * packages of other releases are listed in `skipped`) installed in the project (fhir_studio.resources, filled by
 * fhirStudio.load) is translated with @atomic-ehr/fhirschema (branch v2) once and cached on disk under
 * `<project dir>/.fhirschema/<name>#<version>.v<CONVERTER_VERSION>.json`; the next call reads the cache. Example
 * packages (`*.examples`) are skipped. The registry root is the project's own packages, so meta.profile and extension
 * urls in data resolve through their dependencies. The built registry is kept in ctx.state.fhirStudio.registries
 * and reused; `rebuild: true` drops it (the disk cache stays). The library is loaded from its TypeScript source,
 * because the v2 branch on GitHub ships without dist.
 * @param opts.project Project name
 * @param opts.rebuild Build the registry again instead of returning the kept one
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; rebuild?: boolean }): Promise<{ registry: any; lib: any; packages: number; schemas: number; failed: Array<{ package: string; url: string; error: string }>; missing: Array<{ package: string; dependency: string }>; root: string[]; release?: string; skipped: string[]; ms: number }> {
    const st = ((ctx.state as any).fhirStudio ??= {}) as { registries?: Record<string, any> };
    st.registries ??= {};
    if (!opts.rebuild && st.registries[opts.project]) return st.registries[opts.project];
    const t0 = Date.now();
    const lib: any = await import(new URL("../../node_modules/@atomic-ehr/fhirschema/src/index.ts", import.meta.url).href);
    const conv: any = await import(new URL("../../node_modules/@atomic-ehr/fhirschema/src/converter/index.ts", import.meta.url).href);
    const version = conv.CONVERTER_VERSION;
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const all = (await ctx.fns.fhirStudio.packages({ project: opts.project })).filter(x => !x.name.endsWith(".examples"));
    // One FHIR release per registry: the release of the project's own packages (e.g. 4.0). Packages of another release
    // (hl7.fhir.r5.core pulled in by tooling IGs) would otherwise answer bare type names like `Patient`.
    const mm = (v: string) => v.split(".").slice(0, 2).join(".");
    const own = all.filter(x => p.packages.includes(`${x.name}@${x.version}`)).flatMap(x => x.fhirVersions.map(mm));
    const release = own.sort((a, b) => own.filter(v => v === b).length - own.filter(v => v === a).length)[0];
    const pkgs = release ? all.filter(x => !x.fhirVersions.length || x.fhirVersions.some(v => mm(v) === release)) : all;
    const skipped = all.filter(x => !pkgs.includes(x)).map(x => `${x.name}#${x.version}`);
    const cacheDir = join(p.dir, ".fhirschema");
    await mkdir(cacheDir, { recursive: true });
    const failed: Array<{ package: string; url: string; error: string }> = [];
    const packages: any[] = [];
    let schemas = 0;
    for (const pkg of pkgs) {
        const file = join(cacheDir, `${pkg.name}#${pkg.version}.v${version}.json`);
        let list: any[] | null = await readFile(file, "utf8").then(JSON.parse).catch(() => null);
        if (!list) {
            const rows: any[] = await ctx.fns.procs.db.select({
                sql: `SELECT resource FROM fhir_studio.resources WHERE pkg_name = ? AND pkg_version = ? AND resource_type = 'StructureDefinition'`,
                params: [pkg.name, pkg.version],
            });
            list = [];
            for (const r of rows) {
                const sd = typeof r.resource === "string" ? JSON.parse(r.resource) : r.resource;
                try { list.push(lib.translate(sd)); }
                catch (e: any) { failed.push({ package: `${pkg.name}#${pkg.version}`, url: sd.url, error: String(e?.message ?? e).slice(0, 200) }); }
            }
            await writeFile(file, JSON.stringify(list));
        }
        schemas += list.length;
        packages.push({ name: pkg.name, version: pkg.version, dependencies: pkg.dependencies, schemas: list });
    }
    const root = p.packages.map((s: string) => s.replace(/@(?=[^@]+$)/, "#"));
    const registry = lib.createRegistry({ packages, root });
    const out = { registry, lib, packages: packages.length, schemas, failed, missing: registry.missing, root, release, skipped, ms: Date.now() - t0 };
    st.registries[opts.project] = out;
    return out;
}

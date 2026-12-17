import { join } from "node:path";
import { mkdir } from "node:fs/promises";

/**
 * Builds the FHIRSchema validation context of a project: definitions come from the project's packages in Postgres
 *
 * @atomic-ehr/fhirschema v2 (createContext): every definition is asked of a package manager and translated on demand.
 * The manager here reads fhir_studio.resources (filled by fhirStudio.load), limited to the packages of the project's FHIR
 * release (the release of its own packages, e.g. 4.0 — hl7.fhir.r5.core pulled in by tooling IGs would otherwise answer
 * bare type names like `Patient`); a question asked from inside a package is answered from that package first, then from
 * the rest of the project. A miss is an error with code NOT_FOUND, as fhirschema expects. Translations are kept in
 * memory and on disk under `<project dir>/.fhirschema/v<CONVERTER_VERSION>/` (namespace = the package set). The
 * terminology evaluator (setting fhirStudio.txServer, file cache `<project dir>/.fhirschema/tx`) is attached for
 * resolveDeferred. The context is kept in ctx.state.fhirStudio.contexts; `rebuild: true` drops it (the disk cache
 * stays). The library is the git submodule vendor/fhirschema (branch v2, loaded from its TypeScript source — v2 ships
 * without dist); update it with `git submodule update --remote vendor/fhirschema`.
 * @param opts.project Project name
 * @param opts.rebuild Build the context again instead of returning the kept one
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; rebuild?: boolean }): Promise<{ context: any; lib: any; packages: number; release?: string; skipped: string[]; converter: number; ms: number }> {
    const st = ((ctx.state as any).fhirStudio ??= {}) as { contexts?: Record<string, any> };
    st.contexts ??= {};
    if (!opts.rebuild && st.contexts[opts.project]) return st.contexts[opts.project];
    const t0 = Date.now();
    const lib: any = await import(new URL("../../vendor/fhirschema/src/index.ts", import.meta.url).href);
    const conv: any = await import(new URL("../../vendor/fhirschema/src/converter/index.ts", import.meta.url).href);
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const all = (await ctx.fns.fhirStudio.packages({ project: opts.project })).filter(x => !x.name.endsWith(".examples"));
    const mm = (v: string) => v.split(".").slice(0, 2).join(".");
    const own = all.filter(x => p.packages.includes(`${x.name}@${x.version}`)).flatMap(x => x.fhirVersions.map(mm));
    const release = own.sort((a, b) => own.filter(v => v === b).length - own.filter(v => v === a).length)[0];
    const pkgs = release ? all.filter(x => !x.fhirVersions.length || x.fhirVersions.some(v => mm(v) === release)) : all;
    const skipped = all.filter(x => !pkgs.includes(x)).map(x => `${x.name}#${x.version}`);
    const allowed = JSON.stringify(pkgs.map(x => [x.name, x.version]));
    const miss = (url: string) => Object.assign(new Error(`fhir-studio: ${url} not found in project ${opts.project}`), { code: "NOT_FOUND" });
    // One query for both calls: the newest version, the asking package first, packages of the release only.
    const find = async (url: string, o?: { version?: string; sourceContext?: { package?: { name: string; version: string } } }, withResource = false) => {
        const [u, v] = url.split("|");
        const version = o?.version ?? v;
        const from = o?.sourceContext?.package;
        const rows: any[] = await ctx.fns.procs.db.select({
            sql: `SELECT r.pkg_name, r.pkg_version${withResource ? ", r.resource" : ""} FROM fhir_studio.resources r
                  JOIN jsonb_array_elements(?::jsonb) a ON a->>0 = r.pkg_name AND a->>1 = r.pkg_version
                  WHERE r.url = ? AND (?::text IS NULL OR r.version = ?)
                  ORDER BY (r.pkg_name = ? AND r.pkg_version = ?) DESC, r.pkg_name, r.pkg_version DESC LIMIT 1`,
            params: [allowed, u, version ?? null, version ?? null, from?.name ?? "", from?.version ?? ""],
        });
        if (!rows.length) throw miss(url);
        return rows[0];
    };
    const fcm = {
        resolveEntry: async (url: string, o?: any) => { const r = await find(url, o); return { package: { name: r.pkg_name, version: r.pkg_version } }; },
        resolve: async (url: string, o?: any) => { const r = await find(url, o, true); return typeof r.resource === "string" ? JSON.parse(r.resource) : r.resource; },
    };
    const server = (await ctx.fns.settings.getString({ module: "fhirStudio", scopeType: "global", key: "txServer", fallback: "https://tx.health-samurai.io/fhir" }) || "https://tx.health-samurai.io/fhir").replace(/\/+$/, "");
    const dir = join(p.dir, ".fhirschema", `v${conv.CONVERTER_VERSION}`);
    await mkdir(dir, { recursive: true });
    const namespace = new Bun.CryptoHasher("sha256").update(allowed).digest("hex").slice(0, 16);
    const context = lib.createContext({
        fcm,
        cache: { dir, namespace },
        terminology: lib.createTerminology({ servers: [{ url: server }], cache: lib.fileTerminologyCache(join(p.dir, ".fhirschema", "tx")) }),
    });
    const out = { context, lib, packages: pkgs.length, release, skipped, converter: Number(conv.CONVERTER_VERSION), ms: Date.now() - t0 };
    st.contexts[opts.project] = out;
    return out;
}

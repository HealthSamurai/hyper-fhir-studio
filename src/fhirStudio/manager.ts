import { CanonicalManager } from "@atomic-ehr/fhir-canonical-manager";
import { relative, join } from "node:path";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

/**
 * Returns the initialized CanonicalManager of a project
 *
 * Instances are kept in ctx.state.fhirStudio.managers by project name and reused; the first call runs init(), which
 * installs missing packages and loads or builds the index under the project directory. workingDir is passed relative
 * to process.cwd(): fcm 0.0.29 joins cwd with it, so an absolute path would break. A project without packages has
 * no manager (fcm cannot init an empty set) — the call returns null. Before init it writes npm overrides into fcm's
 * workspace package.json (<dir>/<sha256 of the spec list>/node): hl7.fhir.r4.core is pinned to 4.0.1, because some IGs
 * (e.g. hl7.fhir.uv.subscriptions-backport.r4@1.1.0, pulled in by Da Vinci PAS) depend on 4.0.0, which no registry has.
 * @param opts.project Project name
 * @param opts.packages Package specs to initialize with instead of the stored ones (replaces the cached instance)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; packages?: string[] }): Promise<any> {
    const st = ((ctx.state as any).fhirStudio ??= {}) as { managers: Record<string, any>; pending: Record<string, Promise<any>> };
    st.managers ??= {}; st.pending ??= {};
    if (!opts.packages && st.managers[opts.project]) return st.managers[opts.project];
    if (!opts.packages && st.pending[opts.project]) return st.pending[opts.project];
    const run = (async () => {
        const p = await ctx.fns.fhirStudio.project({ project: opts.project });
        const specs = opts.packages ?? p.packages;
        if (!specs.length) return null;
        const key = createHash("sha256").update(JSON.stringify({ packageManager: "bun", packages: [...specs].sort() })).digest("hex");
        const nodeDir = join(p.dir, key, "node"), pj = join(nodeDir, "package.json");
        const cur = JSON.parse(await readFile(pj, "utf8").catch(() => '{"name":"fhir-canonical-manager-workspace","version":"1.0.0","private":true,"dependencies":{}}'));
        if (cur.overrides?.["hl7.fhir.r4.core"] !== "4.0.1") {
            cur.overrides = { ...(cur.overrides ?? {}), "hl7.fhir.r4.core": "4.0.1" };
            await mkdir(nodeDir, { recursive: true });
            await writeFile(pj, JSON.stringify(cur, null, 2));
        }
        const m = CanonicalManager({ packages: [...specs], workingDir: relative(process.cwd(), p.dir) || ".", packageManager: "bun" } as any);
        await m.init();
        st.managers[opts.project] = m;
        return m;
    })().finally(() => { if (st.pending[opts.project] === run) delete st.pending[opts.project]; });
    st.pending[opts.project] = run;
    return run;
}

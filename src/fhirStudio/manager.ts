import { CanonicalManager } from "@atomic-ehr/fhir-canonical-manager";
import { relative } from "node:path";

/**
 * Returns the initialized CanonicalManager of a project
 *
 * Instances are kept in ctx.state.fhirStudio.managers by project name and reused; the first call runs init(), which
 * installs missing packages and loads or builds the index under the project directory. workingDir is passed relative
 * to process.cwd(): fcm 0.0.29 joins cwd with it, so an absolute path would break. A project without packages has
 * no manager (fcm cannot init an empty set) — the call returns null.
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
        const m = CanonicalManager({ packages: [...specs], workingDir: relative(process.cwd(), p.dir) || "." });
        await m.init();
        st.managers[opts.project] = m;
        return m;
    })().finally(() => { if (st.pending[opts.project] === run) delete st.pending[opts.project]; });
    st.pending[opts.project] = run;
    return run;
}

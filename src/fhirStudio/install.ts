/**
 * Starts installing one FHIR package into a project in the background
 *
 * Records a job in ctx.state.fhirStudio.jobs (key "<project>/<name>": spec, status installing | done | failed, error,
 * start and end time), queues fhirStudio.addPackages behind any install already running for the project, and refreshes
 * the live topic "fhirStudio" when the job starts and when it ends, so open Installed / registry views redraw
 * themselves. Returns at once with the job; a second call for a package already installing returns that job.
 * @param opts.project Project name
 * @param opts.package Package spec "name@version"
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package: string }): Promise<{ key: string; project: string; name: string; spec: string; status: string; error: string; startedAt: number; endedAt: number }> {
    const m = /^([A-Za-z0-9._-]+)@([A-Za-z0-9._+-]+)$/.exec(opts.package.trim());
    if (!m) throw new Error("fhir-studio: package must look like name@version");
    await ctx.fns.fhirStudio.project({ project: opts.project });
    const st = ((ctx.state as any).fhirStudio ??= {}) as any;
    st.managers ??= {}; st.pending ??= {};
    const jobs = (st.jobs ??= {}) as Record<string, any>;
    const chains = (st.installChain ??= {}) as Record<string, Promise<unknown>>;
    const key = `${opts.project}/${m[1]}`;
    if (jobs[key]?.status === "installing") return jobs[key];
    const job = { key, project: opts.project, name: m[1]!, spec: `${m[1]}@${m[2]}`, status: "installing", error: "", startedAt: Date.now(), endedAt: 0 };
    jobs[key] = job;
    const topic = "fhirStudio";
    const run = async () => {
        try { await ctx.fns.fhirStudio.addPackages({ project: opts.project, packages: [job.spec] }); job.status = "done"; }
        catch (e: any) {
            job.status = "failed"; job.error = String(e?.message ?? e).slice(0, 500);
            // A failed spec must not stay in the project list, or every later init retries it.
            try {
                const p = await ctx.fns.fhirStudio.project({ project: opts.project });
                await ctx.fns.procs.db.run({ sql: "UPDATE fhir_studio.projects SET packages = ?::jsonb WHERE name = ?", params: [JSON.stringify(p.packages.filter(s => s !== job.spec)), opts.project] });
            } catch {}
        }
        job.endedAt = Date.now();
        ctx.fns.procs.log.info({ event: "fhirStudio.install", project: opts.project, spec: job.spec, status: job.status, ms: job.endedAt - job.startedAt });
        ctx.fns.procs.events.refresh({ topic, reason: `install ${job.status}` });
    };
    chains[opts.project] = (chains[opts.project] ?? Promise.resolve()).then(run, run);
    ctx.fns.procs.events.refresh({ topic, reason: "install started" });
    return job;
}

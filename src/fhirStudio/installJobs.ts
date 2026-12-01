/**
 * Lists the package install jobs of a project, newest first
 *
 * Jobs started by fhirStudio.install since the server started (kept in ctx.state.fhirStudio.jobs): name, spec, status
 * installing | done | failed, error text and timestamps (ms).
 * @param opts.project Project name
 */
export default function (ctx: Context, _session: Session | null, opts: { project: string }): Array<{ key: string; project: string; name: string; spec: string; status: string; error: string; startedAt: number; endedAt: number }> {
    const jobs = (((ctx.state as any).fhirStudio ?? {}).jobs ?? {}) as Record<string, any>;
    return Object.values(jobs).filter(j => j.project === opts.project).sort((a, b) => b.startedAt - a.startedAt);
}

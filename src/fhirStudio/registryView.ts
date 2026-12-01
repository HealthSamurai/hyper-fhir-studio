/**
 * Searches the FHIR package registry and installs packages into a project, Aidbox "Import package" style
 *
 * Breadcrumb bar with section links, a segmented registry switch (packages2.fhir.org / get-ig.org, kept in the
 * address), a search box that filters as you type (name and description words) with a FHIR
 * release filter, and a result table: package and description, latest version, FHIR release, date, and an action —
 * "Installed v…" for packages the project already has, "Installing…" / "Failed" for running and failed jobs, else a
 * version picker (latest preloaded, the rest fetched when it is opened) with an Install button that POSTs to
 * /fhirStudio/install. Installs run in the background; the page follows the `fhirStudio` live topic and redraws itself.
 * @view
 * @live fhirStudio
 * @param opts.project Project name
 * @param opts.registry packages2 or get-ig @default "packages2"
 * @param opts.q Search words
 * @param opts.fhirVersion FHIR release filter: R4, R4B, R5, STU3
 * @param opts.limit Maximum rows @default 50
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; registry?: string; q?: string; fhirVersion?: string; limit?: number; onlyModel?: boolean }): Promise<any> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const installed = new Map((await ctx.fns.fhirStudio.packages({ project: opts.project })).map(x => [x.name, x.version] as const));
    const jobs = new Map(ctx.fns.fhirStudio.installJobs({ project: opts.project }).map(j => [j.name, j] as const));
    const registry: "packages2" | "get-ig" = opts.registry === "get-ig" ? "get-ig" : "packages2";
    const host = registry === "get-ig" ? "get-ig.org" : "packages2.fhir.org";
    let res: { total: number; rows: any[] } = { total: 0, rows: [] }, error = "";
    try { res = await ctx.fns.fhirStudio.registrySearch({ registry, q: opts.q, fhirVersion: opts.fhirVersion || undefined, limit: Number(opts.limit) || 50 }); }
    catch (e: any) { error = String(e?.message ?? e); }
    const url = (fn: string, params: Record<string, unknown>) => ctx.fns.rpc.url({ fn, params });
    const running = [...jobs.values()].filter(j => j.status === "installing");
    const model = {
        nav: {
            title: `Install package · ${p.name}`,
            meta: "",
            tabs: [
                { id: "installed", label: "Installed", href: url("fhirStudio.installedView", { project: p.name }), active: false },
                { id: "registry", label: "Install package", href: url("fhirStudio.registryView", { project: p.name }), active: true },
                { id: "search", label: "Search canonicals", href: url("fhirStudio.searchView", { project: p.name }), active: false },
            ],
        },
        crumbs: [{ label: "FHIR Studio" }, { label: p.name, href: url("fhirStudio.installedView", { project: p.name }) }, { label: "Install package" }],
        filter: {
            action: "/rpc/fhirStudio.registryView", project: p.name, registry, q: opts.q ?? "", fhirVersion: opts.fhirVersion ?? "",
            registries: (["packages2", "get-ig"] as const).map(id => ({ id, label: id === "get-ig" ? "get-ig.org" : "packages2.fhir.org", active: id === registry,
                href: url("fhirStudio.registryView", { project: p.name, registry: id, ...(opts.q ? { q: opts.q } : {}), ...(opts.fhirVersion ? { fhirVersion: opts.fhirVersion } : {}) }) })),
            releases: [{ value: "", label: "All FHIR versions" }, ...["R4", "R4B", "R5", "STU3"].map(v => ({ value: v, label: v }))],
            shown: error ? "" : `${res.total > res.rows.length ? `${res.rows.length} of ${res.total}` : res.total} packages in ${host}`,
        },
        progress: running.length ? `Installing ${running.map(j => j.spec).join(", ")} — downloads the package and its dependencies, then re-indexes the project. This page updates by itself.` : "",
        rows: res.rows.map(r => {
            const job = jobs.get(r.name);
            const have = installed.get(r.name);
            const state = job?.status === "installing" ? "installing" : have ? "installed" : job?.status === "failed" ? "failed" : "available";
            return {
                name: r.name, description: r.description || r.author, latest: r.version, fhir: r.release || "—",
                date: registry === "get-ig" ? (r.versionCount ? `${r.versionCount} version${r.versionCount === 1 ? "" : "s"}` : "") : r.date,
                state,
                label: state === "installing" ? `Installing ${job!.spec.split("@")[1]}…` : state === "installed" ? `Installed v${have}` : state === "failed" ? "Install failed" : "",
                error: state === "failed" ? job!.error : "",
                installedHref: have ? url("fhirStudio.packageView", { project: p.name, package: `${r.name}@${have}` }) : "",
                versionsUrl: `/fhirStudio/versions?name=${encodeURIComponent(r.name)}&current=${encodeURIComponent(r.version)}`,
            };
        }),
        dateLabel: registry === "get-ig" ? "Versions" : "Date",
        install: { action: "/fhirStudio/install", project: p.name },
        empty: error ? `Registry unavailable: ${error}` : opts.q ? `No package in ${host} matches “${opts.q}”.` : "The registry is empty.",
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.registryDraw(model);
}

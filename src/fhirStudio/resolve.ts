/**
 * Resolves a canonical url to its resource
 *
 * Reads the project's resources in Postgres (fhirStudio.store) with optional version and package constraints and returns
 * the full FHIR resource.
 * @param opts.project Project name
 * @param opts.url Canonical url
 * @param opts.version Canonical version constraint
 * @param opts.package Package name constraint
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; version?: string; package?: string }): Promise<Record<string, any>> {
    const s = await ctx.fns.fhirStudio.store({ project: opts.project });
    return await s.resolve(opts.url, { version: opts.version, package: opts.package });
}

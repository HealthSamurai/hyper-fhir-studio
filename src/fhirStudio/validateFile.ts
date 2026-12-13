import { readFile } from "node:fs/promises";

/**
 * Validates a FHIR JSON file (a resource or a Bundle) against the project's packages with FHIRSchema
 *
 * Reads the file, then calls fhirStudio.validate with the same options. Useful for drafts, examples and bundles on disk.
 * @param opts.project Project name
 * @param opts.path Absolute path of a .json file with one FHIR resource
 * @param opts.profile Extra profile canonical to validate against
 * @param opts.terminology Check bindings on the terminology server @default true
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; path: string; profile?: string; terminology?: boolean }): Promise<{ path: string; resourceType: string; valid: boolean; errors: number; warnings: number; issues: Array<{ severity: string; code: string; path: string; message: string }>; unchecked: number; ms: number }> {
    const resource = JSON.parse(await readFile(opts.path, "utf8"));
    const r = await ctx.fns.fhirStudio.validate({ project: opts.project, resource, profile: opts.profile, terminology: opts.terminology });
    return { path: opts.path, resourceType: resource.resourceType, ...r };
}

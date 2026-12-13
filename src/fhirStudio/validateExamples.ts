/**
 * Validates the example instances shipped in an installed package and sums up the issues
 *
 * Takes the resources of the package that are not canonical (no url, or not a conformance resource type) from
 * fhir_studio.resources and validates each with fhirStudio.validate. A published IG's examples are expected to be
 * valid, so this is a quick check of the validator and of the project's package set: the summary counts issues by
 * severity and code with one sample each, and lists the examples with errors.
 * @param opts.project Project name
 * @param opts.package Package spec `name@version` installed in the project
 * @param opts.limit Maximum examples to validate @default 50
 * @param opts.terminology Check bindings on the terminology server @default false
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; package: string; limit?: number; terminology?: boolean }): Promise<{ package: string; checked: number; valid: number; withErrors: Array<{ file: string; resourceType: string; errors: number; first: string }>; byCode: Array<{ severity: string; code: string; count: number; sample: string }>; ms: number }> {
    const t0 = Date.now();
    const at = opts.package.lastIndexOf("@");
    const [name, version] = [opts.package.slice(0, at), opts.package.slice(at + 1)];
    const conformance = ["StructureDefinition", "ValueSet", "CodeSystem", "SearchParameter", "CapabilityStatement", "OperationDefinition", "ImplementationGuide", "ConceptMap", "NamingSystem", "StructureMap", "CompartmentDefinition", "TerminologyCapabilities", "GraphDefinition", "MessageDefinition"];
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT file, resource_type, resource FROM fhir_studio.resources WHERE pkg_name = ? AND pkg_version = ? AND NOT (resource_type = ANY(?)) ORDER BY file LIMIT ?`,
        params: [name, version, conformance, opts.limit ?? 50],
    });
    const withErrors: Array<{ file: string; resourceType: string; errors: number; first: string }> = [];
    const codes = new Map<string, { severity: string; code: string; count: number; sample: string }>();
    let valid = 0;
    for (const r of rows) {
        const resource = typeof r.resource === "string" ? JSON.parse(r.resource) : r.resource;
        const v = await ctx.fns.fhirStudio.validate({ project: opts.project, resource, terminology: opts.terminology ?? false });
        if (v.valid) valid++;
        else {
            const e = v.issues.find(i => i.severity === "error")!;
            withErrors.push({ file: r.file, resourceType: r.resource_type, errors: v.errors, first: `${e.path}: ${e.message}` });
        }
        for (const i of v.issues) {
            const k = `${i.severity} ${i.code}`;
            const c = codes.get(k) ?? { severity: i.severity, code: i.code, count: 0, sample: `${r.file} ${i.path}: ${i.message}`.slice(0, 200) };
            c.count++;
            codes.set(k, c);
        }
    }
    return { package: opts.package, checked: rows.length, valid, withErrors, byCode: [...codes.values()].sort((a, b) => b.count - a.count), ms: Date.now() - t0 };
}

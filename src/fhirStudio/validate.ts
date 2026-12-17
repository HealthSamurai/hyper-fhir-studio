/**
 * Validates a FHIR resource against the project's packages with FHIRSchema, optionally against one more profile
 *
 * Uses the context of fhirStudio.schemas (@atomic-ehr/fhirschema v2: definitions asked of the project's packages and
 * translated on demand). resourceType and meta.profile are applied by the validator itself; `profile` adds one more
 * canonical (url or url|version). Checks structure, cardinality, types, slices, FHIRPath invariants (dom-6 and other
 * best-practice ones come as warnings) and extensions; a Bundle is validated whole, each entry against its own
 * meta.profile. With `terminology` (default true) bindings are answered by the terminology server of the
 * fhirStudio.txServer setting (resolveDeferred), cached on disk under `<project dir>/.fhirschema/tx`; checks left open
 * are counted in `unchecked`; rules the validator could not evaluate are listed in `notChecked` with the reason (shown to
 * the person, not dropped). Issue paths are dotted
 * (`entry.0.resource.name.0.family`).
 * @param opts.project Project name
 * @param opts.resource The FHIR resource (JSON object)
 * @param opts.profile Extra profile canonical to validate against
 * @param opts.terminology Check bindings on the terminology server @default true
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; resource: any; profile?: string; terminology?: boolean }): Promise<{ valid: boolean; errors: number; warnings: number; issues: Array<{ severity: string; code: string; path: string; message: string }>; unchecked: number; notChecked: Array<{ rule: string; key: string; schema: string; path: string; reason: string; count: number }>; profile?: string; ms: number }> {
    const t0 = Date.now();
    if (!opts.resource || typeof opts.resource !== "object" || !opts.resource.resourceType) throw new Error("fhirStudio.validate: resource must be a FHIR resource object with resourceType");
    const { context, lib } = await ctx.fns.fhirStudio.schemas({ project: opts.project });
    let result = await lib.validate(context, opts.resource, opts.profile ? { profiles: [opts.profile] } : undefined);
    if (opts.terminology !== false && result.deferred?.length) result = await lib.resolveDeferred(context, result);
    const fs = await import(new URL("../../vendor/fhirschema/src/validator/errors.ts", import.meta.url).href);
    const names: Record<string, string> = Object.fromEntries(Object.entries(fs.FS as Record<string, string>).map(([k, v]) => [v, k.toLowerCase().replace(/_/g, " ")]));
    const str = (v: any) => (typeof v === "string" ? v : JSON.stringify(v));
    const text = (i: any) => {
        if (i.message) return String(i.message);
        const what = names[i.code] ?? String(i.code);
        const exp = i.expected !== undefined ? `expected ${str(i.expected)}` : "";
        const got = i.got !== undefined ? `got ${str(i.got)}` : "";
        return [what, [exp, got].filter(Boolean).join(", ")].filter(Boolean).join(": ");
    };
    const issues = (result.issues ?? []).map((i: any) => ({ severity: i.severity ?? "error", code: String(i.code), path: (i.path ?? []).join("."), message: text(i) }));
    return {
        valid: !issues.some((i: any) => i.severity === "error" || i.severity === "fatal"),
        errors: issues.filter((i: any) => i.severity === "error" || i.severity === "fatal").length,
        warnings: issues.filter((i: any) => i.severity === "warning").length,
        issues,
        unchecked: result.deferred?.length ?? 0,
        // Rules the validator could not evaluate (FHIRPath it cannot run, terminology the server did not answer), with why.
        notChecked: (result.notChecked ?? []).map((x: any) => ({ rule: String(x.rule ?? ""), key: String(x.key ?? ""), schema: String(x.schema ?? ""), path: Array.isArray(x.path) ? x.path.join(".") : String(x.path ?? ""), reason: String(x.reason ?? x.message ?? ""), count: Number(x.count ?? 1) })),
        profile: opts.profile,
        ms: Date.now() - t0,
    };
}

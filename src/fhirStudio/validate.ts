/**
 * Validates a FHIR resource against the project's packages with FHIRSchema, optionally against one profile
 *
 * Uses the registry of fhirStudio.schemas (translated StructureDefinitions of the project packages). meta.profile of the
 * resource is applied by the validator itself; `profile` adds one more canonical (url or url|version). Checks structure,
 * cardinality, types, slices, FHIRPath invariants and extensions; a Bundle is validated whole, each entry against its
 * own meta.profile. With `terminology` (default true) bindings are answered by the terminology server of the
 * fhirStudio.txServer setting, cached on disk under `<project dir>/.fhirschema/tx`; checks the server did not answer
 * are returned as `unchecked`. Not checked: Questionnaire ↔ QuestionnaireResponse rules, vital-signs profiles by LOINC
 * code (only when listed in meta.profile). Issue paths are dotted (`entry.0.resource.name.0.family`).
 * @param opts.project Project name
 * @param opts.resource The FHIR resource (JSON object)
 * @param opts.profile Extra profile canonical to validate against
 * @param opts.terminology Check bindings on the terminology server @default true
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; resource: any; profile?: string; terminology?: boolean }): Promise<{ valid: boolean; errors: number; warnings: number; issues: Array<{ severity: string; code: string; path: string; message: string }>; unchecked: number; profile?: string; ms: number }> {
    const t0 = Date.now();
    if (!opts.resource || typeof opts.resource !== "object" || !opts.resource.resourceType) throw new Error("fhirStudio.validate: resource must be a FHIR resource object with resourceType");
    const { registry, lib } = await ctx.fns.fhirStudio.schemas({ project: opts.project });
    const schemas: any[] = [];
    if (opts.profile) {
        const s = registry.resolve(opts.profile);
        if (!s) throw new Error(`fhirStudio.validate: profile ${opts.profile} is not in the packages of project ${opts.project}`);
        schemas.push(s);
    }
    let result = await lib.validate({ resolve: registry.resolve }, schemas, opts.resource);
    if (opts.terminology !== false && result.deferred?.length) {
        const st = ((ctx.state as any).fhirStudio ??= {}) as { tx?: Record<string, any> };
        st.tx ??= {};
        const server = (await ctx.fns.settings.getString({ module: "fhirStudio", scopeType: "global", key: "txServer", fallback: "https://tx.health-samurai.io/fhir" }) || "https://tx.health-samurai.io/fhir").replace(/\/+$/, "");
        if (!st.tx[server]) {
            const p = await ctx.fns.fhirStudio.project({ project: opts.project });
            st.tx[server] = lib.createTerminology({ servers: [{ url: server }], cache: lib.fileTerminologyCache(`${p.dir}/.fhirschema/tx`) });
        }
        result = await lib.resolveDeferred(result, { terminology: st.tx[server], resolve: registry.resolve });
    }
    const fs = await import(new URL("../../node_modules/@atomic-ehr/fhirschema/src/validator/errors.ts", import.meta.url).href);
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
        profile: opts.profile,
        ms: Date.now() - t0,
    };
}

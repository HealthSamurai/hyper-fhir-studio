/**
 * Runs a read-only SQL selection over loaded FHIR packages
 *
 * For ad-hoc analytics on fhir_studio.resources (columns pkg_name, pkg_version, file, resource_type, id, url, version, name,
 * title, status, kind, type, base, derivation, resource jsonb), fhir_studio.packages and fhir_studio.project_packages. Only a
 * single SELECT/WITH statement; it is wrapped as a subquery with a row limit, so it cannot write. Use ? placeholders.
 * Example: SELECT e->>'id' id, e->'binding'->>'valueSet' vs FROM fhir_studio.resources r,
 * jsonb_array_elements(r.resource->'snapshot'->'element') e WHERE r.url = ? AND e->'binding' IS NOT NULL
 * (the jsonb ? operator clashes with ? placeholders — use jsonb_exists(e, 'key') or -> IS NOT NULL)
 * @param opts.sql One SELECT or WITH statement
 * @param opts.params Values for ? placeholders
 * @param opts.limit Max rows (default 200, max 5000)
 */
export default async function (ctx: Context, _session: Session | null, opts: { sql: string; params?: any[]; limit?: number }): Promise<{ count: number; rows: any[] }> {
    const s = opts.sql.trim().replace(/;\s*$/, "");
    if (!/^(select|with)\b/i.test(s) || s.includes(";")) throw new Error("fhirStudio.query: one SELECT/WITH statement only");
    if (/\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|copy|call|do)\b\s/i.test(s.replace(/'[^']*'/g, "''"))) throw new Error("fhirStudio.query: read-only — no data-changing keywords");
    const limit = Math.max(1, Math.min(opts.limit ?? 200, 5000));
    const rows = await ctx.fns.procs.db.select({ sql: `SELECT * FROM (${s}) q LIMIT ${limit}`, params: opts.params ?? [] });
    return { count: rows.length, rows };
}

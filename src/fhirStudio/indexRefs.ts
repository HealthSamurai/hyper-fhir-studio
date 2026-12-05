/**
 * Builds the "used by" reference index of one loaded package inside Postgres
 *
 * Replaces the package's rows in fhir_studio.refs with one INSERT … SELECT over its fhir_studio.resources: for each
 * StructureDefinition the baseDefinition, element bindings, type profiles, reference targets and code systems in
 * fixed/pattern values; for each ValueSet the compose include/exclude systems and value sets; for each CodeSystem its
 * valueSet and supplements. Elements come from the differential, or the snapshot when there is no differential.
 * Targets are stored without |version. Marks the package with refs_indexed_at. fhirStudio.load calls it after loading.
 * @param opts.name Package name
 * @param opts.version Package version
 */
export default async function (ctx: Context, _session: Session | null, opts: { name: string; version: string }): Promise<{ package: string; refs: number; ms: number }> {
    const t0 = Date.now();
    const els = `jsonb_array_elements(coalesce(nullif(r.resource->'differential'->'element', '[]'::jsonb), r.resource->'snapshot'->'element', '[]'::jsonb)) e`;
    const p = `coalesce(e->>'id', e->>'path', '')`;
    const conn: any = await ctx.fns.procs.db.conn({});
    const rows: any[] = await conn.begin(async (tx: any) => {
        await tx.unsafe(`DELETE FROM fhir_studio.refs WHERE pkg_name = $1 AND pkg_version = $2`, [opts.name, opts.version]);
        const out = await tx.unsafe(`
            WITH src AS (
              SELECT r.*, CASE WHEN r.resource_type <> 'StructureDefinition' THEN r.resource_type
                               WHEN r.type = 'Extension' THEN 'Extension'
                               WHEN r.derivation = 'specialization' OR r.kind IN ('primitive-type','complex-type') AND r.derivation IS NULL THEN 'Resource'
                               ELSE 'Profile' END AS src_kind
              FROM fhir_studio.resources r
              WHERE r.pkg_name = $1 AND r.pkg_version = $2 AND r.resource_type IN ('StructureDefinition','ValueSet','CodeSystem')
            ), x(src, target, how, path) AS (
              SELECT r, r.base, 'derives from it', '' FROM src r WHERE r.resource_type = 'StructureDefinition' AND r.base IS NOT NULL
              UNION ALL
              SELECT r, e->'binding'->>'valueSet', 'binding · ' || coalesce(e->'binding'->>'strength', ''), ${p}
                FROM src r, ${els} WHERE r.resource_type = 'StructureDefinition' AND e->'binding'->>'valueSet' IS NOT NULL
              UNION ALL
              SELECT r, pr, CASE WHEN k = 'profile' THEN 'type profile' ELSE 'reference target' END, ${p}
                FROM src r, ${els}, jsonb_array_elements(coalesce(e->'type', '[]'::jsonb)) t, unnest(array['profile','targetProfile']) k,
                     jsonb_array_elements_text(CASE WHEN jsonb_typeof(t->k) = 'array' THEN t->k ELSE '[]'::jsonb END) pr
                WHERE r.resource_type = 'StructureDefinition'
              UNION ALL
              SELECT r, s #>> '{}', 'fixed/pattern system', ${p}
                FROM src r, ${els}, jsonb_each(e) f, jsonb_path_query(f.value, 'strict $.**.system') s
                WHERE r.resource_type = 'StructureDefinition' AND f.key ~ '^(fixed|pattern)' AND jsonb_typeof(s) = 'string'
              UNION ALL
              SELECT r, inc->>'system', k || ' system' || CASE WHEN inc->'concept' IS NOT NULL THEN ' · ' || jsonb_array_length(inc->'concept') || ' codes' WHEN inc->'filter' IS NOT NULL THEN ' · filter' ELSE ' · all codes' END, ''
                FROM src r, unnest(array['include','exclude']) k, jsonb_array_elements(coalesce(r.resource->'compose'->k, '[]'::jsonb)) inc
                WHERE r.resource_type = 'ValueSet' AND inc->>'system' IS NOT NULL
              UNION ALL
              SELECT r, v, k || ' valueSet', ''
                FROM src r, unnest(array['include','exclude']) k, jsonb_array_elements(coalesce(r.resource->'compose'->k, '[]'::jsonb)) inc,
                     jsonb_array_elements_text(CASE WHEN jsonb_typeof(inc->'valueSet') = 'array' THEN inc->'valueSet' ELSE '[]'::jsonb END) v
                WHERE r.resource_type = 'ValueSet'
              UNION ALL
              SELECT r, r.resource->>'valueSet', 'valueSet (all codes)', '' FROM src r WHERE r.resource_type = 'CodeSystem' AND r.resource->>'valueSet' IS NOT NULL
              UNION ALL
              SELECT r, r.resource->>'supplements', 'supplements', '' FROM src r WHERE r.resource_type = 'CodeSystem' AND r.resource->>'supplements' IS NOT NULL
            ), ins AS (
              INSERT INTO fhir_studio.refs(pkg_name, pkg_version, src_type, src_kind, src_url, src_name, src_title, target, how, path)
              SELECT DISTINCT $1, $2, (src).resource_type, (src).src_kind, (src).url, (src).name, (src).title, split_part(target, '|', 1), how, path
              FROM x WHERE target IS NOT NULL AND target <> '' AND split_part(target, '|', 1) IS DISTINCT FROM (src).url
              RETURNING 1
            )
            SELECT count(*)::int AS n FROM ins`, [opts.name, opts.version]);
        await tx.unsafe(`UPDATE fhir_studio.packages SET refs_indexed_at = now() WHERE name = $1 AND version = $2`, [opts.name, opts.version]);
        return out;
    });
    return { package: `${opts.name}@${opts.version}`, refs: Number(rows[0]?.n ?? 0), ms: Date.now() - t0 };
}

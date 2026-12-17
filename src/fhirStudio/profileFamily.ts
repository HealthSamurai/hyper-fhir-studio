/**
 * A profile's family: its base chain up to the core type, and the profiles derived from it with what each one changes
 *
 * Reads the project's resources in Postgres (fhirStudio.store / fhir_studio.resources). Up: follows baseDefinition.
 * Down: StructureDefinitions of the project whose baseDefinition (version stripped) is this url, recursively
 * (depth ≤ 3). For each derived profile: differential size, must-support count in the snapshot, and the changes of its
 * differential — cardinality (min..max), removed (max 0), new must-support, fixed/pattern values, new slices.
 * @param opts.project Project name
 * @param opts.url Profile canonical url
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string }): Promise<{
    url: string; title: string; chain: { url: string; title: string; package: string }[];
    children: { depth: number; url: string; title: string; package: string; description: string; diff: number; mustSupport: number;
        changes: { id: string; kind: "card" | "removed" | "mustSupport" | "fixed" | "slice"; text: string }[] }[];
}> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const strip = (u: string) => String(u ?? "").split("|")[0]!;
    const sd: any = await m.resolve(strip(opts.url));
    if (!sd) throw new Error(`profile ${opts.url} is not in project ${opts.project}`);
    const pk = async (u: string) => { try { const e = await m.resolveEntry(u); return e?.package ? `${e.package.name}@${e.package.version}` : ""; } catch { return ""; } };
    const chain: { url: string; title: string; package: string }[] = [];
    for (let cur = sd, i = 0; cur?.baseDefinition && i < 10; i++) {
        cur = await m.resolve(strip(cur.baseDefinition)).catch(() => null);
        if (!cur) break;
        chain.push({ url: cur.url, title: cur.title ?? cur.name ?? "", package: await pk(strip(cur.url)) });
    }
    const kids = async (url: string) => await ctx.fns.procs.db.select({
        sql: `SELECT DISTINCT ON (r.url) r.url, r.pkg_name || '@' || r.pkg_version pkg, r.resource FROM fhir_studio.resources r
              JOIN fhir_studio.project_packages pp ON pp.name = r.pkg_name AND pp.version = r.pkg_version
              WHERE pp.project = ? AND r.resource_type = 'StructureDefinition' AND split_part(r.resource->>'baseDefinition', '|', 1) = ?
              ORDER BY r.url, r.pkg_version DESC`,
        params: [opts.project, url],
    }) as any[];
    const fx = (e: any) => { const k = Object.keys(e).find(k => /^(fixed|pattern)[A-Z]/.test(k)); if (!k) return ""; const v = e[k];
        return typeof v !== "object" ? String(v) : v.coding ? v.coding.map((c: any) => c.code).join(",") : v.code ?? JSON.stringify(v).slice(0, 60); };
    const children: any[] = [];
    const walk = async (url: string, depth: number) => {
        if (depth > 3) return;
        for (const k of await kids(url)) {
            const r = k.resource, diff: any[] = r.differential?.element ?? [];
            const changes: any[] = [];
            for (const e of diff) {
                const id = String(e.id ?? e.path);
                if (e.sliceName && !String(id).split(".").pop()!.includes("[x]")) changes.push({ id, kind: "slice", text: `slice :${e.sliceName}${e.min !== undefined || e.max !== undefined ? ` ${e.min ?? ""}..${e.max ?? ""}` : ""}` });
                else if (e.max === "0") changes.push({ id, kind: "removed", text: "0..0" });
                else if (e.min !== undefined || e.max !== undefined) changes.push({ id, kind: "card", text: `${e.min ?? ""}..${e.max ?? ""}` });
                if (e.mustSupport) changes.push({ id, kind: "mustSupport", text: "S" });
                const f = fx(e); if (f) changes.push({ id, kind: "fixed", text: `= ${f}` });
            }
            children.push({ depth, url: k.url, title: r.title ?? r.name ?? "", package: k.pkg, description: String(r.description ?? "").slice(0, 300),
                diff: diff.length, mustSupport: (r.snapshot?.element ?? []).filter((e: any) => e.mustSupport).length, changes });
            await walk(k.url, depth + 1);
        }
    };
    await walk(strip(sd.url), 1);
    return { url: sd.url, title: sd.title ?? sd.name ?? "", chain, children };
}

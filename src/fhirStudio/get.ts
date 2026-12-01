/**
 * Reads one FHIR resource from Postgres, or a part of it, as JSON or YAML
 *
 * Picks the resource by ref ("<pkg>@<ver>/<file>" from fhirStudio.find), by canonical url (optionally |version), or by
 * resourceType + id; with several matches the project's packages win, then the first by package name. path selects a
 * part: dot segments, [n] for an index, [key=value] to pick array items by a field — e.g.
 * "snapshot.element[id=Patient.identifier].binding", "compose.include[0].concept", "differential.element[*].path"
 * ([*] maps over an array). omit drops noisy keys anywhere (default text and mapping only when the whole resource is read).
 * Long output is cut at maxChars with a note.
 * @param opts.project Project name (prefer its packages)
 * @param opts.ref Row ref "<pkg>@<ver>/<file>"
 * @param opts.url Canonical url, optionally "url|version"
 * @param opts.resourceType Resource type, with id
 * @param opts.id Resource id, with resourceType
 * @param opts.package Package name or name@version constraint
 * @param opts.path Part to return, e.g. "snapshot.element[id=Patient.name]"
 * @param opts.format "yaml" (default) or "json"
 * @param opts.omit Keys to drop anywhere in the output, e.g. ["text", "mapping"]
 * @param opts.maxChars Output cap (default 20000)
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; ref?: string; url?: string; resourceType?: string; id?: string; package?: string; path?: string; format?: "json" | "yaml"; omit?: string[]; maxChars?: number }): Promise<{ ref: string; resourceType: string; url?: string; path?: string; text: string; truncated: boolean; matches: number }> {
    const w: string[] = [], p: any[] = [];
    if (opts.ref) {
        const m = opts.ref.match(/^([^@]+)@([^/]+)\/(.+)$/);
        if (!m) throw new Error(`fhirStudio.get: bad ref ${opts.ref}`);
        w.push("r.pkg_name = ? AND r.pkg_version = ? AND r.file = ?"); p.push(m[1], m[2], m[3]);
    } else if (opts.url) {
        const [u, v] = opts.url.split("|");
        w.push("r.url = ?"); p.push(u);
        if (v) { w.push("r.version = ?"); p.push(v); }
    } else if (opts.resourceType && opts.id) {
        w.push("r.resource_type = ? AND r.id = ?"); p.push(opts.resourceType, opts.id);
    } else throw new Error("fhirStudio.get: give ref, url, or resourceType + id");
    if (opts.package) {
        const [n, v] = opts.package.split("@");
        w.push("r.pkg_name = ?"); p.push(n);
        if (v) { w.push("r.pkg_version = ?"); p.push(v); }
    }
    const inProject = opts.project ? "(r.pkg_name, r.pkg_version) IN (SELECT name, version FROM fhir_studio.project_packages WHERE project = ?)" : "false";
    const rows: any[] = await ctx.fns.procs.db.select({
        sql: `SELECT r.pkg_name || '@' || r.pkg_version || '/' || r.file AS ref, r.resource_type, r.url, r.resource, count(*) OVER () AS n
              FROM fhir_studio.resources r WHERE ${w.join(" AND ")}
              ORDER BY ${inProject} DESC, r.pkg_name, r.pkg_version DESC LIMIT 1`,
        params: opts.project ? [...p, opts.project] : p,
    });
    if (!rows.length) throw new Error("fhirStudio.get: not found (is the package loaded? run fhirStudio.load)");
    const row = rows[0];
    let val: any = typeof row.resource === "string" ? JSON.parse(row.resource) : row.resource;
    if (opts.path) val = pick(val, opts.path);
    const omit = new Set(opts.omit ?? (opts.path ? [] : ["text", "mapping"]));
    if (omit.size) val = drop(val, omit);
    const fmt = opts.format ?? "yaml";
    let text = val === undefined ? "(nothing at path)" : fmt === "json" ? JSON.stringify(val, null, 2) : Bun.YAML.stringify(val, null, 2);
    const max = opts.maxChars ?? 20000;
    const truncated = text.length > max;
    if (truncated) text = text.slice(0, max) + `\n… cut at ${max} of ${text.length} chars — narrow with path/omit or raise maxChars`;
    return { ref: row.ref, resourceType: row.resource_type, url: row.url ?? undefined, path: opts.path, text, truncated, matches: Number(row.n) };
}

function pick(root: any, path: string): any {
    const segs = path.match(/[^.[\]]+|\[[^\]]*\]/g) ?? [];
    let cur: any[] = [root], many = false;
    for (const s of segs) {
        const next: any[] = [];
        for (const v of cur) {
            if (v == null) continue;
            if (s.startsWith("[")) {
                const inner = s.slice(1, -1);
                if (!Array.isArray(v)) continue;
                if (inner === "*") { next.push(...v); many = true; }
                else if (/^-?\d+$/.test(inner)) { const i = Number(inner); next.push(v[i < 0 ? v.length + i : i]); }
                else {
                    const eq = inner.indexOf("=");
                    const k = inner.slice(0, eq), want = inner.slice(eq + 1);
                    const hits = v.filter(x => x && String(x[k]) === want);
                    if (hits.length !== 1) many = true;
                    next.push(...hits);
                }
            } else if (Array.isArray(v)) { many = true; for (const x of v) if (x?.[s] !== undefined) next.push(x[s]); }
            else next.push(v[s]);
        }
        cur = next.filter(x => x !== undefined);
    }
    return many ? cur : cur[0];
}

function drop(v: any, keys: Set<string>): any {
    if (Array.isArray(v)) return v.map(x => drop(x, keys));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !keys.has(k)).map(([k, x]) => [k, drop(x, keys)]));
    return v;
}

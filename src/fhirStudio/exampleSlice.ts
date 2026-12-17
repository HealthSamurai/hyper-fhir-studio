/**
 * Walks an instance field through a profile snapshot slice by slice: which slice each sliced element of the path is
 *
 * Pure. Follows ip (instance path with indexes, e.g. entry.0.resource.identifier.1.value) through instance, keeping the
 * value at each element path of the enclosing resource. Then builds the element id step by step along path: on an
 * element that has slices it tests each slice's discriminators against the value — value/pattern: the slice's
 * fixed[x]/pattern[x] at the discriminator path (or on the slice itself for $this) must be contained in the value at
 * that path; an extension url comes from the slice's url fixedUri or its type profile; type/profile/exists are not
 * evaluated (a slice with only those never matches). The first matching slice wins.
 * @param opts.sd Profile StructureDefinition with snapshot
 * @param opts.path Element path without indexes, e.g. Claim.identifier.value
 * @param opts.instance The whole example instance
 * @param opts.ip Instance path of the field
 */
export default function (_ctx: Context, _session: Session | null, opts: { sd: any; path: string; instance: any; ip: string }): { slices: string[]; element: any | null; id: string } {
    const els: any[] = opts.sd?.snapshot?.element ?? [];
    const byId = new Map<string, any>(els.map(e => [String(e.id ?? e.path), e]));
    // 1. values along ip, keyed by element path of the innermost resource
    const at = new Map<string, any>();
    let obj: any = opts.instance, path = "";
    if (obj?.resourceType) path = String(obj.resourceType);
    const segs = opts.ip.split(".").filter(Boolean);
    for (let i = 0; i < segs.length && obj != null; i++) {
        const k = segs[i]!;
        obj = obj[k];
        if (Array.isArray(obj) && /^\d+$/.test(segs[i + 1] ?? "")) { obj = obj[Number(segs[i + 1])]; i++; }
        if (obj && typeof obj === "object" && typeof obj.resourceType === "string") { path = obj.resourceType; at.clear(); continue; }
        path = path ? `${path}.${k}` : k;
        at.set(path, obj);
    }
    // 2. pull a value out of an instance node along a discriminator path (url, system, coding.code, $this)
    const dig = (v: any, p: string): any[] => {
        if (p === "$this" || !p) return [v];
        let cur: any[] = [v];
        for (const k of p.split(".")) cur = cur.flatMap(x => x == null ? [] : Array.isArray(x[k]) ? x[k] : x[k] === undefined ? [] : [x[k]]);
        return cur;
    };
    const contains = (val: any, pat: any): boolean => {
        if (pat === null || typeof pat !== "object") return String(val) === String(pat);
        if (Array.isArray(pat)) return Array.isArray(val) && pat.every(p => val.some((x: any) => contains(x, p)));
        if (!val || typeof val !== "object") return false;
        return Object.entries(pat).every(([k, p]) => val[k] !== undefined && contains(val[k], p));
    };
    const fixedOf = (e: any) => { const k = e && Object.keys(e).find(k => /^(fixed|pattern)[A-Z]/.test(k)); return k ? e[k] : undefined; };
    const matches = (slice: any, slicing: any, value: any): boolean => {
        const ds: any[] = slicing?.discriminator ?? [];
        if (!ds.length) return false;
        return ds.every(d => {
            if (d.type !== "value" && d.type !== "pattern") return false;
            const p = String(d.path ?? "$this");
            let want = p === "$this" ? fixedOf(slice) : fixedOf(byId.get(`${slice.id}.${p}`));
            if (want === undefined && p === "url") want = slice.type?.[0]?.profile?.[0] ? String(slice.type[0].profile[0]).split("|")[0] : undefined;
            if (want === undefined) {
                // pattern on a parent of the path, e.g. slice pattern on coding with discriminator coding.code
                const [head, ...rest] = p.split(".");
                const parent = fixedOf(byId.get(`${slice.id}.${head}`));
                if (parent !== undefined && rest.length) want = dig(parent, rest.join("."))[0];
            }
            if (want === undefined) return false;
            const got = dig(value, p);
            return got.some(g => contains(g, want));
        });
    };
    // 3. element id step by step
    const parts = opts.path.split(".");
    let id = parts[0]!, ePath = parts[0]!;
    const slices: string[] = [];
    for (const seg of parts.slice(1)) {
        ePath = `${ePath}.${seg}`;
        let cand = `${id}.${seg}`;
        if (!byId.has(cand)) {
            const ch = els.find(e => String(e.id ?? "").startsWith(id + ".") && String(e.id).endsWith("[x]") && !String(e.id).slice(id.length + 1).includes(".") && !String(e.id).includes(":", id.length)
                && seg.startsWith(String(e.id).slice(id.length + 1, -3)) && /^[A-Z]/.test(seg.slice(String(e.id).length - id.length - 4)));
            if (!ch) return { slices, element: null, id: cand };
            cand = String(ch.id);
        }
        id = cand;
        const base = byId.get(id);
        const value = at.get(ePath);
        if (value === undefined) continue;
        const kids = els.filter(e => e.sliceName && String(e.id ?? "").startsWith(id + ":") && !String(e.id).slice(id.length + 1).includes("."));
        if (!kids.length) continue;
        const hit = kids.find(s => matches(s, base?.slicing, value));
        if (hit) { id = String(hit.id); slices.push(String(hit.sliceName)); }
    }
    return { slices, element: byId.get(id) ?? null, id };
}

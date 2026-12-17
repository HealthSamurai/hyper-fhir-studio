/**
 * Turns a FHIR instance into readable tree rows: element on the left, value on the right (like a Differential, with values)
 *
 * Small datatypes collapse into one line by shape: Coding and CodeableConcept → display (code · system), Reference →
 * reference with display (linked to the entry when it is inside the same Bundle), Quantity → value unit, Period →
 * start → end, HumanName → full name, Identifier/ContactPoint → value with system. Extensions become one row named
 * extension:<last url segment>. Arrays of primitives join into one row; other array items get an [i] index. Nested
 * resources (Bundle.entry.resource, contained) start with a header row carrying an anchor (e0, e1, …). Narrative is
 * shown as one row (the page has a Narrative tab). Primitive values carry type (boolean, number, date, uri, string) for
 * JSON-like colouring. Each row also carries where it is in the model: path (element path without indexes, choice keys
 * as written, e.g. Claim.item.servicedDate), rt and profile of the enclosing resource, ext (extension url) — used by
 * fhirStudio.exampleView to find the element definition — and ip, the instance path with array indexes as the validator
 * writes issue paths (entry.0.resource.item.1.category). Pure: no database, no state.
 * @param opts.resource FHIR resource (any type, Bundle included)
 * @param opts.maxRows Stop after this many rows @default 4000
 */
export default function (_ctx: Context, _session: Session | null, opts: { resource: any; maxRows?: number }): { rows: Array<{ depth: number; name: string; index: string; value: string; note: string; href?: string; anchor?: string; kind: "resource" | "group" | "value"; type?: string; path?: string; rt?: string; profile?: string; ext?: string; ip?: string }>; truncated: boolean } {
    type Row = { depth: number; name: string; index: string; value: string; note: string; href?: string; anchor?: string; kind: "resource" | "group" | "value"; type?: string; path?: string; rt?: string; profile?: string; ext?: string; ip?: string };
    type Ctx = { path: string; rt: string; profile?: string; ip: string };
    // JSON-like value kinds for colouring: boolean, number, date (FHIR date/dateTime/instant/time), uri, string.
    const typeOf = (v: unknown) => typeof v === "boolean" ? "boolean" : typeof v === "number" ? "number"
        : typeof v === "string" && /^\d{4}(-\d{2}(-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?)?)?$|^\d{2}:\d{2}(:\d{2})?$/.test(v) ? "date"
        : typeof v === "string" && /^(https?|urn|ftp):/.test(v) ? "uri" : "string";
    const rows: Row[] = [];
    const max = opts.maxRows ?? 4000;
    const tail = (u: unknown) => { const s = String(u ?? ""); return s.replace(/\/$/, "").split(/[\/#]/).pop() || s; };
    const only = (v: any, keys: string[]) => Object.keys(v).length > 0 && Object.keys(v).every(k => keys.includes(k));
    const root = opts.resource ?? {};
    // Anchors for resources inside a Bundle, by fullUrl and by Type/id.
    const anchors = new Map<string, string>();
    (root.resourceType === "Bundle" ? root.entry ?? [] : []).forEach((e: any, i: number) => {
        if (e?.fullUrl) anchors.set(String(e.fullUrl), `e${i}`);
        if (e?.resource?.resourceType && e.resource.id) anchors.set(`${e.resource.resourceType}/${e.resource.id}`, `e${i}`);
    });
    const anchorOf = (ref: string) => anchors.get(ref) ?? anchors.get(ref.replace(/^.*?([A-Za-z]+\/[^\/]+)$/, "$1"));
    const used = new Set<string>();
    const coding = (c: any) => c ? `${c.display ?? c.code ?? ""}${c.display && c.code ? ` (${c.code})` : ""}` : "";
    const summary = (v: any): null | { value: string; note: string; href?: string; type?: string } => {
        if (v === null || typeof v !== "object") return { value: String(v), note: "", type: typeOf(v) };
        if (Array.isArray(v)) return null;
        if (typeof v.reference === "string" && only(v, ["reference", "display", "type", "identifier"])) {
            const a = anchorOf(v.reference);
            return { value: v.reference, note: v.display ?? "", href: a ? `#${a}` : undefined };
        }
        if (Array.isArray(v.coding) && only(v, ["coding", "text"])) {
            const cs = v.coding.map(coding).filter(Boolean).join("; ");
            const sys = [...new Set(v.coding.map((c: any) => tail(c.system)).filter(Boolean))].join(", ");
            return { value: v.text ?? cs, note: [v.text ? cs : "", sys].filter(Boolean).join(" · ") };
        }
        if (typeof v.code === "string" && only(v, ["system", "code", "display", "version", "userSelected"])) return { value: v.display ?? v.code, note: [v.display ? v.code : "", tail(v.system)].filter(Boolean).join(" · ") };
        if (typeof v.value === "number" && only(v, ["value", "unit", "system", "code", "comparator"])) return { value: `${v.comparator ?? ""}${v.value} ${v.unit ?? v.code ?? ""}`.trim(), note: "" };
        if (only(v, ["start", "end"])) return { value: `${v.start ?? "…"} → ${v.end ?? "…"}`, note: "" };
        if ((v.family || v.given || v.text) && only(v, ["use", "text", "family", "given", "prefix", "suffix", "period"])) return { value: v.text ?? [...(v.prefix ?? []), ...(v.given ?? []), v.family, ...(v.suffix ?? [])].filter(Boolean).join(" "), note: v.use ?? "" };
        if (typeof v.value === "string" && only(v, ["use", "system", "value", "period", "rank"])) return { value: v.value, note: [v.use, v.system ? (String(v.system).includes("/") ? tail(v.system) : v.system) : ""].filter(Boolean).join(" · ") };
        if ((v.line || v.city || v.text) && only(v, ["use", "type", "text", "line", "city", "district", "state", "postalCode", "country", "period"])) return { value: v.text ?? [...(v.line ?? []), v.city, v.state, v.postalCode, v.country].filter(Boolean).join(", "), note: v.use ?? "" };
        if (typeof v.value === "string" && typeof v.currency === "string" || typeof v.value === "number" && only(v, ["value", "currency"])) return { value: `${v.value} ${v.currency ?? ""}`.trim(), note: "" };
        return null;
    };
    const push = (r: Row, c?: Ctx) => { if (rows.length < max) rows.push(c ? { ...r, ...(c.path ? { path: c.path, rt: c.rt, profile: c.profile } : {}), ip: c.ip } : r); };
    const sub = (c: Ctx, k: string, i?: number): Ctx => ({ ...c, path: c.path ? `${c.path}.${k}` : "", ip: [c.ip, k, i].filter(x => x !== undefined && x !== "").join(".") });
    const resource = (r: any, depth: number, name: string, index: string, ip = "") => {
        const key = r.id ? `${r.resourceType}/${r.id}` : "";
        let anchor = key ? anchorOf(key) : undefined;
        if (anchor && used.has(anchor)) anchor = undefined;
        if (anchor) used.add(anchor);
        const c: Ctx = { path: String(r.resourceType), rt: String(r.resourceType), profile: r.meta?.profile?.[0] ? String(r.meta.profile[0]).split("|")[0] : undefined, ip };
        push({ depth, name: name || r.resourceType, index, value: r.resourceType + (r.id ? `/${r.id}` : ""), note: (r.meta?.profile ?? []).map(tail).join(", "), anchor, kind: "resource" }, c);
        walk(r, depth + 1, true, c);
    };
    const item = (k: string, v: any, depth: number, index: string, pc: Ctx, i?: number) => {
        const c = sub(pc, k, i);
        if (v && typeof v === "object" && !Array.isArray(v) && typeof v.resourceType === "string") return resource(v, depth, k, index, c.ip);
        const s = summary(v);
        if (s) return push({ depth, name: k, index, value: s.value, note: s.note, href: s.href, kind: "value", type: s.type }, c);
        push({ depth, name: k, index, value: "", note: "", kind: "group" }, c);
        walk(v, depth + 1, false, c);
    };
    const ext = (k: string, e: any, depth: number, index: string, pc: Ctx, i?: number) => {
        const ip = sub(pc, k, i).ip;
        const name = `${k}:${tail(e?.url)}`;
        const extRow = (r: Row) => push({ ...r, ext: e?.url ? String(e.url) : undefined, rt: pc.rt, profile: pc.profile, path: pc.path ? `${pc.path}.${k}` : undefined, ip });
        const none: Ctx = { path: "", rt: pc.rt, ip };
        const vk = Object.keys(e ?? {}).find(x => x.startsWith("value"));
        if (vk) {
            const s = summary(e[vk]);
            if (s) return extRow({ depth, name, index, value: s.value, note: s.note, href: s.href, kind: "value", type: s.type });
            extRow({ depth, name, index, value: "", note: vk, kind: "group" });
            return walk(e[vk], depth + 1, false, sub(none, vk));
        }
        extRow({ depth, name, index, value: "", note: "", kind: "group" });
        const { url: _u, ...rest } = e ?? {};
        walk(rest, depth + 1, false, none);
    };
    function walk(obj: any, depth: number, isResource: boolean, c: Ctx) {
        if (!obj || typeof obj !== "object") return;
        for (const [k, v] of Object.entries(obj)) {
            if (rows.length >= max) return;
            if (isResource && (k === "resourceType")) continue;
            if (isResource && k === "text" && v && typeof v === "object" && (v as any).div) { push({ depth, name: "text", index: "", value: "narrative", note: (v as any).status ?? "", kind: "value" }, sub(c, "text")); continue; }
            if (Array.isArray(v)) {
                if (v.every(x => x === null || typeof x !== "object")) { push({ depth, name: k, index: "", value: v.join(", "), note: "", kind: "value", type: v.length ? typeOf(v[0]) : "string" }, sub(c, k)); continue; }
                v.forEach((x, i) => (k === "extension" || k === "modifierExtension") ? ext(k, x, depth, v.length > 1 ? `[${i}]` : "", c, i) : item(k, x, depth, v.length > 1 ? `[${i}]` : "", c, i));
            } else item(k, v, depth, "", c);
        }
    }
    resource(root, 0, "", "");
    return { rows, truncated: rows.length >= max };
}

/**
 * A stub instance of a profile: required and must-support elements, fixed/pattern values, and codes from required bindings
 *
 * Walks the profile snapshot (fhirStudio.store) top-down. An element is kept when min ≥ 1 or mustSupport, and its
 * parent is kept. Values: fixed[x]/pattern[x] as given; a required binding → the first code of the value set expansion
 * (fhirStudio.txExpand, count 1; on failure the binding url as a TODO); otherwise a placeholder by type ("TODO" strings,
 * 0, false, today's date, {reference: "TODO"}; CodeableConcept {coding:[{system:"TODO",code:"TODO"}]}). Choice [x] uses
 * its first type. Arrays get one item. Slices: each required or must-support slice is one more array item with its
 * fixed/pattern value; extension slices get url from the slice's type profile. meta.profile names the profile.
 * Returns the stub and the list of elements still marked TODO.
 * @param opts.project Project name
 * @param opts.profile Profile canonical url
 * @param opts.mustSupport Include must-support elements, not only required ones @default true
 * @param opts.codes Look codes up on the terminology server for required bindings @default true
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; profile: string; mustSupport?: boolean; codes?: boolean }): Promise<{ resource: any; todo: string[] }> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const sd: any = await m.resolve(String(opts.profile).split("|")[0]);
    if (!sd?.snapshot?.element) throw new Error(`no snapshot for ${opts.profile}`);
    const els: any[] = sd.snapshot.element;
    const ms = opts.mustSupport ?? true;
    const keepSelf = (e: any) => e.max !== "0" && ((e.min ?? 0) >= 1 || (ms && e.mustSupport));
    const ids = els.map(e => String(e.id ?? e.path));
    const keep = new Set<string>();
    for (const e of els) {
        if (!keepSelf(e)) continue;
        // keep the element and every ancestor id
        const id = String(e.id ?? e.path);
        const segs = id.split(".");
        let ok = true;
        for (let i = 2; i < segs.length; i++) { const anc = els.find(x => String(x.id) === segs.slice(0, i).join(".")); if (anc?.max === "0") ok = false; }
        if (!ok) continue;
        for (let i = 2; i <= segs.length; i++) {
            const anc = segs.slice(0, i).join(".");
            keep.add(anc);
            // a slice's element without the slice name (Claim.extension for Claim.extension:x) holds the array
            const last = segs[i - 1]!;
            if (last.includes(":")) keep.add([...segs.slice(0, i - 1), last.split(":")[0]].join("."));
        }
    }
    const todo: string[] = [];
    const today = new Date().toISOString().slice(0, 10);
    const codeCache = new Map<string, any>();
    const bindCode = async (vs: string) => {
        if (codeCache.has(vs)) return codeCache.get(vs);
        let c: any = null;
        if (opts.codes ?? true) { try { const x = await ctx.fns.fhirStudio.txExpand({ project: opts.project, url: vs.split("|")[0], count: 1 }); const hit = x.contains.find(h => !h.abstract && !h.inactive) ?? x.contains[0]; if (hit) c = { system: hit.system, code: hit.code, display: hit.display }; } catch {} }
        codeCache.set(vs, c);
        return c;
    };
    const fixedOf = (e: any) => { const k = Object.keys(e).find(k => /^(fixed|pattern)[A-Z]/.test(k)); return k ? e[k] : undefined; };
    const placeholder = async (e: any, id: string): Promise<any> => {
        const f = fixedOf(e); if (f !== undefined) return structuredClone(f);
        const t = String(e.type?.[0]?.code ?? "");
        const b = e.binding;
        if (b?.strength === "required" && b.valueSet && ["code", "Coding", "CodeableConcept"].includes(t)) {
            const c = await bindCode(String(b.valueSet));
            if (c) return t === "code" ? c.code : t === "Coding" ? c : { coding: [c] };
            todo.push(`${id}: code from ${b.valueSet}`);
        } else todo.push(id);
        switch (t) {
            case "boolean": return false;
            case "integer": case "positiveInt": case "unsignedInt": case "decimal": return t === "positiveInt" ? 1 : 0;
            case "date": return today; case "dateTime": case "instant": return new Date().toISOString().slice(0, 19) + "Z";
            case "CodeableConcept": return { coding: [{ system: "urn:todo", code: "TODO" }] };
            case "Coding": return { system: "urn:todo", code: "TODO" };
            case "Reference": return { reference: "TODO" };
            case "Identifier": return { system: "urn:todo", value: "TODO" };
            case "Period": return { start: today };
            case "Quantity": case "Money": return { value: 0 };
            case "HumanName": return { family: "TODO" };
            case "Address": return { text: "TODO" };
            case "ContactPoint": return { system: "phone", value: "TODO" };
            case "Attachment": return { contentType: "text/plain", data: "VE9ETw==" };
            default: return "TODO";
        }
    };
    const isChoice = (id: string) => id.endsWith("[x]");
    const keyOf = (e: any, id: string) => { const last = id.split(".").pop()!.split(":")[0]!; if (!isChoice(last)) return last; const t = String(e.type?.[0]?.code ?? "String"); return last.slice(0, -3) + t[0]!.toUpperCase() + t.slice(1); };
    // build: children of an element id (direct, no slices), and its slices
    const direct = (pid: string) => ids.filter(i => keep.has(i) && i.startsWith(pid + ".") && !i.slice(pid.length + 1).includes(".") && !i.slice(pid.length + 1).includes(":"));
    const slicesOf = (id: string) => ids.filter(i => keep.has(i) && i.startsWith(id + ":") && !i.slice(id.length + 1).includes("."));
    // An extension instance built from its own definition: value[x] with its first allowed type, or the required /
    // must-support sub-extensions (recursively, depth ≤ 3).
    const extStub = async (url: string, at: string, depth: number): Promise<any> => {
        const xsd: any = await m.resolve(url).catch(() => null);
        const xe: any[] = xsd?.snapshot?.element ?? [];
        if (!xe.length) { todo.push(`${at}: extension ${url} not found`); return { url, valueString: "TODO" }; }
        const val = xe.find(e => e.path === "Extension.value[x]");
        if (val && val.max !== "0") {
            const t = String(val.type?.[0]?.code ?? "string");
            return { url, ["value" + t[0]!.toUpperCase() + t.slice(1)]: await placeholder({ ...val, type: [val.type?.[0] ?? { code: t }] }, `${at}.value[x]`) };
        }
        const subs = xe.filter(e => e.path === "Extension.extension" && e.sliceName && e.max !== "0" && ((e.min ?? 0) >= 1 || (ms && e.mustSupport)));
        const out: any[] = [];
        for (const sub of subs) {
            const fu = xe.find(e => e.id === `${sub.id}.url`);
            const su = fixedOf(fu ?? {}) ?? sub.type?.[0]?.profile?.[0] ?? sub.sliceName;
            if (depth < 3 && sub.type?.[0]?.profile?.[0]) { out.push(await extStub(String(sub.type[0].profile[0]).split("|")[0]!, `${at}.${sub.sliceName}`, depth + 1)); continue; }
            const sv = xe.find(e => e.id === `${sub.id}.value[x]`);
            const t = String(sv?.type?.[0]?.code ?? "string");
            out.push({ url: String(su), ["value" + t[0]!.toUpperCase() + t.slice(1)]: await placeholder({ ...(sv ?? {}), type: [{ code: t }] }, `${at}.${sub.sliceName}`) });
        }
        return { url, ...(out.length ? { extension: out } : { valueString: "TODO" }) };
    };
    const build = async (id: string): Promise<any> => {
        const e = els[ids.indexOf(id)]!;
        const kids = direct(id);
        if (!kids.length) return placeholder(e, id);
        const o: any = structuredClone(fixedOf(e) ?? {});
        for (const k of kids) {
            const ke = els[ids.indexOf(k)]!;
            const key = keyOf(ke, k);
            if (key === "id" || key === "url" && !String(ke.path).endsWith("Extension.url")) { if (key === "url") o.url = fixedOf(ke) ?? "TODO"; continue; }
            const many = ke.max === "*" || Number(ke.max) > 1 || (ke.base?.max && ke.base.max !== "1" && ke.base.max !== "0");
            const items: any[] = [];
            const sl = slicesOf(k);
            for (const s of sl) {
                const se = els[ids.indexOf(s)]!;
                let v = await build(s);
                if (key === "extension" || key === "modifierExtension") { const u = se.type?.[0]?.profile?.[0]; if (u) v = await extStub(String(u).split("|")[0]!, s, 0); }
                items.push(v);
            }
            const needsPlain = (ke.min ?? 0) > items.length || (!sl.length);
            if (needsPlain && !(key === "extension" && sl.length)) items.unshift(await build(k));
            o[key] = many ? items : items[0];
        }
        return o;
    };
    const root = String(ids[0]);
    const resource: any = { resourceType: sd.type, id: "draft-" + Math.random().toString(36).slice(2, 8), meta: { profile: [sd.url] }, ...(await build(root)) };
    if (resource.meta && typeof resource.meta === "object" && !resource.meta.profile) resource.meta.profile = [sd.url];
    return { resource, todo };
}

/**
 * Shows one canonical resource of a project, Aidbox IG-browser style
 *
 * StructureDefinition: key fields and an element tree (Differential: changed elements with their ancestors;
 * Snapshot: every element, changed ones highlighted) with flags (S, ?!, Σ, C), cardinality, types with profile and
 * target links, bindings (strength + value set link) and short descriptions. ValueSet: compose include/exclude with
 * systems, filters and listed concepts, plus a Codes tab expanded locally where possible. CodeSystem: concept table
 * with hierarchy. Any resource: key fields and a JSON tab. Canonical links move the canvas tab to their own view.
 * @view
 * @param opts.project Project name
 * @param opts.url Canonical url (a trailing |version is honoured)
 * @param opts.version Canonical version constraint
 * @param opts.package Package name constraint
 * @param opts.tab Tab id: diff, snap (StructureDefinition); compose, codes (ValueSet); concepts (CodeSystem); info (other); json and yaml for every resource
 * @param opts.q Filter elements or codes by substring
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; version?: string; package?: string; tab?: string; q?: string; onlyModel?: boolean }): Promise<any> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const [url0, ver0] = opts.url.split("|");
    const url = url0!, version = opts.version ?? ver0;
    const entry: any = await m.resolveEntry(url, { version, package: opts.package }).catch(() => null);
    const r: any = await m.resolve(url, { version, package: opts.package });
    const pkgId = entry?.package ? `${entry.package.name}@${entry.package.version}` : "";
    const urls: Set<string> = await m.urls();
    const link = (canonical?: string) => {
        if (!canonical) return undefined;
        const u = canonical.split("|")[0]!;
        return urls.has(u) ? ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: canonical } }) : undefined;
    };
    const tail = (u: string) => u.split("|")[0]!.replace(/\/$/, "").split("/").pop() ?? u;
    const self = (params: Record<string, unknown>) => ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: opts.url, ...(opts.version ? { version: opts.version } : {}), ...(opts.package ? { package: opts.package } : {}), ...params } });
    const rt: string = r.resourceType;
    const src = [["json", "JSON"], ["yaml", "YAML"]];
    const tabIds = rt === "StructureDefinition" ? [["diff", "Differential"], ["snap", "Snapshot"], ...src]
        : rt === "ValueSet" ? [["compose", "Compose"], ["codes", "Codes"], ...src]
        : rt === "CodeSystem" ? [["concepts", "Concepts"], ...src] : [["info", "Info"], ...src];
    const tab = tabIds.some(t => t[0] === opts.tab) ? opts.tab! : tabIds[0]![0]!;
    const q = (opts.q ?? "").trim().toLowerCase();

    const kf = (key: string, value: unknown, href?: string) => value === undefined || value === null || value === "" ? null : { key, value: Array.isArray(value) ? value.join(", ") : String(value), href };
    const fields = [
        kf("Url", r.url), kf("Version", r.version), kf("Name", r.name), kf("Status", r.status + (r.experimental ? " · experimental" : "")),
        ...(rt === "StructureDefinition" ? [
            kf("Kind", `${r.kind}${r.abstract ? " · abstract" : ""}`), kf("Type", r.type, link(`http://hl7.org/fhir/StructureDefinition/${r.type}`)),
            kf("Base", r.baseDefinition && tail(r.baseDefinition), link(r.baseDefinition)), kf("Derivation", r.derivation), kf("FHIR version", r.fhirVersion),
            kf("Context", (r.context ?? []).map((c: any) => `${c.type}: ${c.expression}`)),
        ] : []),
        ...(rt === "CodeSystem" ? [kf("Content", r.content), kf("Count", r.count ?? r.concept?.length), kf("Case sensitive", r.caseSensitive), kf("Hierarchy", r.hierarchyMeaning), kf("Value set", r.valueSet, link(r.valueSet))] : []),
        ...(rt === "SearchParameter" ? [kf("Code", r.code), kf("Type", r.type), kf("Base", r.base), kf("Expression", r.expression), kf("Target", r.target)] : []),
        kf("Publisher", r.publisher), kf("Date", r.date), kf("Package", pkgId),
        kf("Description", r.description && String(r.description).length > 280 ? String(r.description).slice(0, 280) + "…" : r.description),
    ].filter(Boolean) as Array<{ key: string; value: string; href?: string }>;

    let elements: any = null, compose: any = null, codes: any = null, source: null | { lang: string; html: string } = null;
    if (tab === "json" || tab === "yaml") {
        const code = tab === "json" ? JSON.stringify(r, null, 2) : Bun.YAML.stringify(r, null, 2);
        source = { lang: tab, html: await ctx.fns.markdown.highlight({ code, lang: tab }) };
    }
    else if (rt === "StructureDefinition") {
        const snap: any[] = r.snapshot?.element ?? [];
        const diff: any[] = r.differential?.element ?? [];
        const diffIds = new Set(diff.map(e => e.id ?? e.path));
        const ancestors = new Set<string>();
        for (const id of diffIds) { const segs = id.split("."); for (let i = 1; i < segs.length; i++) ancestors.add(segs.slice(0, i).join(".")); }
        const base = snap.length ? snap : diff;
        let rows = tab === "diff" && snap.length ? base.filter(e => diffIds.has(e.id) || ancestors.has(e.id)) : base;
        if (q) rows = rows.filter(e => String(e.id ?? e.path).toLowerCase().includes(q) || String(e.short ?? "").toLowerCase().includes(q));
        const vsIds = [...new Set(rows.map(e => e.binding?.valueSet).filter(Boolean))] as string[];
        const vsTitles = new Map<string, string>();
        await Promise.all(vsIds.map(async v => { try { const x = await m.resolve(v.split("|")[0]); vsTitles.set(v, x.title ?? x.name ?? tail(v)); } catch { vsTitles.set(v, tail(v)); } }));
        const valueOf = (e: any, prefix: string) => { const k = Object.keys(e).find(k => k.startsWith(prefix)); return k ? { kind: prefix === "fixed" ? "=" : "≈", v: e[k] } : null; };
        const fmt = (v: any) => typeof v === "object" ? (v.coding ? v.coding.map((c: any) => `${c.system ? tail(c.system) + "#" : ""}${c.code}`).join(", ") : v.system || v.code ? `${v.system ? tail(v.system) + "#" : ""}${v.code ?? ""}` : JSON.stringify(v)) : String(v);
        const rootType = r.type;
        elements = {
            summary: `${rows.length} of ${base.length} elements · ${diff.length} in differential`,
            q: opts.q ?? "",
            rows: rows.map(e => {
                const id: string = e.id ?? e.path;
                const segs = id.split(".");
                const last = segs[segs.length - 1]!;
                const [nm, slice] = last.split(":");
                const types: any[] = e.type ?? [];
                const code0 = types[0]?.code ?? "";
                const icon = segs.length === 1 ? "resource" : slice && !e.path.endsWith("]") && e.sliceName ? "slice" : nm!.endsWith("[x]") ? "choice"
                    : code0 === "Reference" || code0 === "canonical" ? "reference" : code0 === "Extension" ? "extension"
                    : code0 === "BackboneElement" || code0 === "Element" ? "backbone" : /^[a-z]/.test(code0) || code0.startsWith("http://hl7.org/fhirpath") ? "primitive" : "complex";
                const fx = valueOf(e, "fixed") ?? valueOf(e, "pattern");
                const cons = (e.constraint ?? []).filter((c: any) => !["ele-1", "ext-1"].includes(c.key)).map((c: any) => c.key);
                const inDiff = diffIds.has(id);
                return {
                    id, depth: segs.length - 1, name: segs.length === 1 ? (r.type ?? last) : slice ? `${nm}:${slice}` : nm!, icon, inDiff,
                    muted: tab === "diff" && !inDiff,
                    flags: [e.mustSupport ? "S" : "", e.isModifier ? "?!" : "", e.isSummary ? "Σ" : "", cons.length ? "C" : "", e.slicing ? "sliced" : ""].filter(Boolean),
                    flagTitle: cons.length ? `constraints: ${cons.join(", ")}` : "",
                    card: e.max === "0" ? "0..0" : `${e.min ?? ""}..${e.max ?? ""}`,
                    cardChanged: !!e.base && (e.base.min !== e.min || e.base.max !== e.max),
                    removed: e.max === "0",
                    types: types.map(t => {
                        const code = String(t.code).replace("http://hl7.org/fhirpath/System.", "");
                        const prof = (t.profile ?? []).map((p: string) => ({ label: tail(p), href: link(p) }));
                        const targ = (t.targetProfile ?? []).map((p: string) => ({ label: tail(p), href: link(p) }));
                        return { code, href: segs.length === 1 && code === rootType ? undefined : link(`http://hl7.org/fhir/StructureDefinition/${code}`), profiles: prof, targets: targ };
                    }).slice(0, types.length > 12 ? 0 : 12),
                    typeNote: types.length > 12 ? `${types.length} types (any)` : "",
                    binding: e.binding?.valueSet ? { strength: e.binding.strength ?? "", label: vsTitles.get(e.binding.valueSet) ?? tail(e.binding.valueSet), href: link(e.binding.valueSet) } : null,
                    value: fx ? `${fx.kind} ${fmt(fx.v)}` : "",
                    short: e.short ?? "",
                    slicing: e.slicing ? `sliced by ${(e.slicing.discriminator ?? []).map((d: any) => `${d.type}:${d.path}`).join(", ")} (${e.slicing.rules ?? ""})` : "",
                };
            }),
        };
    } else if (rt === "ValueSet" && tab === "compose") {
        const part = (kind: string) => (r.compose?.[kind] ?? []).map((inc: any) => ({
            kind,
            system: inc.system ?? "", systemHref: link(inc.system), version: inc.version ?? "",
            valueSets: (inc.valueSet ?? []).map((v: string) => ({ label: tail(v), url: v, href: link(v) })),
            filters: (inc.filter ?? []).map((f: any) => `${f.property} ${f.op} ${f.value}`),
            concepts: (inc.concept ?? []).map((c: any) => ({ code: c.code, display: c.display ?? "" })),
            note: !inc.concept && !inc.filter && inc.system ? "all codes of the system" : "",
        }));
        compose = { parts: [...part("include"), ...part("exclude")], expansion: r.expansion ? `has a stored expansion with ${r.expansion.contains?.length ?? 0} codes (Codes tab)` : "" };
    } else if (rt === "ValueSet" || rt === "CodeSystem") {
        type Row = { code: string; display: string; system: string; definition: string; depth: number };
        const out: Row[] = []; const notes: string[] = [];
        const walk = (cs: any[], system: string, depth: number) => { for (const c of cs ?? []) { out.push({ code: c.code, display: c.display ?? "", system, definition: c.definition ?? "", depth }); walk(c.concept, system, depth + 1); } };
        const walkExp = (cs: any[], depth: number) => { for (const c of cs ?? []) { out.push({ code: c.code ?? "", display: c.display ?? "", system: c.system ?? "", definition: "", depth }); walkExp(c.contains, depth + 1); } };
        if (rt === "CodeSystem") { walk(r.concept, r.url, 0); if (r.content !== "complete") notes.push(`content: ${r.content} — the package holds ${r.concept?.length ? "part of" : "none of"} the codes`); }
        else {
            const seen = new Set<string>();
            const expand = async (vs: any, depth: number): Promise<void> => {
                if (vs.expansion?.contains) { walkExp(vs.expansion.contains, 0); if (vs !== r) notes.push(`${tail(vs.url)}: stored expansion`); return; }
                for (const inc of vs.compose?.include ?? []) {
                    if (inc.valueSet) {
                        for (const v of inc.valueSet as string[]) {
                            const u = v.split("|")[0]!;
                            if (seen.has(u)) continue; seen.add(u);
                            const sub: any = depth < 4 && urls.has(u) ? await m.resolve(u).catch(() => null) : null;
                            if (sub) { notes.push(`imports ${sub.title ?? sub.name ?? tail(u)} — expanded from the project`); await expand(sub, depth + 1); }
                            else notes.push(`imports ${tail(u)} — not in the project, not expanded`);
                        }
                        if (!inc.system) continue;
                    }
                    if (inc.concept) { for (const c of inc.concept) out.push({ code: c.code, display: c.display ?? "", system: inc.system ?? "", definition: "", depth: 0 }); continue; }
                    if (inc.filter) { notes.push(`${tail(inc.system ?? "")}: filter ${inc.filter.map((f: any) => `${f.property} ${f.op} ${f.value}`).join(", ")} — not expanded here`); continue; }
                    if (inc.system) {
                        const cs: any = urls.has(inc.system) ? await m.resolve(inc.system).catch(() => null) : null;
                        if (cs?.concept) walk(cs.concept, inc.system, 0); else notes.push(`all codes of ${inc.system} — the code system is not in the project`);
                    }
                }
            };
            if (r.expansion?.contains) notes.push("stored expansion from the package");
            await expand(r, 0);
            if ((r.compose?.exclude ?? []).length) notes.push("exclusions are listed on the Compose tab, not applied here");
            if (!notes.length) notes.push("expanded locally from compose");
        }
        const filtered = q ? out.filter(x => x.code.toLowerCase().includes(q) || x.display.toLowerCase().includes(q)) : out;
        codes = {
            q: opts.q ?? "", summary: `${filtered.length}${q ? ` of ${out.length}` : ""} codes${filtered.length > 1000 ? " · first 1000" : ""}`, notes,
            showSystem: rt === "ValueSet", showDefinition: rt === "CodeSystem",
            rows: filtered.slice(0, 1000).map(x => ({ ...x, systemLabel: tail(x.system), systemHref: rt === "ValueSet" ? link(x.system) : undefined })),
        };
    }
    const pkgHref = pkgId ? ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: pkgId } }) : undefined;
    const groupTab = rt === "StructureDefinition" ? (r.type === "Extension" ? "extensions" : "profiles") : rt === "ValueSet" ? "valuesets" : rt === "CodeSystem" ? "codesystems" : rt === "SearchParameter" ? "searchparams" : "other";
    const model = {
        crumbs: [
            { label: "FHIR Studio" }, { label: opts.project, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }) },
            ...(pkgId ? [{ label: pkgId, href: pkgHref }, { label: rt, href: ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: pkgId, tab: groupTab } }) }] : [{ label: rt }]),
            { label: tail(r.url ?? r.id) },
        ],
        title: r.title ?? r.name ?? r.id,
        meta: `${rt}${rt === "StructureDefinition" ? ` · ${r.type === "Extension" ? "extension" : r.kind} · ${r.derivation ?? ""}` : ""} · ${r.url ?? ""}${r.version ? "|" + r.version : ""}`,
        links: [
            { id: "installed", label: "Installed", href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }), active: false },
            { id: "search", label: "Search canonicals", href: ctx.fns.rpc.url({ fn: "fhirStudio.searchView", params: { project: opts.project } }), active: false },
        ],
        tab,
        tabs: tabIds.map(([id, label]) => ({ id: id!, label: label!, href: self({ tab: id }) })),
        fields, elements, compose, codes, source,
        filter: { action: "/rpc/fhirStudio.resourceView", hidden: [{ name: "project", value: opts.project }, { name: "url", value: opts.url }, ...(opts.package ? [{ name: "package", value: opts.package }] : []), ...(opts.version ? [{ name: "version", value: opts.version }] : []), { name: "tab", value: tab }] },
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.resourceDraw(model);
}

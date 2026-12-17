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
 * @param opts.tab Tab id: diff, snap, examples (StructureDefinition of a resource — examples from the packages' example/ folders that claim the profile, or every example of a base type); compose, codes, server (ValueSet); concepts, server (CodeSystem) — server = $expand on the terminology server; usedby (ValueSet, CodeSystem, StructureDefinition); info (other); narrative (when text.div is present), json and yaml for every resource
 * @param opts.q Filter elements or codes by substring
 * @param opts.el Element id whose detail drawer is open on load (e.g. "Patient.gender")
 * @param opts.page Page of the Used by and Server tabs (50 rows per page, from 1)
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string; version?: string; package?: string; tab?: string; q?: string; el?: string; page?: number | string; onlyModel?: boolean }): Promise<any> {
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
    const src = [["json", "JSON"], ["yaml", "YAML"], ...(r.text?.div ? [["narrative", "Narrative"]] : [])];
    const tabIds = rt === "StructureDefinition" ? [["diff", "Differential"], ["snap", "Snapshot"], ["usedby", "Used by"], ...(r.type !== "Extension" && r.kind === "resource" ? [["examples", "Examples"]] : []), ...src]
        : rt === "ValueSet" ? [["compose", "Compose"], ["codes", "Codes"], ["server", "Server"], ["usedby", "Used by"], ...src]
        : rt === "CodeSystem" ? [["concepts", "Concepts"], ["server", "Server"], ["usedby", "Used by"], ...src] : [["info", "Info"], ...src];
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
    let narrative: null | { status: string; html: string } = null;
    type UbRow = { kind: string; label: string; title: string; href?: string; pkg: string; where: string[] };
    let usedBy: null | { q: string; summary: string; rows: UbRow[]; prevHref?: string; nextHref?: string } = null;
    // Used by: matched and explained inside Postgres (one statement) — parsing thousands of resources in JS hung Hyper on base types.
    // Used by: read from the precomputed fhir_studio.refs index (filled by fhirStudio.indexRefs at load), one page at a time.
    if (tab === "usedby" && r.url) {
        const size = 50, page = Math.max(1, Math.floor(Number(opts.page) || 1));
        const pend: any[] = await ctx.fns.procs.db.select({
            sql: `select count(*)::int n from fhir_studio.project_packages pp join fhir_studio.packages p on p.name = pp.name and p.version = pp.version where pp.project = ? and p.refs_indexed_at is null`,
            params: [opts.project] });
        const like = q ? `%${q.replace(/[\\%_]/g, m => "\\" + m)}%` : null;
        const hits: any[] = await ctx.fns.procs.db.select({
            sql: `with g as (
                    select f.src_kind, f.src_url, f.src_name, max(f.src_title) src_title,
                           array_agg(distinct case when f.path = '' then f.how else f.path || ' · ' || f.how end) as "where",
                           string_agg(distinct f.pkg_name || '@' || f.pkg_version, ', ') pkgs
                    from fhir_studio.refs f join fhir_studio.project_packages pp on pp.name = f.pkg_name and pp.version = f.pkg_version
                    where pp.project = ? and f.target = ?
                      and (?::text is null or f.src_name ilike ? or f.src_title ilike ? or f.path ilike ? or f.how ilike ?)
                    group by f.src_kind, f.src_url, f.src_name)
                  select *, count(*) over ()::int total from g order by src_kind, src_name limit ? offset ?`,
            params: [opts.project, String(r.url).split("|")[0], like, like, like, like, like, size, (page - 1) * size] });
        const total = Number(hits[0]?.total ?? 0), pages = Math.max(1, Math.ceil(total / size));
        const rows: UbRow[] = hits.map(h => ({ kind: h.src_kind, label: h.src_name ?? tail(h.src_url ?? ""), title: h.src_title ?? "", href: link(h.src_url), pkg: h.pkgs, where: h.where }));
        const keep = { tab: "usedby", ...(opts.q ? { q: opts.q } : {}) };
        usedBy = {
            q: opts.q ?? "", rows,
            summary: `${total} resources in the project refer to it${pages > 1 ? ` · page ${page} of ${pages}` : ""}${pend[0]?.n ? ` · ${pend[0].n} packages not indexed yet` : ""}`,
            prevHref: page > 1 ? self({ ...keep, page: page - 1 }) : undefined,
            nextHref: page < pages ? self({ ...keep, page: page + 1 }) : undefined,
        };
    }
    let examples: null | { q: string; summary: string; groups: Array<{ label: string; rows: Array<{ title: string; file: string; note: string; pkg: string; href: string; status?: string; statusText?: string }> }> } = null;
    if (tab === "examples" && r.url) {
        // A profile: examples that claim it (in meta.profile of the resource or of a Bundle entry). A base resource
        // definition: every example of that type, claimed profile or not.
        const byProfile = r.derivation === "constraint";
        const hits = await ctx.fns.fhirStudio.examples({ project: opts.project, ...(byProfile ? { profile: String(r.url) } : { type: String(r.type) }), q: opts.q, limit: 500 });
        examples = {
            q: opts.q ?? "",
            summary: `${hits.total} example${hits.total === 1 ? "" : "s"} ${byProfile ? "claim this profile" : `of type ${r.type}`}${hits.total > 500 ? " · first 500" : ""}`,
            groups: ctx.fns.fhirStudio.examplesGroup({ project: opts.project, rows: hits.rows }),
        };
    }
    if (tab === "narrative") narrative = { status: r.text?.status ?? "", html: ctx.fns.rpc.cleanHtml({ html: String(r.text?.div ?? "").replace(/<img\b(?![^>]*\bsrc\s*=\s*["']?(?:https?:|data:image))[^>]*>/gi, "") }) };
    else if (tab === "json" || tab === "yaml") {
        const code = tab === "json" ? JSON.stringify(r, null, 2) : Bun.YAML.stringify(r, null, 2);
        source = { lang: tab, html: await ctx.fns.markdown.highlight({ code, lang: tab }) };
    }
    else if (rt === "StructureDefinition" && tab !== "usedby" && tab !== "examples") {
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
        // Values seen in the packages' example instances (fhir_studio.example_values) — for the drawer's "In examples" section.
        const exTop = r.kind === "resource" && r.type !== "Extension" ? await ctx.fns.fhirStudio.exampleTopValues(r.derivation === "constraint" ? { project: opts.project, profile: r.url } : { project: opts.project, rt: r.type }) : null;
        const exHref = (f: { package: string; file: string }) => ctx.fns.rpc.url({ fn: "fhirStudio.exampleView", params: { project: opts.project, package: f.package, file: f.file } });
        const exFor = (p: string) => {
            if (!exTop) return null;
            const keys = p.endsWith("[x]") ? Object.keys(exTop.paths).filter(k => k.startsWith(p.slice(0, -3)) && /^[A-Z][^.]*$/.test(k.slice(p.length - 3))) : [p];
            const vals = keys.flatMap(k => (exTop.paths[k] ?? []).map(v => ({ ...v, variant: k === p ? "" : k.split(".").pop()! })));
            vals.sort((a, b) => b.count - a.count);
            return { total: exTop.examples, rows: vals.slice(0, 5).map(v => ({ value: v.value, note: v.note, variant: v.variant, count: v.count, files: v.files.map(f => ({ label: f.file.replace(/\.json$/, ""), href: exHref(f) })) })) };
        };
        const valueOf = (e: any, prefix: string) => { const k = Object.keys(e).find(k => k.startsWith(prefix)); return k ? { kind: prefix === "fixed" ? "=" : "≈", v: e[k] } : null; };
        const fmt = (v: any) => typeof v === "object" ? (v.coding ? v.coding.map((c: any) => `${c.system ? tail(c.system) + "#" : ""}${c.code}`).join(", ") : v.system || v.code ? `${v.system ? tail(v.system) + "#" : ""}${v.code ?? ""}` : JSON.stringify(v)) : String(v);
        const rootType = r.type;
        const md = (s?: string) => s ? String((Bun as any).markdown.html(String(s).replace(/</g, "&lt;"))).replace(/href="(?!https?:|#|mailto:)/g, 'href="https://hl7.org/fhir/R4/').replace(/<a href=/g, '<a target="_blank" rel="noopener" href=') : "";
        const MAPS: Record<string, string> = { v2: "HL7 v2", rim: "RIM", w5: "FiveWs", cda: "CDA", workflow: "Workflow", loinc: "LOINC", snomed: "SNOMED CT", sct: "SNOMED CT", "sct-concept": "SNOMED CT concept", "sct-attr": "SNOMED CT attribute", "argonaut-dq-dstu2": "Argonaut DQ", "us-core": "US Core", ihe: "IHE", openehr: "openEHR", "quick": "QUICK", "qdm": "QDM", "dex": "DEX", "fivews": "FiveWs", "interface": "Interface", "objimpl": "Object impl", "iso11179": "ISO 11179", "servd": "ServD", "dicom": "DICOM", "ncpdp": "NCPDP", "x12": "X12", "udi": "UDI", "vcard": "vCard", "pdq": "PDQ", "orim": "ORIM" };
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
                    drawer: {
                        path: id, link: self({ tab, el: id }), open: opts.el === id,
                        origin: inDiff ? "defined or changed in this profile" : "inherited",
                        cardChange: e.base && (e.base.min !== e.min || e.base.max !== e.max) ? `${e.base.min}..${e.base.max} → ${e.min}..${e.max}` : "",
                        basePath: e.base && e.base.path !== e.path ? e.base.path : "",
                        short: e.short ?? "",
                        match: (() => {
                            const k = Object.keys(e).find(k => /^(pattern|fixed)[A-Z]/.test(k));
                            if (!k) return null;
                            const v = e[k];
                            const codings = v && typeof v === "object" && (v.coding || v.code) ? (v.coding ?? [v]).map((c: any) => ({ system: tail(c.system ?? ""), code: String(c.code ?? ""), display: c.display ?? "" })) : [];
                            return { kind: k.startsWith("fixed") ? "fixed" : "pattern", type: k.replace(/^(pattern|fixed)/, ""), codings, text: codings.length ? "" : typeof v === "object" ? JSON.stringify(v) : String(v) };
                        })(),
                        slicing: e.slicing ? {
                            discriminators: (e.slicing.discriminator ?? []).map((d: any) => ({ type: d.type ?? "", path: d.path ?? "" })),
                            rules: e.slicing.rules ?? "",
                            rulesText: e.slicing.rules === "closed" ? "Only the slices defined here are allowed" : e.slicing.rules === "openAtEnd" ? "Other items allowed, but only after the defined slices" : "Other items are allowed besides the defined slices",
                            ordered: !!e.slicing.ordered, description: e.slicing.description ?? "",
                        } : null,
                        sliceName: e.sliceName ?? "",
                        binding: e.binding ? {
                            strength: e.binding.strength ?? "",
                            strengthText: ({ required: "Value must come from this value set", extensible: "Use a code from this value set when one fits; others only if none does", preferred: "Recommended value set, not enforced", example: "Just an example of suitable codes" } as Record<string, string>)[e.binding.strength] ?? "",
                            label: e.binding.valueSet ? (vsTitles.get(e.binding.valueSet) ?? tail(e.binding.valueSet)) : "",
                            url: e.binding.valueSet ?? "",
                            href: e.binding.valueSet ? link(e.binding.valueSet) : undefined, description: e.binding.description ?? "",
                            // Additional bindings: R4 extension tools/additional-binding (or R5 binding.additional) — purpose + value set + documentation.
                            additional: [...(e.binding.extension ?? []).filter((x: any) => /additional-binding$/.test(String(x.url))).map((x: any) => {
                                const part = (k: string) => { const p = (x.extension ?? []).find((y: any) => y.url === k); if (!p) return ""; const v = Object.entries(p).find(([kk]) => kk.startsWith("value")); return v ? (typeof v[1] === "object" ? JSON.stringify(v[1]) : String(v[1])) : ""; };
                                return { purpose: part("purpose"), valueSet: part("valueSet"), documentation: part("documentation"), shortDoc: part("shortDoc"), any: part("any") === "true" };
                            }), ...((e.binding.additional ?? []) as any[]).map((a: any) => ({ purpose: String(a.purpose ?? ""), valueSet: String(a.valueSet ?? ""), documentation: String(a.documentation ?? ""), shortDoc: String(a.shortDoc ?? ""), any: !!a.any }))]
                                .map((a: any) => ({ ...a, label: a.valueSet ? (vsTitles.get(a.valueSet) ?? tail(a.valueSet)) : "", href: a.valueSet ? link(a.valueSet.split("|")[0]) : undefined,
                                    purposeText: ({ current: "Use these codes for new data", minimum: "Systems must support at least these codes", maximum: "Codes must come from this set", required: "Value must come from this value set", extensible: "Use a code from this set when one fits", preferred: "Recommended codes", candidate: "Proposed codes, not yet agreed", starter: "A starting set to adapt", ui: "Codes to offer in user interfaces", component: "Binding for one part of the code" } as Record<string, string>)[a.purpose] ?? "" })),
                        } : null,
                        definitionHtml: md(e.definition),
                        requirementsHtml: md(e.requirements),
                        commentHtml: md(e.comment),
                        aliases: e.alias ?? [],
                        missing: e.meaningWhenMissing ?? "",
                        maxLength: e.maxLength != null ? String(e.maxLength) : "",
                        modifierReason: e.isModifier && e.isModifierReason ? e.isModifierReason : "",
                        rules: (e.constraint ?? []).filter((c: any) => !["ele-1", "ext-1"].includes(c.key)).map((c: any) => ({ key: c.key, severity: c.severity ?? "", human: c.human ?? "", expression: c.expression ?? "" })),
                        extensions: (e.extension ?? []).map((x: any) => tail(x.url)),
                        mappings: (e.mapping ?? []).map((mm: any) => ({ label: MAPS[mm.identity] ?? mm.identity, map: String(mm.map ?? ""), empty: /^(n\/a|na)\b/i.test(String(mm.map ?? "").trim()) })),
                        inExamples: exFor(String(e.path)),
                        examples: (e.example ?? []).map((x: any) => { const k = Object.keys(x).find(k => k.startsWith("value")); return `${x.label ? x.label + ": " : ""}${k ? fmt(x[k]) : ""}`; }),
                    },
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
    } else if ((rt === "ValueSet" || rt === "CodeSystem") && tab !== "usedby" && tab !== "server") {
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
    let server: any = null;
    if (tab === "server") {
        const selfParams: Record<string, string> = Object.fromEntries(Object.entries({ project: opts.project, url: opts.url, version: opts.version, package: opts.package, tab: "server" }).filter(([, v]) => v)) as Record<string, string>;
        server = await ctx.fns.fhirStudio.txModel(rt === "ValueSet" ? { project: opts.project, url: r.url ?? url, q: opts.q, page: opts.page, view: "fhirStudio.resourceView", selfParams }
            : { project: opts.project, system: r.url ?? url, q: opts.q, page: opts.page, view: "fhirStudio.resourceView", selfParams });
    }
    const pkgHref = pkgId ? ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: pkgId } }) : undefined;
    const chain: Array<{ label: string; title: string; href?: string; current: boolean }> = [];
    if (rt === "StructureDefinition") {
        chain.push({ label: r.name ?? tail(r.url ?? r.id), title: r.url ?? "", current: true });
        let base: string | undefined = r.baseDefinition;
        const seen = new Set<string>([String(r.url ?? "")]);
        while (base && !seen.has(base.split("|")[0]!) && chain.length < 15) {
            seen.add(base.split("|")[0]!);
            const b: any = await m.resolve(base.split("|")[0]!, {}).catch(() => null);
            chain.unshift({ label: b?.name ?? tail(base), title: base, href: link(base), current: false });
            base = b?.baseDefinition;
        }
    }
    const groupTab = rt === "StructureDefinition" ? (r.type === "Extension" ? "extensions" : "profiles") : rt === "ValueSet" ? "valuesets" : rt === "CodeSystem" ? "codesystems" : rt === "SearchParameter" ? "searchparams" : "other";
    const model = {
        crumbs: [
            { label: "FHIR Studio" }, { label: opts.project, href: ctx.fns.rpc.url({ fn: "fhirStudio.installedView", params: { project: opts.project } }) },
            ...(pkgId ? [{ label: pkgId, href: pkgHref }, { label: rt, href: ctx.fns.rpc.url({ fn: "fhirStudio.packageView", params: { project: opts.project, package: pkgId, tab: groupTab } }) }] : [{ label: rt }]),
            { label: tail(r.url ?? r.id) },
        ],
        title: r.title ?? r.name ?? r.id,
        meta: `${rt}${rt === "StructureDefinition" ? ` · ${r.type === "Extension" ? "extension" : r.kind} · ${r.derivation ?? ""}` : ""} · ${r.url ?? ""}${r.version ? "|" + r.version : ""}`,
        search: { project: opts.project, placeholder: "Search canonicals…" },
        links: ctx.fns.fhirStudio.navLinks({ project: opts.project }),
        tab,
        tabs: tabIds.map(([id, label]) => ({ id: id!, label: label!, href: self({ tab: id }) })),
        chain, fields, elements, compose, codes, server, source, narrative, usedBy, examples,
        filter: { action: "/rpc/fhirStudio.resourceView", hidden: [{ name: "project", value: opts.project }, { name: "url", value: opts.url }, ...(opts.package ? [{ name: "package", value: opts.package }] : []), ...(opts.version ? [{ name: "version", value: opts.version }] : []), { name: "tab", value: tab }] },
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.resourceDraw(model);
}

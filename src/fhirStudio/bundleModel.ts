/**
 * Reads a FHIR Bundle and builds the model of fhirStudio.bundleView: resources, reference edges, timeline events,
 * clinical sections and an SVG graph layout (pure computation, no IO beyond reading the file)
 *
 * Source: opts.path (a JSON file, resolved against the workspace) or opts.bundle. Resources are keyed by fullUrl,
 * `Type/id` and `urn:uuid:id`; every Reference found anywhere in a resource becomes an edge (path + target).
 * Dates come from the first present field per type (effective*, period.start, onset*, authored*, occurrence*,
 * performed*, recordedDate, date, issued). The graph is laid out in columns by kind — Patient, Encounter, clinical
 * (Condition, AllergyIntolerance, CarePlan), orders/events, results — and rows by time.
 * @param opts.path Bundle JSON file
 * @param opts.bundle Bundle resource (instead of path)
 * @param opts.focus fullUrl of the selected resource
 * @returns { title, meta, resources, edges, events, sections, graph, focus }
 */
export default async function (ctx: Context, _session: Session | null, opts: { path?: string; bundle?: any; focus?: string }): Promise<any> {
    let bundle = opts.bundle, file = "";
    if (!bundle) {
        if (!opts.path) throw new Error("bundleModel: give path or bundle");
        file = String(await ctx.fns.workspace.resolve({ path: opts.path }));
        bundle = await Bun.file(file).json();
    }
    if (bundle?.resourceType !== "Bundle") throw new Error("bundleModel: not a Bundle");
    const entries: any[] = (bundle.entry ?? []).filter((e: any) => e?.resource?.resourceType);
    const key = (e: any, i: number) => e.fullUrl || `${e.resource.resourceType}/${e.resource.id ?? i}`;
    const byRef = new Map<string, string>();
    entries.forEach((e, i) => { const k = key(e, i), r = e.resource; byRef.set(k, k); if (r.id) { byRef.set(`${r.resourceType}/${r.id}`, k); byRef.set(`urn:uuid:${r.id}`, k); } });
    const cc = (c: any): string => !c ? "" : c.text || c.coding?.[0]?.display || c.coding?.[0]?.code || "";
    const qty = (q: any) => q ? `${q.value ?? ""}${q.unit && q.unit !== "{score}" ? " " + q.unit : ""}`.trim() : "";
    const human = (n: any) => !n ? "" : [n.prefix?.join(" "), n.given?.join(" "), n.family].filter(Boolean).join(" ") || n.text || "";
    const label = (r: any): string => {
        switch (r.resourceType) {
            case "Patient": case "Practitioner": case "RelatedPerson": return human(r.name?.[0]);
            case "Organization": case "Location": return r.name ?? "";
            case "Encounter": return cc(r.type?.[0]) || r.class?.display || "Encounter";
            case "Condition": case "Procedure": case "AllergyIntolerance": case "DiagnosticReport": return cc(r.code);
            case "Observation": {
                const v = r.valueQuantity ? qty(r.valueQuantity) : r.valueCodeableConcept ? cc(r.valueCodeableConcept) : r.valueString ?? (r.component ? r.component.map((c: any) => qty(c.valueQuantity)).filter(Boolean).join("/").replace(/ mm\[Hg\]/g, "") + (r.component[0]?.valueQuantity?.unit === "mm[Hg]" ? " mmHg" : "") : "");
                return `${cc(r.code)}${v ? ": " + v : ""}`;
            }
            case "MedicationRequest": case "MedicationStatement": return cc(r.medicationCodeableConcept) || "Medication";
            case "Immunization": return cc(r.vaccineCode);
            case "CarePlan": return r.title ?? cc(r.category?.[0]) ?? "Care plan";
            case "QuestionnaireResponse": return `Questionnaire response`;
            default: return r.title ?? r.name ?? cc(r.code) ?? r.id ?? r.resourceType;
        }
    };
    const dateOf = (r: any): string => {
        const v = r.effectiveDateTime ?? r.effectivePeriod?.start ?? r.period?.start ?? r.onsetDateTime ?? r.authoredOn ?? r.authored ?? r.occurrenceDateTime ?? r.performedDateTime ?? r.performedPeriod?.start ?? r.recordedDate ?? r.issued ?? r.date ?? "";
        return typeof v === "string" ? v : "";
    };
    const refsIn = (o: any, path: string, out: Array<{ path: string; ref: string }>) => {
        if (Array.isArray(o)) { o.forEach(x => refsIn(x, path, out)); return; }
        if (!o || typeof o !== "object") return;
        if (typeof o.reference === "string") out.push({ path, ref: o.reference });
        for (const [k, v] of Object.entries(o)) if (k !== "reference" && typeof v === "object") refsIn(v, path ? `${path}.${k}` : k, out);
    };
    const kindOf = (t: string) => t === "Patient" ? "patient" : t === "Encounter" ? "encounter" : ["Practitioner", "PractitionerRole", "Organization", "Location", "RelatedPerson", "Device"].includes(t) ? "actor"
        : ["Condition", "AllergyIntolerance", "CarePlan", "Goal", "FamilyMemberHistory"].includes(t) ? "problem"
        : ["Observation", "DiagnosticReport", "QuestionnaireResponse", "DocumentReference", "ImagingStudy"].includes(t) ? "result" : "event";
    const resources = entries.map((e, i) => {
        const r = e.resource, k = key(e, i), refs: Array<{ path: string; ref: string }> = [];
        refsIn(r, "", refs);
        return { key: k, type: r.resourceType, id: r.id ?? "", label: label(r) || r.resourceType, date: dateOf(r).slice(0, 10), kind: kindOf(r.resourceType), status: r.status ?? r.clinicalStatus?.coding?.[0]?.code ?? "", refs, json: r };
    });
    const edges: Array<{ from: string; to: string; path: string }> = [];
    for (const r of resources) for (const x of r.refs) { const to = byRef.get(x.ref); if (to && to !== r.key) edges.push({ from: r.key, to, path: x.path }); }
    // graph layout: columns by kind, rows sorted by date then label
    const cols = ["actor", "patient", "encounter", "problem", "event", "result"];
    const colX = (c: string) => 40 + cols.indexOf(c) * 230;
    const nodes: any[] = [];
    let maxY = 0;
    for (const c of cols) {
        const inCol = resources.filter(r => r.kind === c).sort((a, b) => (a.date || "9").localeCompare(b.date || "9") || a.type.localeCompare(b.type) || a.label.localeCompare(b.label));
        inCol.forEach((r, i) => { const y = 60 + i * 46; maxY = Math.max(maxY, y); nodes.push({ key: r.key, x: colX(c), y, w: 200, h: 34, type: r.type, label: r.label, date: r.date, kind: c }); });
    }
    const pos = new Map(nodes.map(n => [n.key, n]));
    const focus = opts.focus && pos.has(opts.focus) ? opts.focus : "";
    const near = new Set<string>(focus ? [focus, ...edges.filter(e => e.from === focus || e.to === focus).flatMap(e => [e.from, e.to])] : []);
    const graph = {
        width: colX("result") + 300, height: maxY + 70,
        columns: cols.map(c => ({ x: colX(c), label: ({ actor: "Who", patient: "Patient", encounter: "Encounters", problem: "Problems & plans", event: "Orders & events", result: "Results" } as Record<string, string>)[c]! })),
        nodes: nodes.map(n => ({ ...n, dim: !!focus && !near.has(n.key), on: n.key === focus })),
        edges: edges.filter(e => pos.has(e.from) && pos.has(e.to) && !(e.path === "subject" || e.path === "patient") || (focus && (e.from === focus || e.to === focus))).map(e => {
            const a = pos.get(e.from)!, b = pos.get(e.to)!;
            const ax = a.x < b.x ? a.x + a.w : a.x, bx = a.x < b.x ? b.x : b.x + b.w;
            const sameCol = a.x === b.x;
            const x1 = sameCol ? a.x + a.w : ax, x2 = sameCol ? b.x + b.w : bx, y1 = a.y + a.h / 2, y2 = b.y + b.h / 2;
            const bend = sameCol ? 60 : Math.max(40, Math.abs(x2 - x1) / 2);
            const d = sameCol ? `M${x1},${y1} C${x1 + bend},${y1} ${x2 + bend},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1 + (x2 > x1 ? bend : -bend)},${y1} ${x2 - (x2 > x1 ? bend : -bend)},${y2} ${x2},${y2}`;
            return { d, path: e.path, hot: !!focus && (e.from === focus || e.to === focus), dim: !!focus && !(e.from === focus || e.to === focus) };
        }),
        hiddenSubjectEdges: edges.filter(e => e.path === "subject" || e.path === "patient").length,
    };
    // timeline
    const dated = resources.filter(r => r.date && r.kind !== "actor" && r.type !== "Patient");
    const lanes = ["Encounter", "Condition", "MedicationRequest", "Observation", "Procedure", "Immunization", "QuestionnaireResponse", "DiagnosticReport", "CarePlan", "AllergyIntolerance"];
    const laneOf = (t: string) => lanes.includes(t) ? t : "Other";
    const usedLanes = [...lanes, "Other"].filter(l => dated.some(r => laneOf(r.type) === l));
    const times = dated.map(r => Date.parse(r.date));
    const t1 = times.length ? Math.max(...times) : 1;
    // window: from the first encounter (or 2 years before the last event) — older onsets sit at the left edge
    const encT = dated.filter(r => r.type === "Encounter").map(r => Date.parse(r.date));
    const t0 = times.length ? Math.max(Math.min(...times), (encT.length ? Math.min(...encT) : t1) - 120 * 86400000, t1 - 3 * 365 * 86400000) : 0;
    const span = Math.max(1, t1 - t0), W = 900;
    const tx = (d: string) => 150 + Math.max(0, (Date.parse(d) - t0) / span) * W;
    const years: Array<{ x: number; label: string }> = [];
    const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const step = span > 2 * 365 * 86400000 ? 6 : 3;
    if (dated.length) for (let y = new Date(t0).getUTCFullYear(); y <= new Date(t1).getUTCFullYear(); y++) for (let mo = 0; mo < 12; mo += step) { const t = Date.UTC(y, mo, 1); if (t >= t0 && t <= t1 + 86400000) years.push({ x: tx(new Date(t).toISOString()), label: mo === 0 ? String(y) : `${MON[mo]} ${y}` }); }
    // group same lane + same day, then label only where there is room
    const groups = new Map<string, any>();
    for (const r of dated) {
        const lane = laneOf(r.type), k = `${lane}|${r.date}`;
        const g = groups.get(k) ?? { key: r.key, keys: [] as string[], labels: [] as string[], date: r.date, type: r.type, kind: r.kind, lane };
        g.keys.push(r.key); g.labels.push(r.label); groups.set(k, g);
    }
    const evs = [...groups.values()].map(g => ({ ...g, x: tx(g.date), y: 40 + usedLanes.indexOf(g.lane) * 44, n: g.keys.length, early: Date.parse(g.date) < t0, on: g.keys.includes(focus) }))
        .sort((a, b) => a.y - b.y || a.x - b.x);
    let lastLane = -1, lastEnd = -1e9;
    for (const e of evs) {
        const text = e.n > 1 ? `${e.labels[0]} +${e.n - 1}` : e.labels[0];
        e.short = text.length > 22 ? text.slice(0, 21) + "…" : text;
        if (e.y !== lastLane) { lastLane = e.y; lastEnd = -1e9; }
        e.showLabel = e.x + 10 >= lastEnd + 8 && e.x + 10 + e.short.length * 5.6 <= 150 + W + 40;
        if (e.showLabel) lastEnd = e.x + 10 + e.short.length * 5.6;
        if (e.early) e.label = `${e.labels.join(", ")} (${e.date})`; else e.label = e.labels.join(", ");
    }
    const timeline = {
        width: W + 210, height: 56 + usedLanes.length * 44,
        before: dated.some(r => Date.parse(r.date) < t0) ? `earlier: ${dated.filter(r => Date.parse(r.date) < t0).map(r => r.date.slice(0, 4)).filter((v, i, a) => a.indexOf(v) === i).join(", ")}` : "",
        lanes: usedLanes.map((l, i) => ({ label: l === "MedicationRequest" ? "Medications" : l === "QuestionnaireResponse" ? "Questionnaires" : l === "DiagnosticReport" ? "Reports" : l === "AllergyIntolerance" ? "Allergies" : l === "CarePlan" ? "Care plans" : l + "s", y: 40 + i * 44 })),
        ticks: years,
        events: evs.map(e => ({ key: e.key, x: e.x, y: e.y, label: e.label, short: e.short, showLabel: e.showLabel, n: e.n, early: e.early, date: e.date, type: e.type, kind: e.kind, on: e.on })),
    };
    // trends: numeric observations by code
    const series = new Map<string, Array<{ date: string; v: number; key: string }>>();
    for (const r of resources) if (r.type === "Observation" && r.json.valueQuantity?.value !== undefined && r.date) {
        const name = cc(r.json.code); if (!series.has(name)) series.set(name, []);
        series.get(name)!.push({ date: r.date, v: Number(r.json.valueQuantity.value), key: r.key });
    }
    const trends = [...series.entries()].filter(([, s]) => s.length >= 2).map(([name, s]) => {
        s.sort((a, b) => a.date.localeCompare(b.date));
        const lo = Math.min(...s.map(p => p.v)), hi = Math.max(...s.map(p => p.v)), pad = (hi - lo) * 0.2 || 1;
        const unit = resources.find(r => r.key === s[0]!.key)!.json.valueQuantity.unit;
        return { name, unit: unit === "{score}" ? "" : unit, last: s.at(-1)!.v, first: s[0]!.v, points: s.map(p => ({ x: 10 + ((Date.parse(p.date) - Date.parse(s[0]!.date)) / Math.max(1, Date.parse(s.at(-1)!.date) - Date.parse(s[0]!.date))) * 220, y: 60 - ((p.v - lo + pad) / (hi - lo + 2 * pad)) * 50, v: p.v, date: p.date, key: p.key })) };
    });
    // clinical sections
    const pick = (t: string[]) => resources.filter(r => t.includes(r.type)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const sections = [
        { title: "Problems", rows: pick(["Condition"]).map(r => ({ key: r.key, main: r.label, sub: [r.status, r.date && `since ${r.date}`].filter(Boolean).join(" · ") })) },
        { title: "Allergies", rows: pick(["AllergyIntolerance"]).map(r => ({ key: r.key, main: r.label, sub: (r.json.reaction ?? []).flatMap((x: any) => x.manifestation ?? []).map(cc).join(", ") })) },
        { title: "Medications", rows: pick(["MedicationRequest", "MedicationStatement"]).map(r => ({ key: r.key, main: r.label, sub: [r.json.dosageInstruction?.[0]?.text, r.date && `since ${r.date}`].filter(Boolean).join(" · ") })) },
        { title: "Care plans", rows: pick(["CarePlan"]).map(r => ({ key: r.key, main: r.label, sub: (r.json.activity ?? []).map((a: any) => a.detail?.description).filter(Boolean).join(" · ") })) },
        { title: "Procedures & immunizations", rows: pick(["Procedure", "Immunization"]).map(r => ({ key: r.key, main: r.label, sub: r.date })) },
        { title: "Encounters", rows: pick(["Encounter"]).map(r => ({ key: r.key, main: r.label, sub: r.date })) },
    ].filter(s => s.rows.length);
    const patient = resources.find(r => r.type === "Patient");
    const p = patient?.json;
    const age = p?.birthDate ? Math.floor((Date.parse(bundle.timestamp ?? new Date().toISOString()) - Date.parse(p.birthDate)) / 31557600000) : null;
    const types = new Map<string, number>(); for (const r of resources) types.set(r.type, (types.get(r.type) ?? 0) + 1);
    return {
        file, title: patient ? patient.label : `Bundle ${bundle.id ?? ""}`.trim(),
        meta: [p?.gender, age !== null ? `${age} y` : "", p?.birthDate && `born ${p.birthDate}`, p?.identifier?.[0]?.value].filter(Boolean).join(" · "),
        bundleMeta: `Bundle · ${bundle.type ?? ""} · ${resources.length} resources · ${edges.length} references${bundle.timestamp ? " · " + String(bundle.timestamp).slice(0, 10) : ""}`,
        types: [...types.entries()].sort((a, b) => b[1] - a[1]).map(([type, n]) => ({ type, n })),
        resources: resources.map(({ json, refs, ...r }) => ({ ...r, refs: refs.length })),
        graph, timeline, trends, sections, focus,
        focused: focus ? (() => { const r = resources.find(x => x.key === focus)!; return {
            key: r.key, type: r.type, label: r.label, date: r.date, status: r.status, json: JSON.stringify(r.json, null, 2),
            out: edges.filter(e => e.from === focus).map(e => ({ path: e.path, key: e.to, label: resources.find(x => x.key === e.to)?.label ?? e.to, type: resources.find(x => x.key === e.to)?.type ?? "" })),
            in: edges.filter(e => e.to === focus).map(e => ({ path: e.path, key: e.from, label: resources.find(x => x.key === e.from)?.label ?? e.from, type: resources.find(x => x.key === e.from)?.type ?? "" })),
        }; })() : null,
    };
}

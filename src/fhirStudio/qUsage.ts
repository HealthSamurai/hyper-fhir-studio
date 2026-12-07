/**
 * Finds reuse links between Questionnaires of a project: every item.definition that points to another Questionnaire item
 *
 * Questionnaire-first modeling: a Library holds the clinical definitions, Modules and Scenarios copy items and keep
 * `item.definition = <source url>[|version]#<source linkId>` for traceability (no live inheritance — copies do not
 * follow library changes). Also counts sdc-questionnaire-subQuestionnaire module inclusions. Each edge is checked:
 * missing target Questionnaire, missing target item, type changed, required/repeats set in a Library item, version
 * mismatch. These are review hints, not a formal narrowing check.
 * @param opts.project Project name
 * @param opts.url Only edges from or to this Questionnaire url
 * @returns { edges: [{ fromUrl, fromTitle, fromRole, fromLinkId, fromType, toUrl, toVersion, toLinkId, toTitle, toRole, toType, issues }], issues }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url?: string }): Promise<{ edges: Array<{ fromUrl: string; fromTitle: string; fromRole: string; fromLinkId: string; fromType: string; toUrl: string; toVersion: string; toLinkId: string; toTitle: string; toRole: string; toType: string; kind: string; issues: string[] }>; issues: number }> {
    const drafts = await ctx.fns.fhirStudio.qDrafts({ project: opts.project });
    const byUrl = new Map<string, any>();
    for (const d of drafts) byUrl.set(d.url, d);
    const flat = (xs: any[], out: any[] = []) => { for (const i of xs ?? []) { out.push(i); flat(i.item, out); } return out; };
    const edges: any[] = [];
    const target = async (url: string) => {
        if (byUrl.has(url)) return byUrl.get(url);
        const g = await ctx.fns.fhirStudio.qGet({ project: opts.project, url }).catch(() => null);
        const t = g ? { url, title: g.questionnaire.title ?? g.questionnaire.name ?? url, role: g.role, version: g.questionnaire.version ?? "", questionnaire: g.questionnaire } : null;
        byUrl.set(url, t); return t;
    };
    for (const d of drafts) {
        for (const it of flat(d.questionnaire.item)) {
            const sub = (it.extension ?? []).find((e: any) => e.url === "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-subQuestionnaire");
            const refs: Array<{ kind: string; ref: string }> = [];
            if (typeof it.definition === "string" && it.definition.includes("#")) refs.push({ kind: "definition", ref: it.definition });
            if (sub?.valueCanonical) refs.push({ kind: "subQuestionnaire", ref: sub.valueCanonical });
            for (const { kind, ref } of refs) {
                const [base, linkId = ""] = ref.split("#");
                const [url, version = ""] = base!.split("|");
                const t = await target(url!);
                if (!t && !/Questionnaire\//.test(url!)) continue; // a StructureDefinition#path definition, not Questionnaire reuse
                const ti = t && linkId ? flat(t.questionnaire.item).find((x: any) => x.linkId === linkId) : null;
                const issues: string[] = [];
                if (!t) issues.push("target Questionnaire not found");
                else if (kind === "definition" && !ti) issues.push(`no item ${linkId} in target`);
                if (t && version && t.version && version !== t.version) issues.push(`version ${version} ≠ target ${t.version}`);
                if (ti && it.type !== ti.type && !(kind === "subQuestionnaire")) issues.push(`type ${ti.type} → ${it.type}`);
                if (ti && t.role === "Library" && (ti.required !== undefined || ti.repeats !== undefined)) issues.push("library item sets required/repeats");
                edges.push({ fromUrl: d.url, fromTitle: d.title, fromRole: d.role, fromLinkId: it.linkId, fromType: it.type, toUrl: url, toVersion: version, toLinkId: linkId,
                    toTitle: t?.title ?? url, toRole: t?.role ?? "", toType: ti?.type ?? "", kind, issues });
            }
        }
    }
    const pick = opts.url ? edges.filter(e => e.fromUrl === opts.url || e.toUrl === opts.url) : edges;
    return { edges: pick, issues: pick.reduce((n, e) => n + e.issues.length, 0) };
}

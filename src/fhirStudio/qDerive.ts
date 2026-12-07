/**
 * Copies chosen items of a Library (or Module) into a Scenario/Module draft, keeping traceability
 *
 * Each copied item gets `item.definition = <source url>[|version]#<source linkId>` (children of a copied group point
 * to their own source items) and keeps its extensions (ART-DECOR source, …). Per item, required/repeats set here
 * replace what the source had — a Library leaves them unspecified, the scenario decides. With opts.into the items are
 * appended to that existing draft (optionally under opts.parent); otherwise a new draft is created (opts.id, title,
 * role — default Scenario). Items copied twice get a linkId suffix (-2, -3 …) so linkIds stay unique.
 * @param opts.project Project name
 * @param opts.from Source Questionnaire canonical
 * @param opts.items Items to copy: [{ linkId, required?, repeats? }]
 * @param opts.into Existing draft canonical to append to
 * @param opts.parent Group linkId inside opts.into to append under
 * @param opts.id New draft id (when not into)
 * @param opts.title New draft title
 * @param opts.role New draft role: Scenario (default) or Module
 * @param opts.expectedHash Hash of opts.into as read (stale check)
 * @returns { url, hash, copied: string[] }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; from: string; items: Array<{ linkId: string; required?: boolean | null; repeats?: boolean | null }>; into?: string; parent?: string; id?: string; title?: string; role?: string; expectedHash?: string }): Promise<{ url: string; hash: string; copied: string[] }> {
    const src = await ctx.fns.fhirStudio.qGet({ project: opts.project, url: opts.from });
    if (!src) throw new Error(`qDerive: source not found: ${opts.from}`);
    const S = src.questionnaire;
    const ref = `${S.url}${S.version ? "|" + S.version : ""}`;
    const flat = (xs: any[], out: any[] = []) => { for (const i of xs ?? []) { out.push(i); flat(i.item, out); } return out; };
    const srcItems = new Map(flat(S.item).map((i: any) => [i.linkId, i]));
    let target: any, hash: string | undefined;
    if (opts.into) {
        const t = await ctx.fns.fhirStudio.qGet({ project: opts.project, url: opts.into });
        if (!t || t.source !== "draft") throw new Error(`qDerive: ${opts.into} is not a project draft`);
        target = structuredClone(t.questionnaire); hash = opts.expectedHash ?? t.hash;
    } else {
        const c = await ctx.fns.fhirStudio.qCreate({ project: opts.project, role: opts.role === "Module" ? "Module" : "Scenario", id: String(opts.id ?? ""), title: opts.title ?? String(opts.id ?? ""), description: `Uses definitions from ${S.title ?? S.url}.` });
        const t = await ctx.fns.fhirStudio.qGet({ project: opts.project, url: c.url });
        target = structuredClone(t!.questionnaire); hash = c.hash;
    }
    const used = new Set(flat(target.item).map((i: any) => i.linkId));
    const fresh = (id: string) => { let n = 1, x = id; while (used.has(x)) x = `${id}-${++n}`; used.add(x); return x; };
    const copy = (it: any): any => {
        const { item, ...rest } = structuredClone(it);
        const out: any = { ...rest, linkId: fresh(it.linkId), definition: `${ref}#${it.linkId}` };
        if (src.role === "Library") { delete out.required; delete out.repeats; }
        if (item?.length) out.item = item.map(copy);
        return out;
    };
    const copied: any[] = [];
    for (const pick of opts.items ?? []) {
        const it = srcItems.get(pick.linkId);
        if (!it) throw new Error(`qDerive: no item ${pick.linkId} in source`);
        const c = copy(it);
        if (pick.required === true) c.required = true; else if (pick.required === false) c.required = false;
        if (pick.repeats === true) c.repeats = true; else if (pick.repeats === false) c.repeats = false;
        copied.push(c);
    }
    target.item ??= [];
    if (opts.parent) {
        const g = flat(target.item).find((i: any) => i.linkId === opts.parent);
        if (!g) throw new Error(`qDerive: no group ${opts.parent} in target`);
        (g.item ??= []).push(...copied);
    } else target.item.push(...copied);
    const saved = await ctx.fns.fhirStudio.qSave({ project: opts.project, questionnaire: target, expectedHash: hash });
    return { url: target.url, hash: saved.hash, copied: copied.map(c => c.linkId) };
}

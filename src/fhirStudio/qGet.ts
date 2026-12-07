/**
 * Resolves a Questionnaire by canonical: the project's drafts first, then installed packages
 * @param opts.project Project name
 * @param opts.url Canonical url (|version honoured for drafts and packages)
 * @returns { questionnaire, role, source: "draft" | "package", hash?, file?, package? } or null when not found
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; url: string }): Promise<null | { questionnaire: any; role: string; source: "draft" | "package"; hash?: string; file?: string; package?: string }> {
    const [url, version] = opts.url.split("#")[0]!.split("|");
    const d = (await ctx.fns.fhirStudio.qDrafts({ project: opts.project })).find(x => x.url === url && (!version || x.version === version));
    if (d) return { questionnaire: d.questionnaire, role: d.role, source: "draft", hash: d.hash, file: d.file };
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const entry: any = await m.resolveEntry(url!, { version }).catch(() => null);
    const q: any = entry ? await m.resolve(url!, { version }).catch(() => null) : null;
    if (!q || q.resourceType !== "Questionnaire") return null;
    return { questionnaire: q, role: ctx.fns.fhirStudio.qRole({ questionnaire: q }), source: "package", package: entry?.package ? `${entry.package.name}@${entry.package.version}` : "" };
}

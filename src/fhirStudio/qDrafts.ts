/**
 * Lists the project's own Questionnaire drafts (authoring store, separate from installed IG packages)
 *
 * Drafts are files `<project dir>/questionnaires/<id>.json`, one Questionnaire each; installed package resources are
 * never written. Each row carries the sha256 of the file text — pass it back as expectedHash to fhirStudio.qSave.
 * @param opts.project Project name
 * @returns [{ file, id, url, version, title, role, hash, items }] sorted by role (Library, Module, Scenario, Form) then title
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<Array<{ file: string; id: string; url: string; version: string; title: string; role: string; hash: string; items: number; questionnaire: any }>> {
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const dir = `${p.dir}/questionnaires`;
    const { readdir } = await import("node:fs/promises");
    const files = (await readdir(dir).catch(() => [] as string[])).filter(f => f.endsWith(".json")).sort();
    const order = ["Library", "Module", "Scenario", "Form"];
    const count = (xs: any[]): number => (xs ?? []).reduce((n, i) => n + 1 + count(i.item), 0);
    const rows = [];
    for (const f of files) {
        const text = await Bun.file(`${dir}/${f}`).text();
        let q: any; try { q = JSON.parse(text); } catch { continue; }
        if (q?.resourceType !== "Questionnaire") continue;
        rows.push({ file: `${dir}/${f}`, id: String(q.id ?? f.replace(/\.json$/, "")), url: String(q.url ?? ""), version: String(q.version ?? ""), title: String(q.title ?? q.name ?? q.id ?? f),
            role: ctx.fns.fhirStudio.qRole({ questionnaire: q }), hash: new Bun.CryptoHasher("sha256").update(text).digest("hex"), items: count(q.item), questionnaire: q });
    }
    return rows.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || a.title.localeCompare(b.title));
}

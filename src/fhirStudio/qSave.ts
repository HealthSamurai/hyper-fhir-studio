/**
 * Saves a Questionnaire draft into the project (create or replace), with an optimistic hash check
 *
 * Writes `<project dir>/questionnaires/<id>.json` atomically (temp file + rename), pretty JSON. The whole resource is
 * written as given — unknown fields and extensions are kept. Replacing an existing draft needs expectedHash equal to
 * the current file's sha256 (from qDrafts / qGet), otherwise it throws "stale"; creating needs the file to be absent.
 * Requires resourceType Questionnaire, an id of [A-Za-z0-9-.]{1,64} and a url.
 * @param opts.project Project name
 * @param opts.questionnaire Questionnaire resource
 * @param opts.expectedHash sha256 of the draft being replaced; omit to create
 * @returns { file, hash, role, created }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; questionnaire: any; expectedHash?: string }): Promise<{ file: string; hash: string; role: string; created: boolean }> {
    const q = opts.questionnaire;
    if (q?.resourceType !== "Questionnaire") throw new Error("qSave: resourceType must be Questionnaire");
    if (!/^[A-Za-z0-9\-.]{1,64}$/.test(String(q.id ?? ""))) throw new Error("qSave: id must match [A-Za-z0-9-.]{1,64}");
    if (!q.url) throw new Error("qSave: url is required");
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const { mkdir, rename } = await import("node:fs/promises");
    const dir = `${p.dir}/questionnaires`, file = `${dir}/${q.id}.json`;
    await mkdir(dir, { recursive: true });
    const cur = Bun.file(file), exists = await cur.exists();
    if (exists) {
        const h = new Bun.CryptoHasher("sha256").update(await cur.text()).digest("hex");
        if (opts.expectedHash !== h) throw new Error(`qSave: stale — ${q.id} changed since it was read (expectedHash does not match)`);
    } else if (opts.expectedHash) throw new Error(`qSave: stale — ${q.id} no longer exists`);
    const other = (await ctx.fns.fhirStudio.qDrafts({ project: opts.project })).find(d => d.url === q.url && (d.version || "") === (q.version || "") && d.id !== q.id);
    if (other) throw new Error(`qSave: ${q.url} is already used by draft ${other.id}`);
    const text = JSON.stringify(q, null, 2) + "\n";
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await Bun.write(tmp, text);
    await rename(tmp, file);
    try { ctx.fns.procs.events.refresh({ topic: "fhirStudio" }); } catch { /* no live listeners */ }
    return { file, hash: new Bun.CryptoHasher("sha256").update(text).digest("hex"), role: ctx.fns.fhirStudio.qRole({ questionnaire: q }), created: !exists };
}

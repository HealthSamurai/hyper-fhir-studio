/**
 * Stores a QuestionnaireResponse of a project draft or package Questionnaire under `<project dir>/responses/`
 *
 * File `<questionnaire id>-<UTC timestamp>.json`; the response gets an id from the file name and authored = now.
 * Test data for previews only — never patient data.
 * @param opts.project Project name
 * @param opts.response QuestionnaireResponse resource
 * @returns { file, id }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; response: any }): Promise<{ file: string; id: string }> {
    const r = opts.response;
    if (r?.resourceType !== "QuestionnaireResponse") throw new Error("qSaveResponse: resourceType must be QuestionnaireResponse");
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const qid = String(r.questionnaire ?? "q").split("|")[0]!.split("/").pop()!.replace(/[^A-Za-z0-9.-]/g, "") || "q";
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..*$/, "");
    const id = `${qid}-${stamp}`.slice(0, 64);
    const { mkdir } = await import("node:fs/promises");
    await mkdir(`${p.dir}/responses`, { recursive: true });
    const file = `${p.dir}/responses/${id}.json`;
    await Bun.write(file, JSON.stringify({ ...r, id, authored: new Date().toISOString() }, null, 2) + "\n");
    return { file, id };
}

/**
 * Copies the vaccination teaching example (Library → administration Module → two Scenarios) into a project's drafts
 *
 * Educational subset of the ART-DECOR demo7 Vaccination dataset, from fhir4clinician examples/vaccination: a library
 * of four definitions (person, vaccine, date, dose) with ArtDecorDefinitionSource links, a module reusing three, and
 * two scenarios over the same catalogue — one administration vs a repeating history. Existing drafts with the same id
 * are left untouched.
 * @param opts.project Project name
 * @returns { written: string[], skipped: string[] }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string }): Promise<{ written: string[]; skipped: string[] }> {
    const { dirname, join } = await import("node:path");
    const meta: any = await ctx.fns.procs.dev.where({ name: "fhirStudio.qExample" });
    const dir = join(dirname(String(meta.abs)), "../../examples/vaccination");
    const names = ["vaccination-library", "vaccination-administration", "vaccination-single", "vaccination-history"];
    const have = new Set((await ctx.fns.fhirStudio.qDrafts({ project: opts.project })).map(d => d.id));
    const written: string[] = [], skipped: string[] = [];
    for (const n of names) {
        const q = await Bun.file(`${dir}/${n}.questionnaire.json`).json();
        if (have.has(q.id)) { skipped.push(q.id); continue; }
        await ctx.fns.fhirStudio.qSave({ project: opts.project, questionnaire: q });
        written.push(q.id);
    }
    return { written, skipped };
}

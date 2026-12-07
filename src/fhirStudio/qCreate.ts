/**
 * Creates an empty Questionnaire draft with the markers of its role (Library, Module, Scenario or Form)
 *
 * Library: meta.profile sdc-questionnaire-modular-library + useContext workflow = question-library. Module:
 * meta.profile sdc-questionnaire-modular + extension assemble-expectation = assemble-child. Scenario: the local
 * questionnaire-scenario extension. Form: no marker. Default url `https://fhir-studio.local/<project>/Questionnaire/<id>`.
 * Refuses an id or url that a draft already uses.
 * @param opts.project Project name
 * @param opts.role Library, Module, Scenario or Form
 * @param opts.id Resource id, [A-Za-z0-9-.]{1,64}
 * @param opts.title Title
 * @param opts.url Canonical url; defaults from project and id
 * @param opts.description Description
 * @returns { url, file, hash, role }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; role: string; id: string; title: string; url?: string; description?: string }): Promise<{ url: string; file: string; hash: string; role: string }> {
    const role = ["Library", "Module", "Scenario", "Form"].includes(opts.role) ? opts.role : "Form";
    const id = String(opts.id ?? "").trim();
    const url = (opts.url || `https://fhir-studio.local/${encodeURIComponent(opts.project)}/Questionnaire/${id}`).trim();
    const drafts = await ctx.fns.fhirStudio.qDrafts({ project: opts.project });
    if (drafts.some(d => d.id === id)) throw new Error(`qCreate: draft ${id} already exists`);
    if (drafts.some(d => d.url === url)) throw new Error(`qCreate: url ${url} already used`);
    const q: any = { resourceType: "Questionnaire", id, url, version: "0.1.0", name: id.replace(/[^A-Za-z0-9]+(.)?/g, (_m, c) => c ? c.toUpperCase() : "").replace(/^./, c => c.toUpperCase()), title: opts.title || id, status: "draft", ...(opts.description ? { description: opts.description } : {}), item: [] };
    if (role === "Library") {
        q.meta = { profile: ["http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-modular-library"] };
        q.useContext = [{ code: { system: "http://terminology.hl7.org/CodeSystem/usage-context-type", code: "workflow" }, valueCodeableConcept: { coding: [{ system: "http://hl7.org/fhir/uv/sdc/CodeSystem/temp", code: "question-library" }] } }];
    } else if (role === "Module") {
        q.meta = { profile: ["http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-modular"] };
        q.extension = [{ url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-assemble-expectation", valueCode: "assemble-child" }];
    } else if (role === "Scenario") {
        q.extension = [{ url: "https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario", valueCode: "scenario" }];
    }
    const r = await ctx.fns.fhirStudio.qSave({ project: opts.project, questionnaire: q });
    return { url, file: r.file, hash: r.hash, role: r.role };
}

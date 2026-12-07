/**
 * Classifies a Questionnaire by its role in Questionnaire-first modeling: Library, Module, Scenario or Form
 *
 * The one place the role is decided (ported from fhir4clinician renderQuestionnaire mode "role"); first match wins:
 * Library — meta.profile sdc-questionnaire-modular-library (|version allowed) or useContext workflow = question-library;
 * Module — extension sdc-questionnaire-assemble-expectation = assemble-child;
 * Scenario — extension https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario = scenario (a local
 * convention, not a published standard); Form — anything else. Titles and ids are never role signals.
 * @param opts.questionnaire Questionnaire resource
 * @returns "Library" | "Module" | "Scenario" | "Form"
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any }): "Library" | "Module" | "Scenario" | "Form" {
    const q = opts.questionnaire ?? {};
    const LIB = "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-modular-library";
    if ((q.meta?.profile ?? []).some((p: unknown) => typeof p === "string" && p.split("|")[0] === LIB)) return "Library";
    if ((q.useContext ?? []).some((u: any) => u?.code?.system === "http://terminology.hl7.org/CodeSystem/usage-context-type" && u?.code?.code === "workflow"
        && (u?.valueCodeableConcept?.coding ?? []).some((c: any) => c?.system === "http://hl7.org/fhir/uv/sdc/CodeSystem/temp" && c?.code === "question-library"))) return "Library";
    const ext = (url: string, code: string) => (q.extension ?? []).some((e: any) => e?.url === url && e?.valueCode === code);
    if (ext("http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-assemble-expectation", "assemble-child")) return "Module";
    if (ext("https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario", "scenario")) return "Scenario";
    return "Form";
}

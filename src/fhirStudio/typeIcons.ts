/**
 * Lucide icon names for FHIR canonical resource types
 *
 * One map shared by the pages and the design board: resource type → Lucide icon name. Types missing here fall back
 * to `fallback`.
 */
export default function (_ctx: Context, _session: Session | null, _opts?: {}): { icons: Record<string, string>; fallback: string } {
    return {
        icons: {
            StructureDefinition: "layers", ValueSet: "list-checks", CodeSystem: "book-open", ConceptMap: "git-compare-arrows",
            NamingSystem: "tag", SearchParameter: "search", OperationDefinition: "workflow", CapabilityStatement: "shield-check",
            CompartmentDefinition: "boxes", ImplementationGuide: "book-marked", StructureMap: "arrow-right-left", GraphDefinition: "network",
            MessageDefinition: "message-square", Questionnaire: "clipboard-list", Library: "file-code", Measure: "gauge",
            PlanDefinition: "list-tree", ActivityDefinition: "activity", TerminologyCapabilities: "book-check", ExampleScenario: "clapperboard",
            TestScript: "flask-conical", Bundle: "package",
        },
        fallback: "file-text",
    };
}

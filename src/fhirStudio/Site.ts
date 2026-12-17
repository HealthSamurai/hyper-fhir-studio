/** A parsed site: pages, the dataset tree, scenario usage and link backlinks. */
export type Site = {
    title: string;
    /** Canonical base for generated FHIR resources. */
    canonical: string;
    pages: types.fhirStudio.SitePage[];
    byPath: Record<string, types.fhirStudio.SitePage>;
    /** Concept key → page (groups and items). The dataset root is key "". */
    concepts: Record<string, types.fhirStudio.SitePage>;
    /** Concept key → child keys in display order. */
    children: Record<string, string[]>;
    /** Concept key → scenarios that use it, with the rule line. */
    usedIn: Record<string, Array<{ scenario: string; rule: string }>>;
    /** Page path → pages that link to it. */
    linkedFrom: Record<string, string[]>;
};

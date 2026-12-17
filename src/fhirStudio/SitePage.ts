/** One Markdown page of a FHIR Studio site project: typed by its folder (or `type:`), YAML facts on top, Markdown body. */
export type SitePage = {
    /** Path inside the site folder, e.g. `concepts/holder/index.md`. */
    path: string;
    /** project | dataset | group | concept | scenarios | scenario | page */
    type: string;
    /** Concept key (`holder/name/family-name`), scenario slug, or the path for other pages. */
    key: string;
    title: string;
    yaml: Record<string, any>;
    /** Markdown body without the front-matter. */
    body: string;
    /** Text before the first `##` heading. */
    lead: string;
    /** `## Heading` → section Markdown. */
    sections: Record<string, string>;
    /** Site paths this page links to (Markdown links to .md files, resolved). */
    links: string[];
};

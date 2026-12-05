/** Header of every fhir-studio page: title, quiet meta line and section links (already built hrefs). */
export type Nav = { title: string; meta: string; tabs: Array<{ id: string; label: string; href: string; active: boolean }>; search?: { project: string; package?: string; placeholder: string } };

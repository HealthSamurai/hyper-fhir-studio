/**
 * Groups example search rows (fhirStudio.examples) by resource type into the list model of fhirStudio.examplesListDraw
 *
 * Bundles last, other types alphabetically; each row gets its exampleView link and a note (Bundle: entry count and the
 * types inside; otherwise the claimed profiles' last url segments) and its check status (valid / N errors, empty until
 * fhirStudio.checkExamples ran).
 * @param opts.project Project name (for links)
 * @param opts.rows Rows from fhirStudio.examples
 */
export default function (ctx: Context, _session: Session | null, opts: { project: string; rows: Array<{ package: string; file: string; resourceType: string; id: string; title: string; profiles: string[]; types: string[]; entries: number; errors?: number | null; warnings?: number | null }> }): Array<{ label: string; rows: Array<{ title: string; file: string; note: string; pkg: string; href: string; status: "" | "valid" | "errors"; statusText: string }> }> {
    const by = new Map<string, Array<{ title: string; file: string; note: string; pkg: string; href: string; status: "" | "valid" | "errors"; statusText: string }>>();
    for (const x of opts.rows) {
        const list = by.get(x.resourceType) ?? [];
        list.push({
            title: x.title || x.id || x.file, file: x.file, pkg: x.package,
            status: x.errors === null || x.errors === undefined ? "" : x.errors ? "errors" : "valid",
            statusText: x.errors === null || x.errors === undefined ? "" : x.errors ? `${x.errors} error${x.errors === 1 ? "" : "s"}` : "valid",
            note: x.resourceType === "Bundle" ? `${x.entries} entries · ${x.types.join(", ")}` : x.profiles.map(p => p.split("/").pop()).join(", "),
            href: ctx.fns.rpc.url({ fn: "fhirStudio.exampleView", params: { project: opts.project, package: x.package, file: x.file } }),
        });
        by.set(x.resourceType, list);
    }
    return [...by.entries()].sort(([a], [b]) => (a === "Bundle" ? 1 : 0) - (b === "Bundle" ? 1 : 0) || a.localeCompare(b)).map(([label, rows]) => ({ label, rows }));
}

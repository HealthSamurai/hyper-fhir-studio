/**
 * Side drawer of the example tree: the element definition behind one field (from the profile or the base definition)
 *
 * Loaded by htmx into the example page's drawer when a field name is clicked (fhirStudio.exampleDraw).
 * Finds the element with fhirStudio.exampleElement and draws it with fhirStudio.exampleElementDraw; close: true
 * returns an empty fragment (closes the drawer).
 * @view
 * @param opts.project Project name
 * @param opts.rt Resource type of the enclosing resource
 * @param opts.path Element path without indexes, e.g. Claim.item.servicedDate
 * @param opts.profile Profile the resource claims
 * @param opts.ext Extension url when the field is an extension
 * @param opts.package Package of the example (name@version), to read slice discriminator values
 * @param opts.file Example file
 * @param opts.ip Instance path of the field with indexes (entry.0.resource.identifier.1.value)
 * @param opts.name Field name as shown in the tree
 * @param opts.close Return nothing (closes the drawer)
 * @param opts.onlyModel Return the model instead of HTML
 */
export default async function (ctx: Context, _session: Session | null, opts: { project?: string; rt?: string; path?: string; profile?: string; ext?: string; package?: string; file?: string; ip?: string; name?: string; close?: boolean; onlyModel?: boolean }): Promise<any> {
    if (opts.close || !opts.project || !opts.rt || !opts.path) return "";
    const inst = opts.package && opts.file && opts.ip ? (await ctx.fns.fhirStudio.example({ package: opts.package, file: opts.file }))?.resource : undefined;
    const e = await ctx.fns.fhirStudio.exampleElement({ project: opts.project, rt: opts.rt, path: opts.path, profile: opts.profile, ext: opts.ext, instance: inst, ip: opts.ip });
    const md = (s: string) => s ? String((Bun as any).markdown.html(s.replace(/</g, "&lt;"))).replace(/href="(?!https?:|#|mailto:)/g, 'href="https://hl7.org/fhir/R4/').replace(/<a href=/g, '<a target="_blank" rel="noopener" href=') : "";
    const model = {
        name: opts.name ?? opts.path.split(".").pop()!,
        path: opts.path,
        closeHref: ctx.fns.rpc.url({ fn: "fhirStudio.exampleElementView", params: { close: true } }),
        found: e ? {
            id: e.id, via: e.via, slices: e.slices, sdName: e.sdName, sdHref: e.sdHref, short: e.short, card: e.card, types: e.types,
            flags: [e.mustSupport ? "Must support" : "", e.modifier ? "Modifier" : ""].filter(Boolean),
            binding: e.binding ? { strength: e.binding.strength, label: e.binding.valueSet.split("|")[0]!.split("/").pop()!, href: e.binding.href } : null,
            definitionHtml: e.definition && e.definition !== e.short ? md(e.definition) : "", commentHtml: md(e.comment), requirementsHtml: md(e.requirements),
        } : null,
    };
    return opts.onlyModel ? model : ctx.fns.fhirStudio.exampleElementDraw(model);
}

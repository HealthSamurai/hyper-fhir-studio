/**
 * Finds the element definition behind one field of an example instance
 *
 * Looks the path up in the snapshot of the claimed profile, else of the base resource definition; a choice key
 * (servicedDate) matches its [x] element (serviced[x]). A path that goes deeper than the definition (into a datatype,
 * e.g. Claim.total.value) continues in that datatype's StructureDefinition. An extension field (ext) is described by its
 * extension definition (root element and value[x]). Returns null when nothing matches.
 * @param opts.project Project name
 * @param opts.rt Resource type of the enclosing resource
 * @param opts.path Element path without indexes, e.g. Claim.item.servicedDate
 * @param opts.profile Profile canonical the resource claims (meta.profile[0])
 * @param opts.ext Extension url, when the field is an extension
 * @param opts.instance The whole example (as stored in fhir_studio.examples.resource), to read slice discriminator values
 * @param opts.ip Instance path of the field inside instance, with array indexes (entry.0.resource.item.0.extension.1)
 *
 * Slices: with instance + ip, every sliced element on the way (identifier, extension, coding, category…) is matched
 * to the slice whose discriminator agrees with the instance value — value/pattern discriminators compare the slice's
 * fixed[x]/pattern[x] (at the discriminator path, or on the slice itself for $this; a pattern matches when the value
 * contains it), an extension url is taken from the slice's url fixedUri or its type profile. type/profile discriminators
 * are not evaluated. The matched slice names are returned in slices; the element comes from inside the slice.
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; rt: string; path: string; profile?: string; ext?: string; instance?: any; ip?: string }): Promise<null | {
    id: string; sdUrl: string; sdName: string; sdHref: string; short: string; definition: string; comment: string; requirements: string;
    card: string; types: string[]; binding: null | { strength: string; valueSet: string; href?: string }; mustSupport: boolean; modifier: boolean; via: string; slices: string[];
}> {
    const m: any = await ctx.fns.fhirStudio.store({ project: opts.project });
    const get = async (url?: string) => url ? await m.resolve(url.split("|")[0]!, {}).catch(() => null) : null;
    const pick = (sd: any, e: any, via: string) => {
        const root = sd.snapshot?.element?.[0];
        const valueEl = opts.ext ? (sd.snapshot?.element ?? []).find((x: any) => x.path === "Extension.value[x]" && x.max !== "0") : null;
        const types = (valueEl ?? e).type?.map((t: any) => t.code + (t.profile?.length ? `(${t.profile.map((p: string) => p.split("|")[0]!.split("/").pop()).join(", ")})` : "")
            + (t.targetProfile?.length ? `(${t.targetProfile.map((p: string) => p.split("|")[0]!.split("/").pop()).join(" | ")})` : "")) ?? [];
        const b = (valueEl ?? e).binding;
        return {
            id: String(e.id ?? e.path), sdUrl: String(sd.url ?? ""), sdName: String(sd.title ?? sd.name ?? sd.id ?? ""),
            sdHref: ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: sd.url, el: e.id ?? e.path } }),
            short: String(e.short ?? root?.short ?? ""), definition: String(e.definition ?? ""), comment: String(e.comment ?? ""), requirements: String(e.requirements ?? ""),
            card: `${e.min ?? 0}..${e.max ?? "*"}`, types,
            binding: b?.valueSet ? { strength: String(b.strength ?? ""), valueSet: String(b.valueSet), href: ctx.fns.rpc.url({ fn: "fhirStudio.resourceView", params: { project: opts.project, url: String(b.valueSet).split("|")[0] } }) } : null,
            mustSupport: !!e.mustSupport, modifier: !!e.isModifier, via, slices: [] as string[],
        };
    };
    const prof = await get(opts.profile);
    const sliced = prof && opts.instance && opts.ip ? ctx.fns.fhirStudio.exampleSlice({ sd: prof, path: opts.path, instance: opts.instance, ip: opts.ip }) : null;
    if (opts.ext) {
        const sd = await get(opts.ext);
        const root = sd?.snapshot?.element?.[0];
        if (sd && root) return { ...pick(sd, root, "extension definition"), slices: sliced?.slices ?? [] };
    }
    // Match one path inside one StructureDefinition: exact, or a choice key against its [x] element.
    const find = (sd: any, path: string) => {
        const els: any[] = sd?.snapshot?.element ?? [];
        return els.find(e => e.path === path && !e.sliceName) ?? els.find(e => String(e.path).endsWith("[x]") && !e.sliceName
            && path.startsWith(String(e.path).slice(0, -3)) && path.slice(String(e.path).length - 3).split(".").length === 1
            && /^[A-Z]/.test(path.slice(String(e.path).length - 3)));
    };
    const tryIn = async (sd: any, path: string, via: string, hops: number): Promise<any> => {
        if (!sd) return null;
        const hit = find(sd, path);
        if (hit) return pick(sd, hit, via);
        if (hops <= 0) return null;
        // Go down into the datatype of the longest matching prefix.
        const segs = path.split(".");
        for (let i = segs.length - 1; i >= 1; i--) {
            const prefix = segs.slice(0, i).join(".");
            const el = find(sd, prefix);
            if (!el) continue;
            const code = el.type?.length === 1 ? el.type[0].code : undefined;
            if (!code || code === "BackboneElement" || code === "Element") return null;
            const tsd = await get(`http://hl7.org/fhir/StructureDefinition/${code}`);
            return tryIn(tsd, [code, ...segs.slice(i)].join("."), `${code} datatype`, hops - 1);
        }
        return null;
    };
    if (sliced?.element && sliced.slices.length) return { ...pick(prof, sliced.element, "profile slice"), slices: sliced.slices };
    return (prof ? await tryIn(prof, opts.path, "profile", 3) : null)
        ?? await tryIn(await get(`http://hl7.org/fhir/StructureDefinition/${opts.rt}`), opts.path, "base resource", 3);
}

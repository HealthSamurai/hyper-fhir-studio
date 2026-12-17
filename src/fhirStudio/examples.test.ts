import { expect, test } from "bun:test";
import exampleTree from "./exampleTree.ts";
import exampleSlice from "./exampleSlice.ts";
import exampleElement from "./exampleElement.ts";
import exampleCoverage from "./exampleCoverage.ts";

const PROF = "http://x.org/StructureDefinition/my-claim";
const EXT = "http://x.org/StructureDefinition/ext-cert";
const claim = {
    resourceType: "Claim", id: "c1", meta: { profile: [PROF] },
    identifier: [{ system: "urn:a", value: "1" }, { system: "urn:b", value: "2" }],
    extension: [{ url: EXT, valueString: "I" }],
    item: [{ sequence: 1, servicedDate: "2020-01-01" }],
};
const bundle = { resourceType: "Bundle", type: "collection", entry: [{ resource: claim }] };
const sd = {
    resourceType: "StructureDefinition", url: PROF, type: "Claim", name: "MyClaim",
    snapshot: { element: [
        { id: "Claim", path: "Claim", min: 0, max: "*" },
        { id: "Claim.extension", path: "Claim.extension", min: 0, max: "*", slicing: { discriminator: [{ type: "value", path: "url" }], rules: "open" } },
        { id: "Claim.extension:cert", path: "Claim.extension", sliceName: "cert", min: 0, max: "1", mustSupport: true, type: [{ code: "Extension", profile: [EXT] }] },
        { id: "Claim.identifier", path: "Claim.identifier", min: 1, max: "*", mustSupport: true, slicing: { discriminator: [{ type: "value", path: "system" }], rules: "open" } },
        { id: "Claim.identifier:a", path: "Claim.identifier", sliceName: "a", min: 0, max: "1", short: "slice A" },
        { id: "Claim.identifier:a.system", path: "Claim.identifier.system", min: 1, max: "1", fixedUri: "urn:a" },
        { id: "Claim.identifier:b", path: "Claim.identifier", sliceName: "b", min: 0, max: "1", short: "slice B" },
        { id: "Claim.identifier:b.system", path: "Claim.identifier.system", min: 1, max: "1", fixedUri: "urn:b" },
        { id: "Claim.identifier.value", path: "Claim.identifier.value", min: 0, max: "1", short: "value" },
        { id: "Claim.item", path: "Claim.item", min: 0, max: "*", mustSupport: true },
        { id: "Claim.item.serviced[x]", path: "Claim.item.serviced[x]", min: 0, max: "1", mustSupport: true, short: "when", type: [{ code: "date" }, { code: "Period" }] },
        { id: "Claim.item.quantity", path: "Claim.item.quantity", min: 0, max: "1", mustSupport: true },
    ] },
};

test("exampleTree: paths without indexes, ip with indexes, profile and extension url on rows", () => {
    const { rows } = exampleTree(null as any, null, { resource: bundle });
    const date = rows.find(r => r.path === "Claim.item.servicedDate")!;
    expect(date.value).toBe("2020-01-01");
    expect(date.rt).toBe("Claim");
    expect(date.profile).toBe(PROF);
    expect(date.ip).toBe("entry.0.resource.item.0.servicedDate");
    const ext = rows.find(r => r.ext === EXT)!;
    expect(ext.path).toBe("Claim.extension");
    expect(ext.value).toBe("I");
});

test("exampleSlice: picks the slice whose fixed value or extension url matches the instance", () => {
    const second = exampleSlice(null as any, null, { sd, path: "Claim.identifier.value", instance: bundle, ip: "entry.0.resource.identifier.1.value" });
    expect(second.slices).toEqual(["b"]);
    const first = exampleSlice(null as any, null, { sd, path: "Claim.identifier", instance: bundle, ip: "entry.0.resource.identifier.0" });
    expect(first.slices).toEqual(["a"]);
    expect(first.element.short).toBe("slice A");
    const ext = exampleSlice(null as any, null, { sd, path: "Claim.extension", instance: bundle, ip: "entry.0.resource.extension.0" });
    expect(ext.slices).toEqual(["cert"]);
});

// Fake ctx: store over the in-memory definitions, rpc.url as a plain string, exampleSlice as the real function.
const fakeCtx = (extra: any = {}) => {
    const defs: Record<string, any> = { [PROF]: sd, [EXT]: { resourceType: "StructureDefinition", url: EXT, name: "Cert", snapshot: { element: [{ id: "Extension", path: "Extension", short: "certification" }] } } };
    const store = { resolve: async (u: string) => { const d = defs[u]; if (!d) throw Object.assign(new Error("nf"), { code: "NOT_FOUND" }); return d; } };
    return { fns: { fhirStudio: { store: async () => store, exampleSlice: (o: any) => exampleSlice(null as any, null, o) }, rpc: { url: (o: any) => `/rpc/${o.fn}` }, ...extra } } as any;
};

test("exampleElement: choice key matches [x], slice found from the instance, extension by its definition", async () => {
    const c = fakeCtx();
    const when = await exampleElement(c, null, { project: "p", rt: "Claim", path: "Claim.item.servicedDate", profile: PROF });
    expect(when?.id).toBe("Claim.item.serviced[x]");
    expect(when?.via).toBe("profile");
    const idb = await exampleElement(c, null, { project: "p", rt: "Claim", path: "Claim.identifier", profile: PROF, instance: bundle, ip: "entry.0.resource.identifier.1" });
    expect(idb?.slices).toEqual(["b"]);
    expect(idb?.short).toBe("slice B");
    const ext = await exampleElement(c, null, { project: "p", rt: "Claim", path: "Claim.extension", profile: PROF, ext: EXT, instance: bundle, ip: "entry.0.resource.extension.0" });
    expect(ext?.via).toBe("extension definition");
    expect(ext?.slices).toEqual(["cert"]);
});

test("exampleCoverage: must-support elements never filled, choice by prefix, extension slice by url", async () => {
    const values = [{ path: "Claim.identifier.value", ext: "" }, { path: "Claim.item.servicedDate", ext: "" }, { path: "Claim.extension", ext: EXT }];
    const c = fakeCtx({ procs: { db: { select: async (o: any) => o.sql.includes("count(DISTINCT") ? [{ n: 1 }] : values } } });
    const r = await exampleCoverage(c, null, { project: "p", profile: PROF });
    expect(r.mustSupport).toBe(5);
    expect(r.missing.map(m => m.id)).toEqual(["Claim.item.quantity"]);
});

import { expect, test } from "bun:test";
import qRole from "./qRole.ts";

const role = (questionnaire: any) => qRole(null as any, null, { questionnaire });
const ex = async (n: string) => Bun.file(new URL(`../../examples/vaccination/${n}.questionnaire.json`, import.meta.url)).json();

test("vaccination example roles: library, module, two scenarios", async () => {
    expect(role(await ex("vaccination-library"))).toBe("Library");
    expect(role(await ex("vaccination-administration"))).toBe("Module");
    expect(role(await ex("vaccination-single"))).toBe("Scenario");
    expect(role(await ex("vaccination-history"))).toBe("Scenario");
});

test("precedence and lookalikes", () => {
    const LIB = "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-modular-library";
    const MOD = { url: "http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-assemble-expectation", valueCode: "assemble-child" };
    const SC = { url: "https://fhir4clinician.dev/StructureDefinition/questionnaire-scenario", valueCode: "scenario" };
    expect(role({ meta: { profile: [LIB + "|4.0.0"] }, extension: [MOD, SC] })).toBe("Library");
    expect(role({ extension: [SC, MOD] })).toBe("Module");
    expect(role({ extension: [SC] })).toBe("Scenario");
    expect(role({ meta: { profile: [LIB + "-x"] }, id: "library", title: "Library" })).toBe("Form");
    expect(role({ extension: [{ ...MOD, valueCode: "assemble-root" }] })).toBe("Form");
    expect(role({ useContext: [{ code: { system: "http://terminology.hl7.org/CodeSystem/usage-context-type", code: "workflow" }, valueCodeableConcept: { coding: [{ system: "http://hl7.org/fhir/uv/sdc/CodeSystem/temp", code: "question-library" }] } }] })).toBe("Library");
    expect(role(undefined)).toBe("Form");
});

test("library items leave requirements to scenarios; scenarios reuse library items by url#linkId", async () => {
    const lib = await ex("vaccination-library"), hist = await ex("vaccination-history");
    const flat = (xs: any[]): any[] => (xs ?? []).flatMap(i => [i, ...flat(i.item)]);
    for (const it of flat(lib.item)) { expect(it.required).toBeUndefined(); expect(it.repeats).toBeUndefined(); }
    const ids = new Set(flat(lib.item).map(i => `${lib.url}#${i.linkId}`));
    expect(ids.has(flat(hist.item).find(i => i.linkId === "person").definition)).toBe(true);
    expect(flat(hist.item).find(i => i.linkId === "administration").repeats).toBe(true);
});

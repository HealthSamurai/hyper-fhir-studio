import { expect, test } from "bun:test";
import qScore from "./qScore.ts";
import qLayout from "./qLayout.ts";
import qValidate from "./qValidate.ts";

const phq = await Bun.file(new URL("../../examples/phq-9.questionnaire.json", import.meta.url)).json();
const pick = (code: string) => [{ valueCoding: { system: "http://loinc.org", code } }];

test("PHQ-9 scores by ordinalValue: total, max, answered", () => {
    const answers: Record<string, any[]> = { "44250-9": pick("LA6571-9"), "44255-8": pick("LA6570-1"), "44259-0": pick("LA6568-5") };
    expect(qScore(null as any, null, { questionnaire: phq, answers })).toEqual({ total: 5, max: 27, answered: 3, scored: 9 });
});

test("no score for a form that is not a scale; position counts when there are no ordinals", () => {
    expect(qScore(null as any, null, { questionnaire: { item: [{ linkId: "sex", type: "choice", answerOption: [{ valueString: "f" }, { valueString: "m" }] }] }, answers: {} })).toBeNull();
    const likert = { item: ["a", "b", "c"].map(linkId => ({ linkId, type: "choice", answerOption: [{ valueCoding: { code: "0" } }, { valueCoding: { code: "1" } }, { valueCoding: { code: "2" } }] })) };
    expect(qScore(null as any, null, { questionnaire: likert, answers: { a: [{ valueCoding: { code: "2" } }], b: [{ valueCoding: { code: "1" } }] } })).toEqual({ total: 3, max: 6, answered: 2, scored: 3 });
});

test("layout: a run of same-answer questions is one matrix; short fields share a row; the rest single", () => {
    const o = [{ value: "0", label: "Never" }, { value: "1", label: "Sometimes" }, { value: "2", label: "Often" }];
    const nodes = [
        { linkId: "intro", type: "display" },
        ...["a", "b", "c"].map(linkId => ({ linkId, type: "choice", options: o, children: [] })),
        { linkId: "d", type: "date", text: "Date", children: [] }, { linkId: "e", type: "string", text: "Name", children: [] },
        { linkId: "f", type: "text", text: "Notes", children: [] },
    ];
    const b = qLayout(null as any, null, { nodes });
    expect(b.map(x => x.kind)).toEqual(["single", "matrix", "row", "single"]);
    expect((b[1] as any).rows.map((r: any) => r.linkId)).toEqual(["a", "b", "c"]);
    // a drop-down control or a different answer set breaks the run
    const broken = qLayout(null as any, null, { nodes: [nodes[1], { ...nodes[2], control: "drop-down" }, nodes[3]] });
    expect(broken.map(x => x.kind)).toEqual(["single", "single", "single"]);
});

test("validation: required, maxLength, regex, min/max; hidden items skipped", () => {
    const q = { item: [
        { linkId: "r", type: "string", required: true },
        { linkId: "m", type: "string", maxLength: 3 },
        { linkId: "z", type: "string", extension: [{ url: "http://hl7.org/fhir/StructureDefinition/regex", valueString: "[0-9]{5}" }] },
        { linkId: "n", type: "integer", extension: [{ url: "http://hl7.org/fhir/StructureDefinition/minValue", valueInteger: 1 }, { url: "http://hl7.org/fhir/StructureDefinition/maxValue", valueInteger: 10 }] },
        { linkId: "h", type: "string", required: true },
    ] };
    const e = qValidate(null as any, null, { questionnaire: q, disabled: ["h"], answers: { m: [{ valueString: "long" }], z: [{ valueString: "12a45" }], n: [{ valueInteger: 12 }] } });
    expect(e).toEqual({ r: "Required", m: "At most 3 characters", z: "Does not match the expected format", n: "At most 10" });
});

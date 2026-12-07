import { expect, test } from "bun:test";
import qItemOps from "./qItemOps.ts";
import qNarrow from "./qNarrow.ts";
import qEnable from "./qEnable.ts";
import qResponse from "./qResponse.ts";

const ops = (questionnaire: any, op: string, linkId: string, extra: any = {}) => qItemOps(null as any, null, { questionnaire, op, linkId, ...extra });

test("item ops: add, nest, update keeps unknown fields, reorder, remove, unique linkIds", () => {
    const base = { resourceType: "Questionnaire", item: [{ linkId: "a", type: "string", extension: [{ url: "x", valueUrl: "y" }] }] };
    let q = ops(base, "add", "g", { fields: { type: "group", text: "G" } });
    q = ops(q, "add", "c", { parent: "g", fields: { type: "choice", required: true } });
    expect(q.item.map((i: any) => i.linkId)).toEqual(["a", "g"]);
    expect(q.item[1].item[0]).toEqual({ linkId: "c", type: "choice", required: true });
    q = ops(q, "update", "a", { fields: { text: "A", required: false } });
    expect(q.item[0].extension).toEqual([{ url: "x", valueUrl: "y" }]);
    expect(q.item[0].required).toBe(false);
    q = ops(q, "update", "a", { fields: { required: null } });
    expect("required" in q.item[0]).toBe(false);
    q = ops(q, "down", "a");
    expect(q.item.map((i: any) => i.linkId)).toEqual(["g", "a"]);
    expect(() => ops(q, "add", "c")).toThrow("already exists");
    q = ops(q, "remove", "g");
    expect(q.item.map((i: any) => i.linkId)).toEqual(["a"]);
    expect(base.item.length).toBe(1);
});

test("narrowing hints", () => {
    const n = (source: any, copy: any, sourceRole = "Scenario") => qNarrow(null as any, null, { source, copy, sourceRole });
    expect(n({ type: "string" }, { type: "string", required: true, repeats: true, text: "other" }, "Library")).toEqual([]);
    expect(n({ type: "string", required: true }, { type: "string" })).toEqual(["drops required"]);
    expect(n({ type: "string" }, { type: "string", repeats: true })).toEqual(["widens to repeating"]);
    expect(n({ type: "choice", answerOption: [{ valueCoding: { system: "s", code: "1" } }] }, { type: "choice", answerOption: [{ valueCoding: { system: "s", code: "1" } }, { valueCoding: { system: "s", code: "2" } }] })).toEqual(["adds 1 answer(s) not in source"]);
    expect(n({ type: "date", required: true }, { type: "string", required: true }, "Library")).toEqual(["type date → string", "library item sets required/repeats"]);
});

test("enableWhen: =, exists, any/all, coding, descendants", () => {
    const q = { item: [
        { linkId: "smoke", type: "boolean" },
        { linkId: "packs", type: "integer", enableWhen: [{ question: "smoke", operator: "=", answerBoolean: true }] },
        { linkId: "grp", type: "group", enableWhen: [{ question: "smoke", operator: "exists", answerBoolean: true }], item: [{ linkId: "inner", type: "string" }] },
        { linkId: "either", type: "string", enableBehavior: "any", enableWhen: [{ question: "packs", operator: ">", answerInteger: 10 }, { question: "dx", operator: "=", answerCoding: { code: "X" } }] },
    ] };
    const off = (answers: any) => qEnable(null as any, null, { questionnaire: q, answers });
    expect(off({})).toEqual(["packs", "grp", "inner", "either"]);
    expect(off({ smoke: [{ valueBoolean: false }] })).toEqual(["packs", "either"]);
    expect(off({ smoke: [{ valueBoolean: true }], packs: [{ valueInteger: 20 }] })).toEqual([]);
    expect(off({ dx: [{ valueCoding: { system: "s", code: "X" } }] })).toEqual(["packs", "grp", "inner"]);
});

test("response from form values: types, quantity, repeating groups, disabled and empty items skipped", () => {
    const q = { url: "http://x/Q", version: "1", item: [
        { linkId: "n", type: "integer" }, { linkId: "d", type: "quantity" }, { linkId: "c", type: "choice" }, { linkId: "skip", type: "string" },
        { linkId: "g", type: "group", repeats: true, item: [{ linkId: "v", type: "string" }] },
    ] };
    const { response, answers } = qResponse(null as any, null, { questionnaire: q, disabled: ["skip"], counts: { "/g": 2 },
        values: { "/n": "5", "/d.value": "0.5", "/d.unit": "mL", "/c": JSON.stringify({ valueCoding: { code: "a" } }), "/skip": "x", "/g#0/v": "first", "/g#1/v": "" } });
    expect(response.questionnaire).toBe("http://x/Q|1");
    expect(response.item).toEqual([
        { linkId: "n", answer: [{ valueInteger: 5 }] },
        { linkId: "d", answer: [{ valueQuantity: { value: 0.5, unit: "mL" } }] },
        { linkId: "c", answer: [{ valueCoding: { code: "a" } }] },
        { linkId: "g", item: [{ linkId: "v", answer: [{ valueString: "first" }] }] },
    ]);
    expect(Object.keys(answers)).toEqual(["n", "d", "c", "v"]);
});

import qOptionsParse from "./qOptionsParse.ts";
import qOptionsText from "./qOptionsText.ts";
import qRulesParse from "./qRulesParse.ts";
import qRulesText from "./qRulesText.ts";

test("answer list text round-trips through answerOption", () => {
    const text = "http://loinc.org#LA6568-5=Not at all; LA6569-3=Several days; #x; plain text";
    const opts = qOptionsParse(null as any, null, { text });
    expect(opts).toEqual([
        { valueCoding: { system: "http://loinc.org", code: "LA6568-5", display: "Not at all" } },
        { valueCoding: { code: "LA6569-3", display: "Several days" } },
        { valueCoding: { code: "x" } },
        { valueString: "plain text" },
    ]);
    expect(qOptionsParse(null as any, null, { text: qOptionsText(null as any, null, { answerOption: opts }) })).toEqual(opts);
});

test("enableWhen text follows the question type and round-trips", () => {
    const q = { item: [{ linkId: "smoke", type: "boolean" }, { linkId: "age", type: "integer" }, { linkId: "dx", type: "choice" }, { linkId: "w", type: "quantity" }, { linkId: "note", type: "string" }] };
    const text = "smoke = true; age >= 18; dx != http://snomed.info/sct#44054006; w > 80 kg; note exists true";
    const rules = qRulesParse(null as any, null, { questionnaire: q, text });
    expect(rules).toEqual([
        { question: "smoke", operator: "=", answerBoolean: true },
        { question: "age", operator: ">=", answerInteger: 18 },
        { question: "dx", operator: "!=", answerCoding: { system: "http://snomed.info/sct", code: "44054006" } },
        { question: "w", operator: ">", answerQuantity: { value: 80, unit: "kg" } },
        { question: "note", operator: "exists", answerBoolean: true },
    ]);
    expect(qRulesParse(null as any, null, { questionnaire: q, text: qRulesText(null as any, null, { enableWhen: rules }) })).toEqual(rules);
    expect(() => qRulesParse(null as any, null, { questionnaire: q, text: "nope = 1" })).toThrow("no question nope");
    expect(() => qRulesParse(null as any, null, { questionnaire: q, text: "age >= many" })).toThrow("needs a number");
});

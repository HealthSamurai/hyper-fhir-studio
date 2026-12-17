import { expect, test } from "bun:test";
import siteParse from "./siteParse.ts";
import siteRule from "./siteRule.ts";
import siteIndex from "./siteIndex.ts";
import siteCheck from "./siteCheck.ts";
import siteToFhir from "./siteToFhir.ts";
import decorToPages from "./decorToPages.ts";
import qRole from "./qRole.ts";

// Minimal ctx: the pure site functions call each other only through ctx.fns.fhirStudio.
const fns: any = { siteParse, siteRule, siteIndex, siteCheck, siteToFhir, decorToPages, qRole };
const ctx: any = { fns: { fhirStudio: new Proxy({}, { get: (_t, k: string) => (opts: any) => fns[k](ctx, null, opts) }) } };
const ex = (n: string) => Bun.file(new URL(`../../examples/decor-demo7/${n}.json`, import.meta.url)).json();

test("rule lines: short and long forms, plain words", () => {
    const r = (rule: unknown) => siteRule(ctx, null, { rule });
    expect(r("M 1..1")).toMatchObject({ conf: "M", min: 1, max: "1", words: "must", ok: true });
    expect(r("R 0..*")).toMatchObject({ conf: "R", min: 0, max: "*", words: "if known" });
    expect(r("R 1..1")).toMatchObject({ conf: "R", min: 1, words: "required" });
    expect(r("NP")).toMatchObject({ conf: "NP", max: "0", words: "never" });
    expect(r({ C: "refused = yes", count: "0..1" })).toMatchObject({ conf: "C", condition: "refused = yes", words: "only if: refused = yes" });
    expect(r("calc")).toMatchObject({ conf: "calc", words: "calculated" });
    expect(r("maybe").ok).toBe(false);
});

test("page parse: yaml, lead and ## sections", () => {
    const p = siteParse(ctx, null, { text: "---\ntitle: HbA1c\nkind: amount\nunits: [mmol/mol, \"%\"]\n---\nAverage sugar.\n\n## Use\nWith unit.\n\n## Misuse\nNot in anaemia." });
    expect(p.yaml).toEqual({ title: "HbA1c", kind: "amount", units: ["mmol/mol", "%"] });
    expect(p.lead).toBe("Average sugar.");
    expect(p.sections).toEqual({ Use: "With unit.", Misuse: "Not in anaemia." });
    expect(() => siteParse(ctx, null, { text: "---\na: [\n---\nx", path: "bad.md" })).toThrow(/bad\.md/);
});

test("ART-DECOR demo7 → pages → site → FHIR Library + 2 Scenarios", async () => {
    const files = decorToPages(ctx, null, { title: "Vaccination (ART-DECOR demo7)", id: "demo7", canonical: "https://example.org/fhir/demo7",
        dataset: await ex("dataset.extract"), transactions: [await ex("transaction-vacc-cert.extract"), await ex("transaction-covid-proof.extract")] });
    const paths = files.map(f => f.path);
    expect(paths).toContain("index.md");
    expect(paths).toContain("concepts/holder-person/index.md");
    expect(paths).toContain("concepts/vaccination/dose-quantity.md");
    expect(paths.filter(p => p.startsWith("scenarios/") && p !== "scenarios/index.md")).toHaveLength(2);
    const dose = files.find(f => f.path === "concepts/vaccination/dose-quantity.md")!.text;
    expect(dose).toContain("kind: amount");
    expect(dose).toContain("20 ml");
    expect(dose).toContain("2.16.840.1.113883.3.1937.99.60.7.2.125");

    const site = siteIndex(ctx, null, { files });
    expect(site.title).toBe("Vaccination (ART-DECOR demo7)");
    expect(site.children[""]).toEqual(["holder-person", "vaccination", "covid19-vaccination-or-negative-status"]);
    expect(site.concepts["holder-person/gender"]!.yaml.choices.map((c: any) => c.label)).toEqual(["male", "female", "undifferentiated"]);
    expect(site.usedIn["vaccination/date-of-vaccination"]![0]!.rule).toBe("required");
    expect(site.usedIn["vaccination/dose-quantity"]![0]!.rule).toBe("if known");
    const findings = siteCheck(ctx, null, { site });
    expect(findings.filter(f => f.level === "error")).toEqual([]);
    expect(findings.filter(f => /terminologist/.test(f.message)).map(f => f.path)).toEqual(["concepts/vaccination/route-of-administration.md", "concepts/vaccination/vaccine/vaccine-code.md"]);

    const fhir = siteToFhir(ctx, null, { site, id: "demo7" });
    expect(fhir.issues).toEqual([]);
    expect(qRole(ctx, null, { questionnaire: fhir.library })).toBe("Library");
    expect(fhir.scenarios.map(q => qRole(ctx, null, { questionnaire: q }))).toEqual(["Scenario", "Scenario"]);
    const flat = (xs: any[]): any[] => (xs ?? []).flatMap(i => [i, ...flat(i.item)]);
    const lib = flat(fhir.library.item).filter(i => i.type !== "display");
    expect(lib.every(i => i.required === undefined && i.repeats === undefined)).toBe(true);
    expect(lib.find(i => i.linkId === "vaccination/dose-quantity")!.type).toBe("quantity");
    const cert = fhir.scenarios.find(q => /certificate/i.test(q.title))!;
    const vacc = flat(cert.item).find(i => i.linkId === "vaccination")!;
    expect(vacc.repeats).toBe(true);
    expect(vacc.definition).toBe("https://example.org/fhir/demo7/Questionnaire/demo7-library#vaccination");
    expect(flat(cert.item).find(i => i.linkId === "holder-person/name/family-name")!.required).toBe(true);
});

test("check finds broken links, unknown items and NP leaves the form", () => {
    const files = [
        { path: "index.md", text: "---\ntitle: T\ncanonical: https://x.org\n---\nSee [missing](nope.md)." },
        { path: "concepts/index.md", text: "---\ntitle: D\n---\n" },
        { path: "concepts/a.md", text: "---\ntitle: A\nkind: choice\n---\nAn A." },
        { path: "concepts/b.md", text: "---\ntitle: B\nkind: date\nexamples: [2026-01-01]\n---\nA B." },
        { path: "scenarios/s.md", text: "---\ntitle: S\nitems:\n  a: M 1..1\n  b: NP\n  zzz: R 0..1\n---\n" },
    ];
    const site = siteIndex(ctx, null, { files });
    const msgs = siteCheck(ctx, null, { site }).map(f => `${f.level} ${f.path} ${f.message}`);
    expect(msgs).toContain("error index.md links to nope.md, which does not exist");
    expect(msgs).toContain('error scenarios/s.md uses "zzz", which is not in the dataset');
    expect(msgs).toContain("warning concepts/a.md a choice without a choice list or value set yet (for the terminologist)");
    const { scenarios } = siteToFhir(ctx, null, { site, id: "t" });
    expect(scenarios[0].item.map((i: any) => i.linkId)).toEqual(["a"]);
});

test("hand-written vaccination site: clean check, conditions become enableWhen, NP items left out", async () => {
    const root = new URL("../../examples/vaccination-site/", import.meta.url).pathname;
    const files: Array<{ path: string; text: string }> = [];
    for await (const path of new Bun.Glob("**/*.md").scan({ cwd: root })) files.push({ path, text: await Bun.file(root + path).text() });
    const site = siteIndex(ctx, null, { files });
    expect(site.title).toBe("Vaccination record");
    const findings = siteCheck(ctx, null, { site });
    expect(findings.filter(f => f.level === "error")).toEqual([]);
    expect(findings.filter(f => f.level === "warning").map(f => `${f.path}: ${f.message}`)).toEqual([]);
    const fhir = siteToFhir(ctx, null, { site });
    expect(fhir.issues).toEqual([]);
    expect(fhir.scenarios).toHaveLength(3);
    const flat = (xs: any[]): any[] => (xs ?? []).flatMap(i => [i, ...flat(i.item)]);
    const rec = flat(fhir.scenarios.find(q => q.id === "vaccination-record-administration")!.item);
    const reason = rec.find(i => i.linkId === "vaccination/reason-not-given")!;
    expect(reason.enableWhen).toEqual([{ question: "vaccination/given", operator: "=", answerBoolean: false }]);
    expect(reason.required).toBe(true);
    expect(rec.find(i => i.linkId === "vaccination/source-of-information")).toBeUndefined();
    expect(rec.find(i => i.linkId === "reaction/seriousness")!.enableWhen[0].question).toBe("reaction/observed");
    const cert = flat(fhir.scenarios.find(q => q.id === "vaccination-vaccination-certificate")!.item);
    expect(cert.find(i => i.linkId === "reaction")).toBeUndefined();
    expect(cert.find(i => i.linkId === "vaccination")!.repeats).toBe(true);
    expect(cert.find(i => i.linkId === "vaccination/vaccine/disease")!.answerOption.length).toBe(13);
});

test("narrative travels into FHIR: help display item with markdown, site-page links on items and Questionnaires", async () => {
    const files = [
        { path: "index.md", text: "---\ntitle: T\nid: t\ncanonical: https://x.org\n---\n" },
        { path: "concepts/index.md", text: "---\ntitle: D\n---\n" },
        { path: "concepts/lot.md", text: "---\ntitle: Lot number\nkind: text\nexamples: [AB1]\n---\nThe batch number on the vial.\n\n## Why\nNeeded for **recalls**.\n\n## Source\nWHO" },
        { path: "scenarios/s.md", text: "---\ntitle: S\nitems:\n  lot: M 1..1\n---\n" },
    ];
    const { library, scenarios } = siteToFhir(ctx, null, { site: siteIndex(ctx, null, { files }) });
    const lot = library.item[0];
    const page = (x: any) => x.extension.find((e: any) => e.url.endsWith("site-page"))?.valueString;
    expect(page(lot)).toBe("concepts/lot.md");
    expect(page(library)).toBe("concepts/index.md");
    expect(page(scenarios[0])).toBe("scenarios/s.md");
    const help = lot.item.find((i: any) => i.linkId === "lot.help");
    expect(help.text).toBe("The batch number on the vial.\n\nWhy. Needed for recalls.");
    expect(help._text.extension[0].valueMarkdown).toBe("The batch number on the vial.\n\n**Why.** Needed for **recalls**.");
    expect(scenarios[0].item[0].item.find((i: any) => i.linkId === "lot.help")).toBeTruthy();
});

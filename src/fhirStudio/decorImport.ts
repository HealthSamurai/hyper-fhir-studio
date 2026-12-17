/**
 * Imports an ART-DECOR dataset and its scenarios into a project as a site of Markdown pages (`<project dir>/site`)
 *
 * Source is either the public ART-DECOR API (server + dataset id + transaction ids, fetched as `$extract` JSON) or the
 * bundled demo7 vaccination example (`example: "demo7"`, offline). Creates the project when missing. Pages come from
 * fhirStudio.decorToPages; existing pages are kept unless overwrite is set, so local edits survive a re-import.
 * @param opts.project Project name (created when it does not exist)
 * @param opts.example Bundled example instead of the API: "demo7"
 * @param opts.server ART-DECOR API base @default "https://art-decor.org/exist/apps/api"
 * @param opts.dataset Dataset id (OID) on the server
 * @param opts.datasetEffective Dataset effectiveDate, e.g. 2013-10-10T00:00:00
 * @param opts.transactions Transactions to import as scenarios: [{ id, effective }]
 * @param opts.title Project title @default dataset name
 * @param opts.canonical Canonical base for generated FHIR @default "https://example.org/fhir/<project>"
 * @param opts.overwrite Replace pages that already exist @default false
 * @returns { dir, written, kept }
 */
export default async function (ctx: Context, _session: Session | null, opts: { project: string; example?: "demo7"; server?: string; dataset?: string; datasetEffective?: string; transactions?: Array<{ id: string; effective: string }>; title?: string; canonical?: string; overwrite?: boolean }): Promise<{ dir: string; written: string[]; kept: string[] }> {
    const { dirname, join } = await import("node:path");
    const { mkdir, rename } = await import("node:fs/promises");
    const exists = await ctx.fns.procs.db.select({ sql: "SELECT 1 FROM fhir_studio.projects WHERE name = ?", params: [opts.project] });
    if (!exists.length) await ctx.fns.fhirStudio.createProject({ name: opts.project });
    let dataset: any, transactions: any[] = [], source = "";
    if (opts.example === "demo7") {
        const meta: any = await ctx.fns.procs.dev.where({ name: "fhirStudio.decorImport" });
        const ex = join(dirname(String(meta.abs)), "../../examples/decor-demo7");
        dataset = await Bun.file(`${ex}/dataset.extract.json`).json();
        transactions = [await Bun.file(`${ex}/transaction-vacc-cert.extract.json`).json(), await Bun.file(`${ex}/transaction-covid-proof.extract.json`).json()];
        source = "the public ART-DECOR server, project demo7- (Vaccination Certificates Document)";
    } else {
        if (!opts.dataset || !opts.datasetEffective) throw new Error("decorImport: give example: \"demo7\", or dataset + datasetEffective");
        const base = (opts.server ?? "https://art-decor.org/exist/apps/api").replace(/\/$/, "");
        const get = async (path: string) => { const r = await fetch(`${base}${path}`, { headers: { Accept: "application/json" } }); if (!r.ok) throw new Error(`decorImport: ${r.status} for ${path}`); return r.json(); };
        const enc = (s: string) => encodeURIComponent(s);
        dataset = await get(`/dataset/${enc(opts.dataset)}/${enc(opts.datasetEffective)}/$extract`);
        for (const t of opts.transactions ?? []) transactions.push(await get(`/transaction/${enc(t.id)}/${enc(t.effective)}/$extract`));
        source = `${base} (dataset ${opts.dataset})`;
    }
    const name = (v: any) => (Array.isArray(v) ? (v.find((x: any) => x?.language === "en-US") ?? v[0])?.["#text"] : "") ?? "";
    const files = ctx.fns.fhirStudio.decorToPages({ title: opts.title ?? (name(dataset.name) || opts.project), id: opts.project.replace(/[^A-Za-z0-9-]/g, "-"),
        canonical: opts.canonical ?? `https://example.org/fhir/${opts.project}`, dataset, transactions, source });
    const p = await ctx.fns.fhirStudio.project({ project: opts.project });
    const dir = `${p.dir}/site`, written: string[] = [], kept: string[] = [];
    for (const f of files) {
        const file = `${dir}/${f.path}`;
        if (!opts.overwrite && await Bun.file(file).exists()) { kept.push(f.path); continue; }
        await mkdir(dirname(file), { recursive: true });
        await Bun.write(`${file}.tmp`, f.text); await rename(`${file}.tmp`, file);
        written.push(f.path);
    }
    try { ctx.fns.procs.events.refresh({ topic: "fhirStudio" }); } catch { /* no live listeners */ }
    return { dir, written, kept };
}

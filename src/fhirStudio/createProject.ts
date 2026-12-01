import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Creates a FHIR package project
 *
 * Makes the working directory ~/.hyper/fhir-studio/<name> and a fhir_studio.projects row. When packages are given they are
 * installed and indexed right away through fhirStudio.addPackages (slow on first install: it downloads from the registry).
 * @param opts.name Project name: letters, digits, dot, dash, underscore
 * @param opts.packages Optional package specs like "hl7.fhir.us.core@6.1.0"
 */
export default async function (ctx: Context, _session: Session | null, opts: { name: string; packages?: string[] }): Promise<{ id: number; name: string; dir: string; packages: string[] }> {
    if (!/^[A-Za-z0-9._-]+$/.test(opts.name)) throw new Error("fhir-studio: project name may contain only letters, digits, '.', '-', '_'");
    const dir = join(homedir(), ".hyper", "fhir-studio", opts.name);
    await mkdir(dir, { recursive: true });
    const res = await ctx.fns.procs.db.run({
        sql: "INSERT INTO fhir_studio.projects(name, dir, packages) VALUES (?, ?, '[]'::jsonb) ON CONFLICT (name) DO UPDATE SET dir = EXCLUDED.dir RETURNING id",
        params: [opts.name, dir],
    });
    const id = Number(res.rows[0].id);
    if (opts.packages?.length) {
        const added = await ctx.fns.fhirStudio.addPackages({ project: opts.name, packages: opts.packages });
        return { id, name: opts.name, dir, packages: added.packages };
    }
    const p = await ctx.fns.fhirStudio.project({ project: opts.name });
    return { id, name: opts.name, dir, packages: p.packages };
}

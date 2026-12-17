// The file an example was read from, so a Bundle example opens in fhirStudio.bundleView (which reads a file).
const sql = `ALTER TABLE fhir_studio.examples ADD COLUMN IF NOT EXISTS path text;`;
export default {
    up: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql }); },
    down: async (ctx: Context) => { await ctx.fns.procs.db.exec({ sql: "ALTER TABLE fhir_studio.examples DROP COLUMN IF EXISTS path;" }); },
};

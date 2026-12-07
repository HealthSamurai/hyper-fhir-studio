/**
 * Applies one structural edit to a Questionnaire item tree and returns a new Questionnaire (pure, input untouched)
 *
 * Ops: add (new item under parent, or at top level), update (text, type, required, repeats, answerValueSet, prefix —
 * a null/"" value removes the field, everything else on the item is kept), remove (with its children), up / down
 * (swap with the sibling). Fields: text, type, required, repeats, answerValueSet, prefix, definition, answerOption,
 * enableWhen, enableBehavior; an empty array removes the field too. linkIds must stay unique; add refuses a duplicate.
 * @param opts.questionnaire Questionnaire resource
 * @param opts.op add, update, remove, up or down
 * @param opts.linkId Target item (update/remove/up/down) or the new item's linkId (add)
 * @param opts.parent Parent linkId for add; empty = top level
 * @param opts.fields Fields to set for add/update
 * @returns The changed Questionnaire
 */
export default function (_ctx: Context, _session: Session | null, opts: { questionnaire: any; op: string; linkId: string; parent?: string; fields?: Record<string, unknown> }): any {
    const q = structuredClone(opts.questionnaire ?? {});
    q.item ??= [];
    const all: any[] = [];
    const flat = (xs: any[]) => { for (const i of xs ?? []) { all.push(i); flat(i.item); } };
    flat(q.item);
    const find = (xs: any[], id: string): { list: any[]; index: number } | null => {
        for (let i = 0; i < (xs ?? []).length; i++) {
            if (xs[i].linkId === id) return { list: xs, index: i };
            const r = find(xs[i].item, id); if (r) return r;
        }
        return null;
    };
    const set = (it: any, fields: Record<string, unknown>) => {
        for (const k of ["text", "type", "required", "repeats", "answerValueSet", "prefix", "definition", "answerOption", "enableWhen", "enableBehavior"]) {
            if (!(k in fields)) continue;
            const v = fields[k];
            if (v === null || v === "" || v === undefined || (Array.isArray(v) && !v.length)) delete it[k]; else it[k] = v;
        }
    };
    const op = opts.op, id = String(opts.linkId ?? "").trim();
    if (!id) throw new Error("qItemOps: linkId is required");
    if (op === "add") {
        if (!/^[A-Za-z0-9._-]{1,64}$/.test(id)) throw new Error("qItemOps: linkId must be [A-Za-z0-9._-]{1,64}");
        if (all.some(i => i.linkId === id)) throw new Error(`qItemOps: linkId ${id} already exists`);
        const item: any = { linkId: id, type: "string" };
        set(item, opts.fields ?? {});
        if (opts.parent) {
            const p = find(q.item, opts.parent); if (!p) throw new Error(`qItemOps: no parent ${opts.parent}`);
            const parent = p.list[p.index]; (parent.item ??= []).push(item);
        } else q.item.push(item);
        return q;
    }
    const at = find(q.item, id);
    if (!at) throw new Error(`qItemOps: no item ${id}`);
    if (op === "update") set(at.list[at.index], opts.fields ?? {});
    else if (op === "remove") at.list.splice(at.index, 1);
    else if (op === "up" || op === "down") {
        const j = at.index + (op === "up" ? -1 : 1);
        if (j >= 0 && j < at.list.length) [at.list[at.index], at.list[j]] = [at.list[j], at.list[at.index]];
    } else throw new Error(`qItemOps: unknown op ${op}`);
    return q;
}

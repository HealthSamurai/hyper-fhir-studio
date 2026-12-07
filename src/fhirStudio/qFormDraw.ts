/**
 * Draws the live Questionnaire form from its model (pure)
 *
 * One htmx form posting to /fhirStudio/qAction (action=form) on every change: the server re-applies enableWhen and
 * rebuilds the QuestionnaireResponse, swapping this block. Repeating groups get an "Add entry" button; disabled items
 * are greyed with a note; the response JSON is shown in a details panel with a "Save test response" button.
 * @param opts.project Project name
 * @param opts.url Questionnaire canonical
 * @param opts.items Form nodes from fhirStudio.qFormModel
 * @param opts.counts Repeating-group counts by path
 * @param opts.responseJson QuestionnaireResponse as JSON text
 * @param opts.answered Answered question count
 * @param opts.disabled Disabled item count
 * @param opts.saved Saved response id, when the last action saved one
 * @param opts.error Error text of the last action
 */
export default function (ctx: Context, _session: Session | null, opts: { project: string; url: string; items: any[]; counts: Record<string, number>; responseJson: string; answered: number; disabled: number; saved?: string; error?: string }): string {
    const esc = (text: string) => ctx.fns.w.escape({ text: String(text ?? "") });
    const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
    const ctl = (n: any) => {
        const dis = n.disabled ? " disabled" : "", nm = esc(n.path);
        if (n.options.length) {
            if (n.repeats) return `<div class="fp-q-checks">${n.options.map((o: any) => `<label><input type="checkbox" name="${nm}" value="${esc(o.value)}"${n.value.includes(o.value) ? " checked" : ""}${dis}> ${esc(o.label)}</label>`).join("")}</div>`;
            if (n.options.length <= 5) return `<div class="fp-q-checks">${n.options.map((o: any) => `<label><input type="radio" name="${nm}" value="${esc(o.value)}"${n.value.includes(o.value) ? " checked" : ""}${dis}> ${esc(o.label)}</label>`).join("")}</div>`;
            return `<select name="${nm}"${dis}><option value="">— choose —</option>${n.options.map((o: any) => `<option value="${esc(o.value)}"${n.value.includes(o.value) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
        }
        const v = esc(n.value[0] ?? "");
        switch (n.type) {
            case "boolean": return `<div class="fp-q-checks">${["true", "false"].map(b => `<label><input type="radio" name="${nm}" value="${b}"${n.value[0] === b ? " checked" : ""}${dis}> ${b === "true" ? "Yes" : "No"}</label>`).join("")}</div>`;
            case "text": return `<textarea name="${nm}" rows="2"${dis}>${v}</textarea>`;
            case "quantity": return `<span class="fp-q-qty"><input type="number" step="any" name="${nm}.value" value="${esc(n.qtyValue)}" placeholder="value"${dis}><input name="${nm}.unit" value="${esc(n.qtyUnit)}" placeholder="unit"${dis}></span>`;
            case "integer": return `<input type="number" step="1" name="${nm}" value="${v}"${dis}>`;
            case "decimal": return `<input type="number" step="any" name="${nm}" value="${v}"${dis}>`;
            case "date": return `<input type="date" name="${nm}" value="${v}"${dis}>`;
            case "dateTime": return `<input type="datetime-local" name="${nm}" value="${v}"${dis}>`;
            case "time": return `<input type="time" name="${nm}" value="${v}"${dis}>`;
            default: return `<input name="${nm}" value="${v}"${dis}>`;
        }
    };
    const label = (n: any) => `<span>${n.prefix ? `<b>${esc(n.prefix)}</b> ` : ""}${esc(n.text)}${n.required ? ` <b class="fp-q-req" title="required">*</b>` : ""}${n.conditional ? ` <span class="fp-pill" title="Shown by enableWhen">conditional</span>` : ""}</span>`;
    const node = (n: any): string => {
        const cls = n.disabled ? " fp-q-off" : "";
        if (n.type === "display") return `<p class="fp-q-display${cls}">${esc(n.text)}</p>`;
        if (n.type === "group") {
            const parts = n.instances.map((kids: any[], i: number) => `<fieldset class="fp-q-fs${cls}"${n.disabled ? " disabled" : ""}><legend>${label(n)}${n.repeats ? ` <span class="fp-muted fp-xs">#${i + 1}</span>` : ""}</legend>${kids.map(node).join("")}</fieldset>`).join("");
            return parts + (n.repeats && !n.disabled ? `<button type="submit" class="fp-q-btn" name="add" value="${esc(n.path)}">+ Add ${esc(n.text)}</button>` : "");
        }
        return `<label class="fp-q-field${cls}">${label(n)}${ctl(n)}${n.disabled ? `<span class="fp-xs fp-muted">hidden by enableWhen</span>` : ""}${n.note ? `<span class="fp-xs fp-muted">${esc(n.note)}</span>` : ""}</label>${(n.children ?? []).map(node).join("")}`;
    };
    return `<form class="fp-q-live" hx-post="/fhirStudio/qAction" hx-trigger="change, submit" hx-target="this" hx-swap="outerHTML" ${csrf}>`
        + `<input type="hidden" name="action" value="form"><input type="hidden" name="project" value="${esc(opts.project)}"><input type="hidden" name="url" value="${esc(opts.url)}">`
        + Object.entries(opts.counts).map(([p, n]) => `<input type="hidden" name="count:${esc(p)}" value="${n}">`).join("")
        + `<div class="fp-q-form">${opts.error ? `<div class="fp-tx-err" role="alert">${esc(opts.error)}</div>` : ""}${opts.items.map(node).join("")}</div>`
        + `<details class="fp-q-qr"><summary>QuestionnaireResponse · ${opts.answered} answered${opts.disabled ? ` · ${opts.disabled} hidden by enableWhen` : ""}${opts.saved ? ` · saved ${esc(opts.saved)}` : ""}</summary><pre class="fp-mono">${esc(opts.responseJson)}</pre>`
        + `<button type="submit" class="fp-q-btn" name="save" value="1">Save test response</button><span class="fp-xs fp-muted"> to the project's responses/ folder — test data only</span></details></form>`;
}

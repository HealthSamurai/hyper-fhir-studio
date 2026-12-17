/**
 * Draws the live Questionnaire form from its model (pure)
 *
 * One htmx form posting to /fhirStudio/qAction (action=form) on every change: the server re-applies enableWhen, the
 * score and the QuestionnaireResponse, swapping this block. Layout from the model's blocks: a scale run is a matrix —
 * the answers once as the head, a row of radio marks per question (PHQ-9, GAD-7) —, short fields share a row, a few
 * short answers are a segmented switch, a group is a section with "n of m answered". SDC itemControl wins: drop-down,
 * check-box, radio-button, slider. Limits (maxLength, regex, min/max) go on the inputs; validation messages under the
 * field. A sticky foot shows the live score (or "n of m answered") and the actions; the response JSON folds below.
 * @param opts.project Project name
 * @param opts.url Questionnaire canonical
 * @param opts.items Form nodes from fhirStudio.qFormModel
 * @param opts.blocks Laid-out blocks from fhirStudio.qFormModel
 * @param opts.counts Repeating-group counts by path
 * @param opts.score Live score, or null
 * @param opts.errors Validation errors by linkId
 * @param opts.errorCount Number of validation errors
 * @param opts.questions Number of enabled questions
 * @param opts.responseJson QuestionnaireResponse as JSON text
 * @param opts.answered Answered question count
 * @param opts.disabled Disabled item count
 * @param opts.saved Saved response id, when the last action saved one
 * @param opts.error Error text of the last action
 */
export default function (ctx: Context, _session: Session | null, opts: { project: string; url: string; items: any[]; blocks?: any[]; counts: Record<string, number>; score?: null | { total: number; max: number; answered: number; scored: number }; errors?: Record<string, string>; errorCount?: number; questions?: number; responseJson: string; answered: number; disabled: number; saved?: string; error?: string }): string {
    const esc = (text: unknown) => ctx.fns.w.escape({ text: String(text ?? "") });
    const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
    const attrs = (n: any) => [n.disabled || n.readOnly ? " disabled" : "", n.maxLength ? ` maxlength="${esc(n.maxLength)}"` : "", n.pattern ? ` pattern="${esc(n.pattern)}"` : "", n.min !== undefined ? ` min="${esc(n.min)}"` : "", n.max !== undefined ? ` max="${esc(n.max)}"` : "", n.required ? ' aria-required="true"' : ""].join("");
    const label = (n: any) => `<span class="qf-q">${n.prefix ? `<b class="qf-pre">${esc(n.prefix)}</b>` : ""}${esc(n.text)}${n.required ? `<b class="qf-req" title="required">*</b>` : ""}${n.conditional ? `<span class="qf-tag" title="Shown by enableWhen">conditional</span>` : ""}</span>`;
    const err = (n: any) => n.error ? `<span class="qf-err" role="alert">${esc(n.error)}</span>` : n.disabled ? `<span class="qf-note">hidden by enableWhen</span>` : n.note ? `<span class="qf-note">${esc(n.note)}</span>` : "";
    const seg = (n: any, opts2: Array<{ value: string; label: string }>, multi = false) => `<div class="qf-seg${multi ? " multi" : ""}" role="${multi ? "group" : "radiogroup"}" aria-label="${esc(n.text)}">${opts2.map(o => `<label><input type="${multi ? "checkbox" : "radio"}" name="${esc(n.path)}" value="${esc(o.value)}"${n.value.includes(o.value) ? " checked" : ""}${attrs(n)}><span>${esc(o.label)}</span></label>`).join("")}</div>`;
    const lines = (n: any, multi: boolean) => `<div class="qf-lines">${n.options.map((o: any) => `<label><input type="${multi ? "checkbox" : "radio"}" name="${esc(n.path)}" value="${esc(o.value)}"${n.value.includes(o.value) ? " checked" : ""}${attrs(n)}><span>${esc(o.label)}</span></label>`).join("")}</div>`;
    const select = (n: any) => `<select name="${esc(n.path)}"${attrs(n)}><option value="">Choose…</option>${n.options.map((o: any) => `<option value="${esc(o.value)}"${n.value.includes(o.value) ? " selected" : ""}>${esc(o.label)}</option>`).join("")}</select>`;
    const ctl = (n: any) => {
        const v = esc(n.value[0] ?? "");
        if (n.options?.length) {
            if (n.control === "drop-down" || n.control === "autocomplete" || n.options.length > 12) return n.repeats ? lines(n, true) : select(n);
            if (n.repeats || n.control === "check-box") return lines(n, true);
            if (n.control !== "radio-button" && n.options.length <= 4 && n.options.every((o: any) => o.label.length <= 16)) return seg(n, n.options);
            return lines(n, false);
        }
        switch (n.type) {
            case "boolean": return seg(n, [{ value: "true", label: "Yes" }, { value: "false", label: "No" }]);
            case "text": return `<textarea name="${esc(n.path)}" rows="3"${attrs(n)}>${v}</textarea>`;
            case "quantity": return `<span class="qf-qty"><input type="number" step="any" name="${esc(n.path)}.value" value="${esc(n.qtyValue)}" placeholder="value"${attrs(n)}><input name="${esc(n.path)}.unit" value="${esc(n.qtyUnit)}" placeholder="unit"${n.disabled ? " disabled" : ""}></span>`;
            case "integer": case "decimal":
                if (n.control === "slider") { const lo = n.min ?? 0, hi = n.max ?? 10; return `<span class="qf-slider"><input type="range" name="${esc(n.path)}" min="${esc(lo)}" max="${esc(hi)}" step="${esc(n.step ?? 1)}" value="${v || esc(lo)}"${n.disabled ? " disabled" : ""}><output>${v || "–"}</output></span>`; }
                return `<input type="number" step="${n.type === "integer" ? "1" : "any"}" name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
            case "date": return `<input type="date" name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
            case "dateTime": return `<input type="datetime-local" name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
            case "time": return `<input type="time" name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
            case "url": return `<input type="url" name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
            default: return `<input name="${esc(n.path)}" value="${v}"${attrs(n)}>`;
        }
    };
    const field = (n: any): string => {
        const cls = `qf-field${n.disabled ? " off" : ""}${n.error ? " bad" : ""}`;
        if (n.type === "display" && (n.control === "help" || n.control === "flyover")) {
            // Help text (a site page's narrative) and rule hints: a quiet line under the question; long help opens on click.
            const body = n.md ? Bun.markdown.html(n.md, { tagFilter: true, noHtmlBlocks: true, noHtmlSpans: true } as any).replace(/<a href="[^"]*">([^<]*)<\/a>/g, "$1") : `<p>${esc(n.text)}</p>`;
            const first = String(n.text).split(/\n/)[0]!;
            return n.control === "flyover" ? `<p class="qf-hint${n.disabled ? " off" : ""}">${esc(n.text)}</p>`
                : String(n.text).length > 140 || String(n.text).includes("\n") ? `<details class="qf-help${n.disabled ? " off" : ""}"><summary>${esc(first.length > 140 ? first.slice(0, 137) + "…" : first)}</summary>${body}</details>`
                : `<p class="qf-hint${n.disabled ? " off" : ""}">${esc(n.text)}</p>`;
        }
        if (n.type === "display") return `<p class="qf-display${n.disabled ? " off" : ""}">${esc(n.text)}</p>`;
        return `<div class="${cls}" data-field="${esc(n.linkId)}">${label(n)}${ctl(n)}${err(n)}</div>${(n.children ?? []).length ? `<div class="qf-children">${(n.children as any[]).map(c => block({ kind: "single", item: c })).join("")}</div>` : ""}`;
    };
    const countAnswered = (blocks: any[]): [number, number] => blocks.reduce(([a, t], b) => {
        const nodes = b.kind === "matrix" ? b.rows : b.kind === "row" ? b.items : [b.item];
        for (const n of nodes) {
            if (n.type === "group") { for (const inst of n.instances) { const [x, y] = countAnswered(inst); a += x; t += y; } continue; }
            if (n.type === "display" || n.disabled) continue;
            t++; if (n.value?.length || n.qtyValue) a++;
        }
        return [a, t];
    }, [0, 0]);
    const block = (b: any): string => {
        if (b.kind === "matrix") {
            const cols = b.options as Array<{ value: string; label: string }>;
            return `<table class="qf-matrix"><thead><tr><th></th>${cols.map(o => `<th>${esc(o.label)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((n: any) => `<tr class="${n.error ? "bad" : ""}" data-field="${esc(n.linkId)}"><th scope="row">${label(n)}${err(n)}</th>${cols.map((o, i) => { const opt = n.options[i]; return `<td><label class="qf-mark" title="${esc(o.label)}"><input type="radio" name="${esc(n.path)}" value="${esc(opt?.value ?? o.value)}"${n.value.includes(opt?.value ?? o.value) ? " checked" : ""}${attrs(n)} aria-label="${esc(n.text + ": " + o.label)}"><span></span></label></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
        }
        if (b.kind === "row") return `<div class="qf-row">${b.items.map(field).join("")}</div>`;
        const n = b.item;
        if (n.type === "group") {
            return n.instances.map((inst: any[], i: number) => { const [a, t] = countAnswered(inst); return `<section class="qf-group${n.disabled ? " off" : ""}"><header><span>${label(n)}${n.repeats ? ` <span class="qf-note">#${i + 1}</span>` : ""}</span><span class="qf-count">${a} of ${t}</span></header>${inst.map(block).join("")}</section>`; }).join("")
                + (n.repeats && !n.disabled ? `<button type="submit" class="qf-add" name="add" value="${esc(n.path)}">+ Add ${esc(n.text)}</button>` : "");
        }
        return field(n);
    };
    const blocks = opts.blocks ?? opts.items.map(item => ({ kind: "single", item }));
    const [a, t] = countAnswered(blocks);
    const S = opts.score;
    const pct = S && S.max ? Math.round((S.total / S.max) * 100) : 0;
    const foot = `<div class="qf-foot"><div class="qf-status">${S ? `<span class="qf-score"><b>${S.total}</b> / ${S.max}</span><span class="qf-bar" aria-hidden="true"><i style="width:${pct}%"></i></span><span class="qf-note">${S.answered} of ${S.scored} scored</span>` : `<span class="qf-note">${a} of ${t} answered</span>`}${opts.errorCount ? `<span class="qf-err">${opts.errorCount} to fix</span>` : ""}${opts.saved ? `<span class="qf-ok">Saved ${esc(opts.saved)}</span>` : ""}</div>`
        + `<div class="qf-actions"><button type="submit" class="qf-btn" name="check" value="1">Check</button><button type="submit" class="qf-btn primary" name="save" value="1">Save test response</button></div></div>`;
    return `<form class="qf" hx-post="/fhirStudio/qAction" hx-trigger="change, submit" hx-target="this" hx-swap="outerHTML" data-form="questionnaire" ${csrf}>`
        + `<input type="hidden" name="action" value="form"><input type="hidden" name="project" value="${esc(opts.project)}"><input type="hidden" name="url" value="${esc(opts.url)}">`
        + Object.entries(opts.counts).map(([p, n]) => `<input type="hidden" name="count:${esc(p)}" value="${n}">`).join("")
        + `<div class="qf-sheet">${opts.error ? `<div class="fp-tx-err" role="alert">${esc(opts.error)}</div>` : ""}<p class="qf-hint">Preview — answers stay here unless you save a test response.</p>${blocks.map(block).join("")}</div>`
        + foot
        + `<details class="qf-qr"><summary>QuestionnaireResponse · ${opts.answered} answered${opts.disabled ? ` · ${opts.disabled} hidden by enableWhen` : ""}</summary><pre class="fp-mono">${esc(opts.responseJson)}</pre></details></form>`;
}

/**
 * Draws one Questionnaire page from its model (Questionnaire-first roles)
 *
 * Pure placement: fhir-studio header with a role badge and icon, role note and description, tab strip, then the open
 * tab — definitions/requirements grid (indent by depth, linkId anchors #q-<linkId>, requirement pills, "Not specified"
 * in grey, ART-DECOR source and reused-definition links, used-in counts), a read-only form preview (disabled controls,
 * repeating groups shown twice), the reuse edges table with issue pills, or highlighted JSON.
 * @param opts.crumbs Breadcrumbs
 * @param opts.links Section links
 * @param opts.title Title
 * @param opts.role Library, Module, Scenario or Form
 * @param opts.meta Quiet line
 * @param opts.description Questionnaire.description
 * @param opts.pageHref Link to the site page this Questionnaire was built from (site projects), shown in the intro
 * @param opts.roleNote One line on what this role means
 * @param opts.tab Open tab id
 * @param opts.tabs Tabs with hrefs and counts
 * @param opts.rows Grid rows (defs / reqs tabs)
 * @param opts.showRequirements Show the Requirements column
 * @param opts.form Live form html (fhirStudio.qFormDraw), empty unless the form tab is open
 * @param opts.edit Item editor model, null unless the edit tab is open
 * @param opts.derive New-scenario picker model, null unless the derive tab is open
 * @param opts.usage Reuse edges (usage tab)
 * @param opts.usageDir in — who reuses this; out — what this reuses
 * @param opts.source Highlighted JSON, null unless the json tab is open
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    title: string; role: string; meta: string; description: string; roleNote: string; pageHref?: string;
    tab: string; tabs: Array<{ id: string; label: string; href: string; count?: number }>;
    rows: Array<{ narrativeHtml?: string; pageHref?: string; linkId: string; depth: number; text: string; type: string; answers: string[]; valueSet: string; valueSetHref?: string; required: string; repeats: string; card: string; cardTitle: string; source?: string; reuse?: { label: string; href: string }; usedIn: number; usedBy: Array<{ label: string; role: string; href: string }>; group: boolean; prefix: string; definitionUrl: string; open: boolean }>;
    showRequirements: boolean;
    form: string;
    edit: null | { project: string; url: string; hash: string; types: string[]; rows: Array<{ linkId: string; depth: number; text: string; type: string; required: string; repeats: string; answerValueSet: string; options: string; rules: string; behavior: string; reuse: string; group: boolean }>; groups: string[] };
    derive: null | { project: string; from: string; rows: Array<{ linkId: string; depth: number; text: string; type: string; top: boolean }>; targets: Array<{ url: string; title: string; role: string }> };
    usage: Array<{ fromTitle: string; fromRole: string; fromLinkId: string; fromType: string; fromHref: string; toTitle: string; toRole: string; toLinkId: string; toType: string; toHref: string; kind: string; issues: string[] }>;
    usageDir: string;
    source: null | { lang: string; html: string };
}): string {
    const esc = (text: string) => ctx.fns.w.escape({ text });
    const a = (label: string, href?: string, cls = "") => href ? `<a${cls ? ` class="${cls}"` : ""} href="${esc(href)}" data-canvas-open="replace">${esc(label)}</a>` : `<span${cls ? ` class="${cls}"` : ""}>${esc(label)}</span>`;
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links });
    const tabs = ctx.fns.fhirStudio.headDraw({ crumbs: [], title: "", meta: "", links: [], tabs: opts.tabs, active: opts.tab, tabStyle: "tertiary" });
    const intro = `<div class="fp-q-intro fp-chain"><span class="fp-q-role fp-q-r-${esc(opts.role.toLowerCase())}">${ctx.fns.fhirStudio.qIconDraw({ role: opts.role })}${esc(opts.role)}</span><span class="fp-muted fp-xs">${esc(opts.roleNote)}</span>${opts.pageHref ? `<a class="fp-xs" href="${esc(opts.pageHref)}" data-canvas-open="replace">Read the page in the site →</a>` : ""}${opts.description ? `<p>${esc(opts.description)}</p>` : ""}</div>`;
    const pill = (v: string) => `<span class="fp-pill${v === "Not specified" ? " fp-q-ns" : v === "required" || v === "repeats" ? " fp-q-strong" : ""}">${esc(v)}</span>`;
    let body = "";
    if (opts.tab === "defs" || opts.tab === "reqs") {
        const iconOf = (t: string) => t === "group" ? "backbone" : t === "quantity" || t === "attachment" || t === "reference" ? "complex" : t === "choice" || t === "open-choice" || t === "coding" ? "reference" : "primitive";
        const icon = (k: string) => `<svg width="16" height="17" viewBox="0 0 16 17" fill="none" aria-hidden="true">${ICONS[k] ?? ICONS.primitive}</svg>`;
        const rows = opts.rows.map((r, i) => {
            const rid = `fp-sel-${i}`, hit = `<label for="${rid}" class="fp-hit" aria-label="Details of ${esc(r.linkId)}"></label>`;
            const name = `<div class="fp-guide">${icon(iconOf(r.type))}<span title="${esc(r.linkId)}">${esc(r.linkId)}</span></div>`;
            const flags = [
                r.reuse ? `<span class="fp-flag fp-c" title="Reuses ${esc(r.reuse.label)}">↳</span>` : "",
                r.source ? `<span class="fp-flag fp-ms" title="ART-DECOR source">AD</span>` : "",
                r.usedIn ? `<span class="fp-flag" title="Reused by ${r.usedIn} item(s)">×${r.usedIn}</span>` : "",
            ].join("");
            const type = r.group ? `<span class="fp-muted">${esc(r.text)}</span>`
                : `<b class="fp-q-t">${esc(r.type)}</b>${r.valueSet ? `<span class="fp-vs">(${a(r.valueSet, r.valueSetHref)})</span>` : ""}${r.answers.length ? `<span class="fp-vs">(${esc(r.answers.slice(0, 4).join(" | "))}${r.answers.length > 4 ? " …" : ""})</span>` : ""}<span class="fp-q-txt">${esc(r.text)}</span>${r.narrativeHtml ? `<div class="fp-q-narr">${r.narrativeHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180)}</div>` : ""}`;
            const sec = (title: string, inner: string) => inner ? `<section class="fp-dsec"><h4>${esc(title)}</h4>${inner}</section>` : "";
            const pillR = (t: string) => `<span class="fp-pill${t === "Not specified" ? " fp-q-ns" : ""}">${esc(t)}</span>`;
            const drawer = `<div class="fp-dr"><header class="fp-dr-h"><div><div class="fp-dr-path">${esc(r.linkId)}</div><div class="fp-dr-from">${esc(r.type)} · ${esc(opts.role)}</div></div><div class="fp-dr-act"><label for="fp-sel-none" class="fp-dr-x" title="Close">✕</label></div></header>`
                + (r.text ? `<section class="fp-dsec fp-dr-lead">${r.prefix ? esc(r.prefix) + " " : ""}${esc(r.text)}</section>` : "")
                + (r.narrativeHtml ? `<section class="fp-dsec fp-q-narr-full">${r.narrativeHtml}</section>` : "")
                + (r.pageHref ? `<section class="fp-dsec"><a href="${esc(r.pageHref)}" data-canvas-open="replace">Open the page in the site →</a></section>` : "")
                + sec("Requirements", `${pillR(r.required)}${pillR(r.repeats)}<div class="fp-dr-note">${esc(r.cardTitle)}</div>`)
                + sec("Answers", (r.valueSet ? `<div class="fp-dr-vs">${a(r.valueSet, r.valueSetHref)}</div>` : "") + (r.answers.length ? r.answers.map(x => `<span class="fp-pill">${esc(x)}</span>`).join("") : ""))
                + sec("Reused definition", r.reuse ? `<div>${a(r.reuse.label, r.reuse.href)}</div><div class="fp-mono fp-dr-url">${esc(r.definitionUrl)}</div><div class="fp-dr-note">Copied from the source item; changes there do not flow here.</div>` : "")
                + sec("Source in ART-DECOR", r.source ? (/^https?:\/\//.test(r.source) ? `<a href="${esc(r.source)}" target="_blank" rel="noopener" class="fp-dr-url">${esc(r.source)}</a>` : esc(r.source)) : "")
                + sec(`Used by · ${r.usedBy.length}`, r.usedBy.map(u => `<div>${a(u.label, u.href)} <span class="fp-pill">${esc(u.role)}</span></div>`).join(""))
                + `</div>`;
            return `<tr id="q-${esc(r.linkId)}"${r.group ? ' class="fp-q-group"' : ""}><td class="fp-n" style="--d:${r.depth}"><input type="radio" name="fp-sel" id="${rid}" class="fp-sel"${r.open ? " checked" : ""}>${hit}${name}</td>`
                + `<td class="fp-cd">${hit}<span class="fp-card${r.card === "—" ? " fp-q-ns" : r.card.startsWith("1") || r.card.endsWith("*") ? " fp-chg" : ""}" title="${esc(r.cardTitle)}">${esc(r.card)}</span></td>`
                + `<td class="fp-flags">${hit}${flags}</td><td class="fp-ty">${hit}${type}</td><td class="fp-ds">${drawer}</td></tr>`;
        }).join("");
        body = `<input type="radio" name="fp-sel" id="fp-sel-none" class="fp-sel" checked><table class="fp-tree"><tbody>${rows || `<tr><td colspan="5" class="fp-empty">No items.</td></tr>`}</tbody></table>`;
    } else if (opts.form) {
        body = opts.form;
    } else if (opts.edit) {
        const E = opts.edit;
        const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
        const hid = (extra: Record<string, string>) => Object.entries({ action: "item", project: E.project, url: E.url, hash: E.hash, ...extra }).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join("");
        const tri = (name: string, v: string) => `<select name="${name}" aria-label="${name}"><option value=""${v === "" ? " selected" : ""}>—</option><option value="true"${v === "true" ? " selected" : ""}>yes</option><option value="false"${v === "false" ? " selected" : ""}>no</option></select>`;
        const typeSel = (v: string) => `<select name="type" aria-label="type">${E.types.map(t => `<option${t === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
        const form = (extra: Record<string, string>, inner: string, cls = "fp-q-erow") => `<form class="${cls}" hx-post="/fhirStudio/qAction" hx-target="find .fp-q-st" hx-swap="innerHTML" ${csrf}>${hid(extra)}${inner}<span class="fp-q-st"></span></form>`;
        const rows = E.rows.map(r => `<li class="fp-q-eitem" style="--d:${r.depth}">` + form({ op: "update", linkId: r.linkId },
            `<span class="fp-mono fp-q-eid">${esc(r.linkId)}</span><input name="text" value="${esc(r.text)}" aria-label="text">${typeSel(r.type)}<label class="fp-xs">req ${tri("required", r.required)}</label><label class="fp-xs">rep ${tri("repeats", r.repeats)}</label><input name="answerValueSet" value="${esc(r.answerValueSet)}" placeholder="answerValueSet url" aria-label="answer value set"><button type="submit" class="fp-q-btn">Save</button>`
            + `<details class="fp-q-more"${r.options || r.rules ? " open" : ""}><summary class="fp-xs fp-muted">answers & conditions</summary>`
            + `<label class="fp-xs">Answers <input name="options" value="${esc(r.options)}" placeholder="code=Display; system#code=Display; plain text" aria-label="answer options"></label>`
            + `<label class="fp-xs">Show when <input name="rules" value="${esc(r.rules)}" placeholder="smoke = true; age >= 18" aria-label="enableWhen"></label>`
            + `<label class="fp-xs">match <select name="behavior" aria-label="enable behavior"><option value="all"${r.behavior !== "any" ? " selected" : ""}>all</option><option value="any"${r.behavior === "any" ? " selected" : ""}>any</option></select></label></details>`)
            + `<span class="fp-q-eops">${["up", "down", "remove"].map(op => form({ op, linkId: r.linkId }, `<button type="submit" class="fp-q-btn fp-q-mini" title="${op}">${op === "up" ? "↑" : op === "down" ? "↓" : "✕"}</button>`, "fp-q-inline")).join("")}</span>`
            + (r.reuse ? `<span class="fp-xs fp-muted fp-q-reuse">↳ ${esc(r.reuse)}</span>` : "") + `</li>`).join("");
        const add = form({ op: "add" }, `<input name="linkId" placeholder="new linkId" required pattern="[A-Za-z0-9._-]{1,64}" aria-label="new linkId"><input name="text" placeholder="question text" aria-label="text">${typeSel("string")}<select name="parent" aria-label="parent"><option value="">top level</option>${E.groups.map(g => `<option value="${esc(g)}">in ${esc(g)}</option>`).join("")}</select><button type="submit" class="fp-btn fp-primary">+ Add item</button>`, "fp-q-erow fp-q-add");
        body = `<div class="fp-wrap"><div class="fp-q-edit"><div class="fp-xs fp-muted fp-q-help">Each Save writes the draft (hash-checked) and redraws this tab. Answers: <code>code=Display; system#code=Display</code>. Show when: <code>linkId op value</code>, ops = != &gt; &lt; &gt;= &lt;= exists.</div><ul class="fp-rlist fp-q-list">${rows || `<li class="fp-empty">No items yet — add the first one below.</li>`}</ul>${add}</div></div>`;
    } else if (opts.derive) {
        const D = opts.derive;
        const csrf = `hx-headers='js:{"x-csrf-token": document.querySelector("meta[name=csrf-token]")?.content || ""}'`;
        const tri = (name: string) => `<select name="${name}"><option value="">—</option><option value="true">yes</option><option value="false">no</option></select>`;
        const rows = D.rows.map(r => r.top
            ? `<li class="fp-q-pick"><label class="fp-rn"><input type="checkbox" name="pick" value="${esc(r.linkId)}"> <span class="fp-mono">${esc(r.linkId)}</span></label><span class="fp-rd"><span class="fp-rdesc">${esc(r.text)}</span></span><span class="fp-rt fp-mono">${esc(r.type)}</span><label class="fp-xs fp-muted">required ${tri(`req:${r.linkId}`)}</label><label class="fp-xs fp-muted">repeats ${tri(`rep:${r.linkId}`)}</label></li>`
            : `<li class="fp-q-sub" style="--d:${r.depth}"><span class="fp-rn fp-mono fp-muted">${esc(r.linkId)}</span><span class="fp-rd">${esc(r.text)}</span><span class="fp-rt fp-mono">${esc(r.type)}</span></li>`).join("");
        body = `<div class="fp-wrap"><form class="fp-q-derive" hx-post="/fhirStudio/qAction" hx-target="find .fp-q-st" hx-swap="innerHTML" ${csrf}><input type="hidden" name="action" value="derive"><input type="hidden" name="project" value="${esc(D.project)}"><input type="hidden" name="from" value="${esc(D.from)}">`
            + `<div class="fp-toolbar"><select class="fp-select" name="into" aria-label="target"><option value="">New scenario</option>${D.targets.map(t => `<option value="${esc(t.url)}">Add to ${esc(t.role)}: ${esc(t.title)}</option>`).join("")}</select><input class="fp-input" name="id" placeholder="id, e.g. vaccination-school" pattern="[A-Za-z0-9.-]{1,64}" aria-label="new id"><input class="fp-input" name="title" placeholder="title" aria-label="title"><button type="submit" class="fp-btn fp-primary">Create from selected</button></div><div class="fp-q-st"></div>`
            + `<div class="fp-xs fp-muted fp-q-note">Pick definitions and set what this use case requires. Items are copied with <code>item.definition = source#linkId</code>; group children come along.</div>`
            + `<ul class="fp-rlist fp-q-list">${rows}</ul></form></div>`;
    } else if (opts.tab === "usage") {
        const rows = opts.usage.map(e => `<li class="fp-r2">${opts.usageDir === "in"
                ? `<span class="fp-rn">${a(`${e.fromTitle}`, e.fromHref)}</span><span class="fp-rd"><span class="fp-rs">#${esc(e.fromLinkId)}</span><span class="fp-rdesc">${esc(e.kind === "subQuestionnaire" ? "includes the module" : `reuses #${e.toLinkId}`)}</span></span><span class="fp-rt">${esc(e.fromRole)}</span>`
                : `<span class="fp-rn"><span class="fp-mono">#${esc(e.fromLinkId)}</span></span><span class="fp-rd"><span class="fp-rdesc">${esc(e.kind === "subQuestionnaire" ? "includes" : "from")} ${a(`${e.toTitle}${e.toLinkId ? " #" + e.toLinkId : ""}`, e.toHref)}</span></span>${e.toRole ? `<span class="fp-rt">${esc(e.toRole)}</span>` : ""}`}`
            + `${e.issues.length ? e.issues.map(i => `<span class="fp-pill fp-q-issue">${esc(i)}</span>`).join("") : `<span class="fp-q-okmark" title="only narrows its source">✓</span>`}</li>`).join("");
        body = `<div class="fp-wrap">` + (rows ? `<div class="fp-toolbar"><span class="fp-summary">${opts.usage.length} ${opts.usageDir === "in" ? "items in other questionnaires reuse these definitions" : "items reuse a definition"} · ${opts.usage.reduce((n, e) => n + e.issues.length, 0)} issues</span></div><ul class="fp-rlist fp-q-list">${rows}</ul>`
            : `<div class="fp-empty">${opts.usageDir === "in" ? "No questionnaire reuses these definitions yet — open New scenario to make one." : "This questionnaire reuses no definitions."}</div>`) + `</div>`;
    } else if (opts.source) {
        body = `<div class="fp-src">${opts.source.html}</div>`;
    }
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${intro}${tabs}<div class="fp-body">${body}</div></section>`;
}

const ICONS: Record<string, string> = {
 "resource": "<path d=\"M13.9974 11.167H11.3307C10.9625 11.167 10.6641 11.4655 10.6641 11.8337V14.5003C10.6641 14.8685 10.9625 15.167 11.3307 15.167H13.9974C14.3656 15.167 14.6641 14.8685 14.6641 14.5003V11.8337C14.6641 11.4655 14.3656 11.167 13.9974 11.167Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M4.66927 11.167H2.0026C1.63441 11.167 1.33594 11.4655 1.33594 11.8337V14.5003C1.33594 14.8685 1.63441 15.167 2.0026 15.167H4.66927C5.03746 15.167 5.33594 14.8685 5.33594 14.5003V11.8337C5.33594 11.4655 5.03746 11.167 4.66927 11.167Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M9.33333 1.83301H6.66667C6.29848 1.83301 6 2.13148 6 2.49967V5.16634C6 5.53453 6.29848 5.83301 6.66667 5.83301H9.33333C9.70152 5.83301 10 5.53453 10 5.16634V2.49967C10 2.13148 9.70152 1.83301 9.33333 1.83301Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M3.33594 11.1667V9.16667C3.33594 8.98986 3.40618 8.82029 3.5312 8.69526C3.65622 8.57024 3.82579 8.5 4.0026 8.5H12.0026C12.1794 8.5 12.349 8.57024 12.474 8.69526C12.599 8.82029 12.6693 8.98986 12.6693 9.16667V11.1667\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M8 8.49967V5.83301\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />",
 "backbone": "<path d=\"M4.0026 9.83333L4.96927 7.9C5.08058 7.6791 5.25114 7.49353 5.46189 7.36402C5.67263 7.23451 5.91525 7.16618 6.1626 7.16667H13.3359M13.3359 7.16667C13.5396 7.16631 13.7407 7.21262 13.9237 7.30206C14.1067 7.39149 14.2668 7.52166 14.3917 7.68258C14.5165 7.8435 14.6029 8.03089 14.6441 8.23037C14.6853 8.42985 14.6802 8.63611 14.6293 8.83333L13.5959 12.8333C13.5219 13.1199 13.3547 13.3738 13.1205 13.5548C12.8864 13.7359 12.5986 13.8339 12.3026 13.8333H2.66927C2.31565 13.8333 1.97651 13.6929 1.72646 13.4428C1.47641 13.1928 1.33594 12.8536 1.33594 12.5V3.83333C1.33594 3.1 1.93594 2.5 2.66927 2.5H5.28927C5.50888 2.50114 5.72481 2.5565 5.91787 2.66117C6.11094 2.76585 6.27515 2.91659 6.39594 3.1L6.9426 3.9C7.06339 4.08341 7.22761 4.23415 7.42067 4.33883C7.61373 4.4435 7.82966 4.49886 8.04927 4.5H12.0026C12.3562 4.5 12.6954 4.64048 12.9454 4.89052C13.1955 5.14057 13.3359 5.47971 13.3359 5.83333V7.16667Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />",
 "primitive": "<path d=\"M3.33594 2.74969H4.0026C4.53304 2.74969 5.04175 2.96041 5.41682 3.33548C5.79189 3.71055 6.0026 4.21926 6.0026 4.74969C6.0026 4.21926 6.21332 3.71055 6.58839 3.33548C6.96346 2.96041 7.47217 2.74969 8.0026 2.74969H8.66927\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M8.66927 13.4163H8.0026C7.47217 13.4163 6.96346 13.2056 6.58839 12.8305C6.21332 12.4555 6.0026 11.9468 6.0026 11.4163C6.0026 11.9468 5.79189 12.4555 5.41682 12.8305C5.04175 13.2056 4.53304 13.4163 4.0026 13.4163H3.33594\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M3.33594 10.7497H2.66927C2.31565 10.7497 1.97651 10.6092 1.72646 10.3591C1.47641 10.1091 1.33594 9.76994 1.33594 9.41632V6.74965C1.33594 6.39603 1.47641 6.05689 1.72646 5.80685C1.97651 5.5568 2.31565 5.41632 2.66927 5.41632H3.33594\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M8.66406 5.41632H13.3307C13.6844 5.41632 14.0235 5.5568 14.2735 5.80685C14.5236 6.05689 14.6641 6.39603 14.6641 6.74965V9.41632C14.6641 9.76994 14.5236 10.1091 14.2735 10.3591C14.0235 10.6092 13.6844 10.7497 13.3307 10.7497H8.66406\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M6 4.74969V11.4164\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />",
 "reference": "<path d=\"M10 2.08301H14V6.08301\" stroke=\"#2278E1\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M6.66406 9.41634L13.9974 2.08301\" stroke=\"#2278E1\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M12 8.74967V12.7497C12 13.1033 11.8595 13.4424 11.6095 13.6925C11.3594 13.9425 11.0203 14.083 10.6667 14.083H3.33333C2.97971 14.083 2.64057 13.9425 2.39052 13.6925C2.14048 13.4424 2 13.1033 2 12.7497V5.41634C2 5.06272 2.14048 4.72358 2.39052 4.47353C2.64057 4.22348 2.97971 4.08301 3.33333 4.08301H7.33333\" stroke=\"#2278E1\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />",
 "complex": "<g><path d=\"M3.91406 5.77679L8.00281 8.08304L12.0793 5.77691\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M8 12.6996V8.08301\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /><path d=\"M14 5.41636C13.9998 5.18254 13.938 4.9529 13.821 4.75047C13.704 4.54803 13.5358 4.37993 13.3333 4.26302L8.66667 1.59636C8.46397 1.47933 8.23405 1.41772 8 1.41772C7.76595 1.41772 7.53603 1.47933 7.33333 1.59636L2.66667 4.26302C2.46418 4.37993 2.29599 4.54803 2.17897 4.75047C2.06196 4.9529 2.00024 5.18254 2 5.41636V10.7497C2.00024 10.9835 2.06196 11.2132 2.17897 11.4156C2.29599 11.618 2.46418 11.7861 2.66667 11.903L7.33333 14.5697C7.53603 14.6867 7.76595 14.7483 8 14.7483C8.23405 14.7483 8.46397 14.6867 8.66667 14.5697L13.3333 11.903C13.5358 11.7861 13.704 11.618 13.821 11.4156C13.938 11.2132 13.9998 10.9835 14 10.7497V5.41636Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" /></g>",
 "extension": "<path d=\"M7.84809 1.125L9.77102 5.02065L14.0712 5.64918L10.9596 8.67983L11.694 12.9613L7.84809 10.9388L4.00222 12.9613L4.73654 8.67983L1.625 5.64918L5.92515 5.02065L7.84809 1.125Z\" stroke=\"#D72710\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />",
 "choice": "<g><path d=\"M1.21109 6.84206C1.04758 7.0054 0.917866 7.19937 0.829365 7.41287C0.740865 7.62638 0.695313 7.85523 0.695312 8.08635C0.695313 8.31747 0.740865 8.54632 0.829365 8.75983C0.917866 8.97333 1.04758 9.1673 1.21109 9.33064L6.7502 14.8698C6.91354 15.0333 7.10751 15.163 7.32101 15.2515C7.53452 15.34 7.76337 15.3855 7.99449 15.3855C8.22561 15.3855 8.45446 15.34 8.66797 15.2515C8.88147 15.163 9.07544 15.0333 9.23878 14.8698L14.7779 9.33064C14.9414 9.1673 15.0711 8.97333 15.1596 8.75983C15.2481 8.54632 15.2937 8.31747 15.2937 8.08635C15.2937 7.85523 15.2481 7.62638 15.1596 7.41287C15.0711 7.19937 14.9414 7.0054 14.7779 6.84206L9.23878 1.30295C9.07544 1.13944 8.88147 1.00972 8.66797 0.921223C8.45446 0.832723 8.22561 0.78717 7.99449 0.78717C7.76337 0.78717 7.53452 0.832723 7.32101 0.921223C7.10751 1.00972 6.91354 1.13944 6.7502 1.30295L1.21109 6.84206Z\" stroke=\"#2278E1\" stroke-width=\"1.25\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M8.18179 5.7278C7.86175 5.67291 7.5326 5.73305 7.25265 5.89758C6.9727 6.06211 6.76001 6.32041 6.65225 6.62673C6.53771 6.95235 6.18089 7.12346 5.85527 7.00891C5.52965 6.89437 5.35854 6.53754 5.47309 6.21192C5.6788 5.62713 6.08484 5.13402 6.6193 4.81992C7.15375 4.50581 7.78212 4.391 8.39312 4.4958C9.00411 4.6006 9.5583 4.91826 9.95753 5.39251C10.3567 5.8667 10.5752 6.46684 10.5743 7.08667C10.574 8.08475 9.83365 8.74761 9.29602 9.10602C9.00813 9.29795 8.72468 9.43923 8.51567 9.53213C8.41028 9.57897 8.32158 9.61449 8.25777 9.6388C8.08575 9.70433 8.22306 9.66463 8.14777 9.67866C8.20338 9.66012 8.22643 9.6509 8.14777 9.67866C7.8203 9.78781 7.46556 9.6111 7.35641 9.28364C7.2474 8.9566 7.42377 8.60314 7.75042 8.49349L7.75172 8.49305L7.76242 8.4893C7.77295 8.48555 7.79005 8.47935 7.81278 8.47069C7.85834 8.45333 7.92589 8.42635 8.008 8.38986C8.17399 8.31609 8.39054 8.20737 8.60265 8.06596C9.0649 7.7578 9.32434 7.42087 9.32434 7.08599C9.32482 6.76127 9.21037 6.44593 9.00125 6.19751C8.79213 5.94909 8.50184 5.7827 8.18179 5.7278Z\" fill=\"#2278E1\"></path><path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M7.375 11.7526C7.375 11.4074 7.65482 11.1276 8 11.1276H8.00667C8.35184 11.1276 8.63167 11.4074 8.63167 11.7526C8.63167 12.0978 8.35184 12.3776 8.00667 12.3776H8C7.65482 12.3776 7.375 12.0978 7.375 11.7526Z\" fill=\"#2278E1\"></path></g>",
 "slice": "<path d=\"M8 2.5 13.5 8.5 8 14.5 2.5 8.5Z\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linejoin=\"round\"/><path d=\"M8 5.5v6\" stroke=\"currentColor\" stroke-width=\"1.25\" stroke-linecap=\"round\"/>"
};


/**
 * Draws one canonical resource page from its model
 *
 * Pure placement, Aidbox IG-browser look: breadcrumb bar, title block (name + canonical|version), the key fields
 * folded in a details row, a tertiary tab strip (Differential / Snapshot / JSON …), then the open tab — the element
 * tree of a StructureDefinition like Aidbox fhir-structure-view (indent guides, Aidbox type icons, S/Σ/?!/C flags,
 * cardinality, types with profile/target links, binding with strength, fixed value, short), a ValueSet compose,
 * a zebra code table, or the JSON text.
 * @param opts.crumbs Breadcrumbs
 * @param opts.title Resource title
 * @param opts.meta Quiet line: type and canonical
 * @param opts.links Section links
 * @param opts.search Header canonical search box (project, package scope, placeholder)
 * @param opts.tab Id of the open tab
 * @param opts.tabs Tabs with hrefs
 * @param opts.fields Key fields, values final; href when the value is a canonical in the project
 * @param opts.chain Inheritance chain from the root base to this profile, labels final; href when the base is in the project
 * @param opts.elements Element tree rows, null unless a StructureDefinition tree tab is open
 * @param opts.compose ValueSet compose parts, null unless the Compose tab is open
 * @param opts.codes Code table, null unless a Codes/Concepts tab is open
 * @param opts.server txTableDraw model of the terminology-server expansion, null unless the Server tab is open
 * @param opts.source The resource as highlighted JSON or YAML (final Shiki HTML), null unless that tab is open
 * @param opts.usedBy Profiles, extensions and value sets of the project that refer to this ValueSet, CodeSystem or StructureDefinition (derivation, type profile, reference target), with the element or compose part where; null unless the Used by tab is open
 * @param opts.examples Example instances from the packages' example/ folders that claim this profile (or are of this base type), with links to the example or bundle view; null unless the Examples tab is open
 * @param opts.narrative text.status and the cleaned text.div html, null unless the Narrative tab is open
 * @param opts.filter GET filter form: action and hidden fields
 */
export default function (ctx: Context, _session: Session | null, opts: {
    crumbs: Array<{ label: string; href?: string }>;
    title: string;
    meta: string;
    links: Array<{ id: string; label: string; href: string; active: boolean }>;
    search?: { project: string; package?: string; placeholder: string };
    tab: string;
    tabs: Array<{ id: string; label: string; href: string }>;
    fields: Array<{ key: string; value: string; href?: string }>;
    chain: Array<{ label: string; title: string; href?: string; current: boolean }>;
    elements: null | {
        summary: string; q: string;
        rows: Array<{
            id: string; depth: number; name: string; icon: string; inDiff: boolean; muted: boolean;
            flags: string[]; flagTitle: string; card: string; cardChanged: boolean; removed: boolean;
            types: Array<{ code: string; href?: string; profiles: Array<{ label: string; href?: string }>; targets: Array<{ label: string; href?: string }> }>;
            typeNote: string;
            binding: null | { strength: string; label: string; href?: string };
            value: string; short: string; slicing: string;
            drawer: {
                path: string; origin: string; cardChange: string; basePath: string; short: string; link: string; open: boolean;
                match: null | { kind: string; type: string; codings: Array<{ system: string; code: string; display: string }>; text: string };
                slicing: null | { discriminators: Array<{ type: string; path: string }>; rules: string; rulesText: string; ordered: boolean; description: string };
                sliceName: string;
                binding: null | { strength: string; strengthText: string; label: string; url: string; href?: string; description: string; additional?: Array<{ purpose: string; purposeText: string; valueSet: string; label: string; href?: string; documentation: string; shortDoc: string; any: boolean }> };
                definitionHtml: string; requirementsHtml: string; commentHtml: string; aliases: string[]; missing: string; maxLength: string; modifierReason: string;
                rules: Array<{ key: string; severity: string; human: string; expression: string }>;
                extensions: string[];
                mappings: Array<{ label: string; map: string; empty: boolean }>;
                examples: string[];
                inExamples?: null | { total: number; rows: Array<{ value: string; note: string; variant: string; count: number; files: Array<{ label: string; href: string }> }> };
            };
        }>;
    };
    compose: null | {
        parts: Array<{ kind: string; system: string; systemHref?: string; version: string; valueSets: Array<{ label: string; url: string; href?: string }>; filters: string[]; concepts: Array<{ code: string; display: string }>; note: string }>;
        expansion: string;
    };
    codes: null | {
        q: string; summary: string; notes: string[]; showSystem: boolean; showDefinition: boolean;
        rows: Array<{ code: string; display: string; systemLabel: string; systemHref?: string; definition: string; depth: number }>;
    };
    server?: any;
    source: null | { lang: string; html: string };
    narrative?: null | { status: string; html: string };
    usedBy?: null | { q: string; summary: string; rows: Array<{ kind: string; label: string; title: string; href?: string; pkg: string; where: string[] }>; prevHref?: string; nextHref?: string };
    examples?: null | { q: string; summary: string; groups: Array<{ label: string; rows: Array<{ title: string; file: string; note: string; pkg: string; href: string; status?: string; statusText?: string }> }> };
    filter: { action: string; hidden: Array<{ name: string; value: string }> };
}): string {

    const esc = (text: string) => ctx.fns.w.escape({ text });
    const a = (label: string, href?: string) => href ? `<a href="${esc(href)}" data-canvas-open="replace">${esc(label)}</a>` : `<span>${esc(label)}</span>`;
    const head = ctx.fns.fhirStudio.headDraw({ crumbs: opts.crumbs, title: opts.title, meta: opts.meta, links: opts.links, search: opts.search });
    const tabs = ctx.fns.fhirStudio.headDraw({ crumbs: [], title: "", meta: "", links: [], tabs: opts.tabs, active: opts.tab, tabStyle: "tertiary" });
    const chain = opts.chain.length > 1 ? `<nav class="fp-chain" aria-label="Inheritance">${opts.chain.map(c => c.current ? `<b title="${esc(c.title)}">${esc(c.label)}</b>` : c.href ? `<a href="${esc(c.href)}" title="${esc(c.title)}" data-canvas-open="replace">${esc(c.label)}</a>` : `<span title="${esc(c.title)}">${esc(c.label)}</span>`).join(`<i aria-hidden="true">›</i>`)}</nav>` : "";
    const fields = opts.fields.length ? `<details class="fp-meta"><summary>Details · ${opts.fields.length} fields</summary><table class="fp-kvt"><tbody>${opts.fields.map(f => `<tr><th scope="row">${esc(f.key)}</th><td>${f.href ? a(f.value, f.href) : esc(f.value)}</td></tr>`).join("")}</tbody></table></details>` : "";
    const searchIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;
    const filter = (q: string, placeholder: string, summary: string) => `<form class="fp-filter" method="get" action="${esc(opts.filter.action)}">`
        + opts.filter.hidden.map(h => `<input type="hidden" name="${esc(h.name)}" value="${esc(h.value)}">`).join("")
        + `<label class="fp-search">${searchIcon}<span class="fp-sr">Filter</span><input type="search" name="q" value="${esc(q)}" placeholder="${esc(placeholder)}" autocomplete="off"></label><span class="fp-summary">${esc(summary)}</span></form>`;
    const icon = (k: string) => `<svg width="16" height="17" viewBox="0 0 16 17" fill="none" role="img" aria-label="${esc(k)}"><title>${esc(k)}</title>${ICONS[k] ?? ICONS.complex}</svg>`;
    const flagTitle: Record<string, string> = { S: "Must be supported", "Σ": "Part of the summary set", "?!": "Modifying element", C: "Constraints" };
    let body = "";
    if (opts.elements) {
        const E = opts.elements;
        const rows = E.rows.map((r, i) => {
            const name = `<div class="fp-guide">${icon(r.icon)}<span title="${esc(r.id)}">${esc(r.name)}</span></div>`;
            const flags = r.flags.map(f => `<span class="fp-flag${f === "S" ? " fp-ms" : f === "C" ? " fp-c" : ""}" title="${esc(f === "C" && r.flagTitle ? r.flagTitle : flagTitle[f] ?? f)}">${esc(f)}</span>`).join("");
            const types = r.typeNote ? `<span class="fp-muted">${esc(r.typeNote)}</span>` : r.types.map(t => {
                const sub = [...t.profiles, ...t.targets];
                return `${a(t.code, t.href)}${sub.length ? `(${sub.map(p => a(p.label, p.href)).join(" | ")})` : ""}`;
            }).join(" | ") + (r.binding ? `<span class="fp-vs" title="${esc(r.binding.strength)} binding">(${a(r.binding.label, r.binding.href)})</span>` : "");
            const D = r.drawer;
            const sec = (title: string, inner: string, cls = "") => inner ? `<section class="fp-dsec${cls ? " " + cls : ""}"><h4>${esc(title)}</h4>${inner}</section>` : "";
            const pill = (t: string, cls = "") => `<span class="fp-pill${cls ? " " + cls : ""}">${esc(t)}</span>`;
            const field = (label: string, inner: string) => inner ? `<div class="fp-dr-kv"><span>${esc(label)}</span><div>${inner}</div></div>` : "";
            const realMaps = D.mappings.filter(mm => !mm.empty);
            const desc = [
                `<div class="fp-dr">`,
                `<header class="fp-dr-h"><div><div class="fp-dr-path">${esc(D.path)}</div><div class="fp-dr-from">${esc(D.origin)}${D.basePath ? ` · base <span class="fp-mono">${esc(D.basePath)}</span>` : ""}${D.cardChange ? ` · <span class="fp-dr-chg">${esc(D.cardChange)}</span>` : ""}</div></div><div class="fp-dr-act"><a href="${esc(D.link)}" data-canvas-open="replace" title="Link to this element">🔗</a><label for="fp-sel-none" class="fp-dr-x" title="Close">✕</label></div></header>`,
                D.short ? `<section class="fp-dsec fp-dr-lead">${esc(D.short)}</section>` : "",
                D.match ? sec(`Must match · ${D.match.kind}`, `<div class="fp-dr-box"><div class="fp-dr-type">${esc(D.match.type)}</div>${D.match.codings.length ? D.match.codings.map(c => `<div class="fp-code"><span class="fp-code-c">${esc(c.code)}</span>${c.display ? `<span class="fp-code-d">${esc(c.display)}</span>` : ""}<span class="fp-code-s">${esc(c.system)}</span></div>`).join("") : `<div class="fp-mono">${esc(D.match.text)}</div>`}</div><div class="fp-dr-note">${D.match.kind === "fixed" ? "The value must be exactly this." : "The value must contain at least this; more is allowed."}</div>`) : "",
                D.slicing ? sec("Slicing", `<div class="fp-dr-box"><div class="fp-dr-kv2"><span>Told apart by</span><div>${D.slicing.discriminators.map(d => `<span class="fp-pill">${esc(d.type)}</span> <span class="fp-mono">${esc(d.path)}</span>`).join("<br>") || "—"}</div><span>Rules</span><div>${pill(D.slicing.rules)}${D.slicing.ordered ? pill("ordered") : ""} <span class="fp-dr-note">${esc(D.slicing.rulesText)}</span></div></div></div>${D.slicing.description ? `<div class="fp-dr-note">${esc(D.slicing.description)}</div>` : ""}`) : "",
                D.sliceName ? sec("Slice", `<span class="fp-pill fp-mono">:${esc(D.sliceName)}</span>`) : "",
                D.binding ? sec("Terminology", `<div class="fp-dr-box fp-dr-bind"><div>${pill(D.binding.strength, "fp-s-" + D.binding.strength)}<span class="fp-dr-note">${esc(D.binding.strengthText)}</span></div>${D.binding.label ? `<div class="fp-dr-vs">${a(D.binding.label, D.binding.href)}</div><div class="fp-mono fp-dr-url">${esc(D.binding.url)}</div>` : ""}</div>${D.binding.description ? `<div class="fp-dr-note">${esc(D.binding.description)}</div>` : ""}${D.binding.additional?.length ? `<div class="fp-dr-add"><div class="fp-dr-add-h">Additional bindings</div>${D.binding.additional.map(x => `<div class="fp-dr-box fp-dr-addb"><div>${pill(x.purpose, "fp-p-" + x.purpose)}<span class="fp-dr-note">${esc(x.purposeText)}</span></div>${x.label ? `<div class="fp-dr-vs">${a(x.label, x.href)}</div><div class="fp-mono fp-dr-url">${esc(x.valueSet)}</div>` : ""}${x.documentation ? `<div class="fp-dr-note">${esc(x.documentation)}</div>` : ""}</div>`).join("")}</div>` : ""}`) : "",
                sec("Definition", D.definitionHtml ? `<div class="fp-md">${D.definitionHtml}</div>` : ""),
                sec("Comment", D.commentHtml ? `<div class="fp-md">${D.commentHtml}</div>` : ""),
                sec("Why it exists", D.requirementsHtml ? `<div class="fp-md">${D.requirementsHtml}</div>` : ""),
                sec("Modifier", D.modifierReason ? `<div class="fp-dr-warn">⚠ ${esc(D.modifierReason)}</div>` : ""),
                sec("More", [
                    field("If missing", D.missing ? esc(D.missing) : ""),
                    field("Max length", D.maxLength ? esc(D.maxLength) : ""),
                    field("Aliases", D.aliases.map(x => pill(x)).join("")),
                    field("Example", D.examples.length ? `<div class="fp-mono">${D.examples.map(esc).join("<br>")}</div>` : ""),
                ].join("")),
                D.inExamples ? sec("In examples", D.inExamples.rows.length
                    ? D.inExamples.rows.map(v => `<div class="fp-dr-exv"><div class="fp-dr-exv-h"><span class="fp-mono">${esc(v.value)}</span>${v.variant ? ` <span class="fp-pill">${esc(v.variant)}</span>` : ""} <span class="fp-dr-note">×${v.count}</span></div>${v.note ? `<div class="fp-dr-note">${esc(v.note)}</div>` : ""}<div class="fp-dr-exf">${v.files.map(f => a(f.label, f.href)).join(" · ")}</div></div>`).join("")
                    : `<div class="fp-dr-note">Not filled in any of ${D.inExamples.total} example${D.inExamples.total === 1 ? "" : "s"}.</div>`) : "",
                sec("Rules", D.rules.map(c => `<div class="fp-dr-rule"><div class="fp-dr-rule-h">${pill(c.key, "fp-mono")}${c.severity === "warning" ? pill("warning", "fp-s-extensible") : ""}<span>${esc(c.human)}</span></div>${c.expression ? `<code class="fp-dr-expr">${esc(c.expression)}</code>` : ""}</div>`).join("")),
                sec("Extensions on definition", D.extensions.map(x => pill(x)).join("")),
                sec("Mappings", realMaps.length ? `<dl class="fp-dr-maps">${realMaps.map(mm => `<dt>${esc(mm.label)}</dt><dd>${esc(mm.map)}</dd>`).join("")}</dl>` : ""),
                `</div>`,
            ].join("");
            const cls = [r.inDiff ? "fp-diff" : "fp-inh", r.muted ? "fp-off" : "", r.removed ? "fp-removed" : ""].filter(Boolean).join(" ");
            const rid = `fp-sel-${i}`;
            const hit = `<label for="${rid}" class="fp-hit" aria-label="Details of ${esc(r.id)}"></label>`;
            return `<tr${cls ? ` class="${cls}"` : ""}><td class="fp-n" style="--d:${r.depth}"><input type="radio" name="fp-sel" id="${rid}" class="fp-sel"${D.open ? " checked" : ""}>${hit}${name}</td><td class="fp-cd">${hit}<span class="fp-card${r.cardChanged ? " fp-chg" : ""}">${esc(r.card)}</span></td><td class="fp-flags">${hit}${flags}</td><td class="fp-ty">${hit}${types}</td><td class="fp-ds">${desc}</td></tr>`;
        }).join("");
        body = `<input type="radio" name="fp-sel" id="fp-sel-none" class="fp-sel"${E.rows.some(x => x.drawer.open) ? "" : " checked"}><table class="fp-tree${opts.tab === "snap" ? " fp-mark" : ""}"><tbody>${rows || `<tr><td colspan="5" class="fp-empty">No elements found</td></tr>`}</tbody></table>`;
    } else if (opts.compose) {
        const C = opts.compose;
        body = (C.expansion ? `<div class="fp-pad fp-muted fp-xs">${esc(C.expansion)}</div>` : "") + (C.parts.length ? C.parts.map(p => `<div class="fp-part"><header${p.kind === "exclude" ? ' class="fp-ex"' : ""}>${p.kind === "include" ? "Include" : "Exclude"}${p.system ? " · " : ""}${p.systemHref ? a(p.system, p.systemHref) : esc(p.system)}${p.version ? " | " + esc(p.version) : ""}</header>`
            + [p.valueSets.length ? `<div>Value sets: ${p.valueSets.map(v => a(v.label, v.href)).join(", ")}</div>` : "",
               p.filters.length ? `<div>Filters: <span class="fp-mono">${p.filters.map(esc).join(", ")}</span></div>` : "",
               p.note ? `<div class="fp-muted">${esc(p.note)}</div>` : ""].join("")
            + (p.concepts.length ? `<table class="fp-table fp-zebra"><thead><tr><th>Code</th><th>Display</th></tr></thead><tbody>${p.concepts.map(c => `<tr><td class="fp-mono" style="white-space:nowrap">${esc(c.code)}</td><td style="white-space:nowrap">${esc(c.display)}</td></tr>`).join("")}</tbody></table>` : "")
            + `</div>`).join("") : `<div class="fp-empty">No compose.</div>`);
    } else if (opts.codes) {
        const K = opts.codes;
        const rows = K.rows.map(r => `<tr><td class="fp-mono" style="white-space:nowrap;padding-left:${28 + r.depth * 16}px">${esc(r.code)}</td><td style="white-space:nowrap">${esc(r.display)}</td>${K.showSystem ? `<td class="fp-xs">${a(r.systemLabel, r.systemHref)}</td>` : ""}${K.showDefinition ? `<td class="fp-xs fp-muted" style="white-space:normal">${esc(r.definition)}</td>` : ""}</tr>`).join("");
        body = filter(K.q, "Filter by code or display", K.summary)
            + (K.notes.length ? `<div class="fp-pad fp-xs fp-muted">${K.notes.map(esc).join("<br>")}</div>` : "")
            + (rows ? `<table class="fp-table fp-zebra"><thead><tr><th style="padding-left:28px">Code</th><th>Display</th>${K.showSystem ? "<th>System</th>" : ""}${K.showDefinition ? "<th>Definition</th>" : ""}</tr></thead><tbody>${rows}</tbody></table>` : `<div class="fp-empty">No codes.</div>`)
            + `<div class="fp-footer">${esc(K.summary)}</div>`;
    } else if (opts.server) {
        body = ctx.fns.fhirStudio.txTableDraw(opts.server);
    } else if (opts.usedBy) {
        const U = opts.usedBy;
        body = filter(U.q, "Filter by name or element…", U.summary)
            + (U.rows.length ? `<table class="fp-ub"><thead><tr><th>Kind</th><th>Resource</th><th>Where</th><th>Package</th></tr></thead><tbody>${U.rows.map(x => `<tr><td><span class="fp-pill">${esc(x.kind)}</span></td><td>${a(x.label, x.href)}${x.title && x.title !== x.label ? `<div class="fp-ub-t">${esc(x.title)}</div>` : ""}</td><td>${x.where.map(w => `<div class="fp-ub-w">${esc(w)}</div>`).join("")}</td><td class="fp-ub-p">${esc(x.pkg)}</td></tr>`).join("")}</tbody></table>` : `<div class="fp-empty">Nothing in the project refers to it.</div>`)
            + (U.prevHref || U.nextHref ? `<div class="fp-footer">${U.prevHref ? `<a href="${esc(U.prevHref)}" data-canvas-open="replace">← Prev</a>` : ""} ${esc(U.summary)} ${U.nextHref ? `<a href="${esc(U.nextHref)}" data-canvas-open="replace">Next →</a>` : ""}</div>` : "");
    } else if (opts.examples) {
        const X = opts.examples;
        body = filter(X.q, "Filter by file, id or title…", X.summary)
            + `<div class="fp-ex-list">${ctx.fns.fhirStudio.examplesListDraw({ groups: X.groups, empty: "No examples in the project's packages use it. Examples come from each package's example/ folder (fhirStudio.loadExamples)." })}</div>`;
    } else if (opts.narrative) {
        body = `<div class="fp-narr">${opts.narrative.status ? `<div class="fp-narr-st">text.status <span class="fp-pill">${esc(opts.narrative.status)}</span></div>` : ""}<div class="fp-narr-div">${opts.narrative.html}</div></div>`;
    } else if (opts.source) {
        body = `<div class="fp-json" data-lang="${esc(opts.source.lang)}">${opts.source.html}</div>`;
    }
    return `<section class="fhir-studio">${ctx.fns.fhirStudio.styleDraw({})}${head}${chain}${fields}${tabs}<div class="fp-body">${body}</div></section>`;
}

/** Aidbox react-components tree icons (icons.tsx), inner SVG markup per element kind. */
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


# FHIR Studio — uniform design

One look for every fhir-studio page. Aidbox IG-browser style, light and dark through Hyper `--w-*` tokens.
All CSS lives in `fhirStudio.styleDraw` under `.fhir-studio`; a page never ships its own `<style>`.
Check new UI against this file before writing it; add a pattern here before inventing a second one.

## Page frame

```
<section class="fhir-studio">
  styleDraw()
  headDraw({ crumbs, title, meta, links, search? })   ← breadcrumb bar + title block
  [headDraw tabs, tabStyle "tertiary"]                ← resource-level tabs (Definitions / JSON …)
  <div class="fp-wrap"> toolbar + body </div>         ← list pages: centred column, max 1100px
  or <div class="fp-body"> … </div>                   ← resource pages: full width (trees, drawers)
</section>
```

- **One frame for every page** (CSS in `styleDraw`, "Page frame"): the section fills the canvas tab (`height:100%`, the
  canvas/rpc wrappers stretched, their padding removed), the header stays, the body (`.fp-body` / `.fp-wrap` /
  `.bv-main` / `form.qf`) scrolls inside, and the section has `transform` so `position:fixed` drawers are relative to
  the tab — a drawer always opens from the tab's top to its bottom and never covers the chat. Never add per-page height
  or scroll rules.
- **Breadcrumbs**: `FHIR Studio / <project> / <section> / <item>`; the last crumb has no link.
- **Section links** (right of the bar) come only from `fhirStudio.navLinks({ project, active })`:
  Packages · Canonicals · Questionnaires · Terminology · + Install — same set, same order on every page.
- **Title block** only on item pages (package, resource, questionnaire, code). List pages put the count in the toolbar.
- Every link that moves to another fhir-studio page has `data-canvas-open="replace"` (moves the canvas tab in place).

## Lists — the default for collections

Use a list, not a table, for any collection of things a person opens (packages, canonicals, questionnaires, codes).

| need | pattern | classes |
|---|---|---|
| flat collection | one row per item: name link · quiet sub (url/id, mono) · description · tag on the right | `ul.fp-rlist > li` with `.fp-rn` `.fp-rd` (`.fp-rs` + `.fp-rdesc`) `.fp-rt` |
| grouped collection | collapsible groups, uppercase grey header with a count, the same rows inside | `.fp-groups > details.fp-gd > summary + ul.fp-rlist` |
| two-line rows | when the description matters | `li.fp-r2` |
| tree (packages, deps) | chevron + indent guides | `ul.tr` (installedDraw) |
| instance value tree (examples) | nested `<details>` that fold, label 600 `--fp-text2`, value 400 primary; boolean red, number blue, date purple (mono), uri green — like JSON; note `--fp-text3`; resources as grey header rows with a type badge | `.fp-ex > details.fp-ex-node > summary.fp-ex-row` (exampleDraw) |
| element tree (SD, Questionnaire items) | icon, card, flags, type, side drawer on click | `table.fp-tree` + `td.fp-ds` drawer (resourceDraw, qDraw) |
| drawer "In examples" | top values of the element from package examples, count, links to the files | `.fp-dr-exv` rows inside `.fp-dsec` (resourceDraw) |
| own example JSON editor | plain textarea + "Save and validate", status line from the server | `form.fp-ex-edit` (exampleDraw), POST /fhirStudio/exampleSave |

- Row height 34px; hover `--fp-hover`; name in primary text, details in `--fp-text2`, ids/urls in mono 12px.
- Tags on the right (`.fp-rt`) carry a short fact: source package, `draft`, role, version.
- Group headers say what the group is and how many (`Libraries 1`); open by default when the list is short or filtered.
- Empty state: `.fp-empty`, one sentence that says what to do next.

| editable rows (item editor, pickers) | list rows with inline controls; fixed id column, nested level indents only the id | `ul.fp-rlist.fp-q-list > li.fp-q-eitem` / `li.fp-q-pick` |

## Tables — only for real columns

A table (`table.fp-table`, zebra optional) only when the person compares values across columns: code / display /
system, property / value, edges with checks (`table.fp-ub`). Never a table with a single meaningful column.

## Toolbar and search

`form.fp-toolbar` at the top of the list column: `label.fp-search` (icon + input, filters as you type with htmx),
`.fp-summary` (count), then the primary action `a.fp-btn.fp-primary` (`+ Install package`, `+ New questionnaire`).
One primary button per page.

## Controls

- Buttons: `.fp-btn` (36px) on list pages, `.fp-btn.fp-primary` for the one main action; small inline actions in
  editors `.fp-q-btn` (24px).
- Pills `.fp-pill` for short values (type, requirement, role); badges `.fp-badge` for states (installing, failed).
- Role badges for Questionnaires: `.fp-q-role.fp-q-r-<role>` with `qIconDraw` — Library violet, Module blue,
  Scenario amber, Form grey. The same icon and colour wherever a role is shown.
- Forms posting changes: htmx `hx-post` with the CSRF header, the answer redraws the block (or `HX-Retarget` the
  page); errors in `.fp-q-err` / `.fp-tx-err`, success in `.fp-q-ok`.

## Visualisations

Server-drawn SVG inside the page, no client libraries. Colour by kind everywhere (patient violet, encounter blue,
problem rust, order/event teal, result amber, actor slate). Selection is a link (`focus` param): selected item outlined,
its neighbours bright, the rest at 18% opacity, details in the right side panel (`.bv-panel`).

## Words

English UI, short labels, sentence case. Counts as `12 profiles`, not `Profiles: 12`. Say what is not done
("Preview only — nothing is saved") instead of hiding it.

## Draw functions

Every page is `xView` (reads, builds the model) + pure `xDraw` (places the model). Draw functions take final words
and hrefs, never call the database or format dates.

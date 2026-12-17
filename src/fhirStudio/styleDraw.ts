/**
 * Draws the shared fhir-studio stylesheet, Aidbox IG-browser look
 *
 * One `<style>` block, every rule scoped under `.fhir-studio`. Aidbox design tokens (aidbox-ts-sdk react-components:
 * bg-primary/secondary, text-primary/secondary, border-secondary, text-link, brand tab underline, Inter + JetBrains
 * Mono, 14px body / 12px xs) are mapped onto Hyper `--w-*` variables so the dark theme keeps working. No scripts.
 * Pieces: breadcrumb bar, title block, tabs (brand and tertiary), Aidbox table, search box, KV sections, tags,
 * element tree (indent guides, icons, flags, cardinality) and JSON block.
 */
export default function (_ctx: Context, _session: Session | null, _opts: {}): string {
    return `<style>
.fhir-studio{--fp-bg:var(--w-surface-document,#fff);--fp-bg2:var(--w-surface-chrome,#f9f9f9);--fp-bg3:var(--w-hover,#f5f5f6);--fp-hover:var(--w-selected,#e9f2fc);
--fp-text:var(--w-ink,#1d2331);--fp-text2:var(--w-ink-muted,#717684);--fp-text3:var(--w-ink-faint,#98a1ae);--fp-border:var(--w-border,#ebecee);--fp-border2:var(--w-border-control,#ccced3);
--fp-link:var(--w-link,#1e71d9);--fp-info:var(--w-live,#045ac3);--fp-brand:#ea4a35;--fp-danger:var(--w-danger,#d7270f);--fp-success:var(--w-success,#547f04);--fp-warning:var(--w-warning,#855600);
--fp-sans:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;--fp-mono:"JetBrains Mono",var(--w-mono,ui-monospace,Menlo,monospace);
font-family:var(--fp-sans);font-size:14px;line-height:20px;color:var(--fp-text);background:var(--fp-bg);-webkit-font-smoothing:antialiased;min-height:100%}
.fhir-studio *{box-sizing:border-box}
.fhir-studio a{color:var(--fp-link);text-decoration:none}
.fhir-studio a:hover{text-decoration:underline}
.fhir-studio .fp-muted{color:var(--fp-text2)}
.fhir-studio .fp-mono{font-family:var(--fp-mono);font-size:12px}
.fhir-studio .fp-xs{font-size:12px;line-height:16px}
.fhir-studio .fp-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;height:44px;padding:0 16px 0 28px;border-bottom:1px solid var(--fp-border);background:var(--fp-bg)}
.fhir-studio .fp-crumbs{display:flex;align-items:center;gap:0;min-width:0;font-weight:500;white-space:nowrap;overflow:hidden}
.fhir-studio .fp-crumbs a,.fhir-studio .fp-crumbs span.fp-c{color:var(--fp-text2);padding:0 2px;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-crumbs a:hover{color:var(--fp-text);text-decoration:none}
.fhir-studio .fp-crumbs .fp-cur{color:var(--fp-text);overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-crumbs .fp-sep{color:var(--fp-text3);padding:0 8px}
.fhir-studio .fp-links{display:flex;gap:4px;flex:none}
.fhir-studio .fp-links a{font-size:13px;color:var(--fp-text2);padding:4px 10px;border-radius:6px}
.fhir-studio .fp-links a:hover{background:var(--fp-bg3);color:var(--fp-text);text-decoration:none}
.fhir-studio .fp-links a.fp-on{color:var(--fp-text);background:var(--fp-bg3)}
.fhir-studio .fp-title{padding:12px 28px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-title h1{margin:0;font-size:16px;line-height:24px;font-weight:600;color:var(--fp-text);word-break:break-word}
.fhir-studio .fp-title div{color:var(--fp-text2);font-size:14px;word-break:break-word}
.fhir-studio .fp-tabs{display:flex;align-items:flex-end;overflow-x:auto;border-bottom:1px solid var(--fp-border);background:var(--fp-bg);padding-left:16px;scrollbar-width:none}
.fhir-studio .fp-tabs a{display:inline-flex;align-items:center;gap:6px;height:40px;padding:10px 12px 8px;white-space:nowrap;color:var(--fp-text2);border-bottom:2px solid transparent;margin-bottom:-1px}
.fhir-studio .fp-tabs a:hover{color:var(--fp-text);background:color-mix(in srgb,var(--fp-bg2) 60%,transparent);text-decoration:none}
.fhir-studio .fp-tabs a[aria-current]{color:var(--fp-text);border-bottom-color:var(--fp-brand)}
.fhir-studio .fp-tabs.fp-tert{background:var(--fp-bg);padding-left:12px}
.fhir-studio .fp-tabs.fp-tert a[aria-current]{border-bottom-color:var(--fp-text)}
.fhir-studio .fp-count{font-size:11px;line-height:16px;padding:0 6px;border-radius:8px;background:var(--fp-bg3);color:var(--fp-text2)}
.fhir-studio .fp-wrap{max-width:1100px;margin:0 auto;padding:0 32px}
.fhir-studio .fp-pad{padding:12px 28px}
.fhir-studio .fp-toolbar{position:sticky;top:0;z-index:5;background:var(--fp-bg);display:flex;align-items:center;gap:12px;padding:16px 0 12px}
.fhir-studio .fp-search{flex:1;display:flex;align-items:center;gap:8px;min-height:36px;padding:4px 12px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg)}
.fhir-studio .fp-search:focus-within{border-color:var(--w-focus,#1e71d9)}
.fhir-studio .fp-search svg{flex:none;color:var(--fp-text3)}
.fhir-studio .fp-search input{flex:1;min-width:80px;border:0;outline:0;background:transparent;font:inherit;color:var(--fp-text);padding:0}
.fhir-studio .fp-search input::placeholder{color:var(--fp-text3)}
.fhir-studio select{height:36px;padding:0 8px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg);color:var(--fp-text);font:inherit;max-width:240px}
.fhir-studio .fp-btn{height:36px;padding:0 14px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg);color:var(--fp-text);font:inherit;font-weight:500;cursor:pointer}
.fhir-studio .fp-btn:hover{background:var(--fp-bg2)}
.fhir-studio .fp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.fhir-studio .fp-summary{font-size:12px;color:var(--fp-text2);white-space:nowrap}
.fhir-studio .fp-table{width:100%;border-collapse:collapse;border-spacing:0;font-size:14px}
.fhir-studio .fp-table thead th{position:sticky;top:0;z-index:2;background:var(--fp-bg2);height:32px;padding:6px 16px;text-align:left;font-size:12px;line-height:16px;font-weight:400;color:var(--fp-text2);white-space:nowrap;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-toolbar+.fp-scroll .fp-table thead th{top:64px}
.fhir-studio .fp-table td{padding:4px 16px;height:28px;vertical-align:middle;border-bottom:1px solid var(--fp-border);color:var(--fp-text)}
.fhir-studio .fp-table tbody tr{transition:background-color .15s}
.fhir-studio .fp-table tbody tr:hover{background:var(--fp-hover)}
.fhir-studio .fp-table tbody tr:last-child td{border-bottom:0}
.fhir-studio .fp-table.fp-zebra tbody tr:nth-child(even){background:var(--fp-bg2)}
.fhir-studio .fp-table.fp-zebra tbody tr:hover{background:var(--fp-hover)}
.fhir-studio .fp-rlist{list-style:none;margin:0;padding:0 0 0 12px;font-size:14px}
.fhir-studio .fp-rlist li{display:flex;align-items:center;gap:10px;height:34px;padding:0 16px;border-bottom:1px solid var(--fp-border);min-width:0}
.fhir-studio .fp-rlist li:hover{background:var(--fp-hover)}
.fhir-studio .fp-rlist li.fp-rg{height:30px;margin-top:8px;font-size:12px;font-weight:600;color:var(--fp-text2);text-transform:uppercase;letter-spacing:.04em;background:none}
.fhir-studio .fp-rlist li.fp-rg span{font-weight:400;color:var(--fp-text3)}
.fhir-studio .fp-gd>summary{display:flex;align-items:center;gap:6px;height:34px;padding:0 16px;border-bottom:1px solid var(--fp-border);font-size:12px;font-weight:600;color:var(--fp-text2);text-transform:uppercase;letter-spacing:.04em;cursor:pointer;list-style:none;user-select:none}
.fhir-studio .fp-gd>summary::-webkit-details-marker{display:none}
.fhir-studio .fp-gd>summary::before{content:"";width:0;height:0;border-left:5px solid currentColor;border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .12s}
.fhir-studio .fp-gd[open]>summary::before{transform:rotate(90deg)}
.fhir-studio .fp-gd>summary:hover{background:var(--fp-hover,#f9fafb)}
.fhir-studio .fp-gd>summary span{font-weight:400;color:var(--fp-text3)}
.fhir-studio .fp-rlist li.fp-r2{height:auto;min-height:34px;padding-top:5px;padding-bottom:5px;align-items:flex-start}
.fhir-studio .fp-rlist li.fp-r2 .fp-rd{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.fhir-studio .fp-rlist .fp-rs{margin-right:10px;font-family:var(--fp-mono,ui-monospace,monospace);font-size:12px;color:var(--fp-text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-rlist .fp-ri{flex:none;display:inline-flex;color:var(--fp-text3)}
.fhir-studio .fp-rlist .fp-ri svg{width:16px;height:16px;stroke-width:1.75}
.fhir-studio .fp-rlist .fp-rn{flex:none;max-width:45%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-rlist .fp-rd{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--fp-text2);font-size:13px}
.fhir-studio .fp-rlist .fp-rdesc{color:var(--fp-text)}
.fhir-studio .fp-rlist .fp-rt{flex:none;max-width:30%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;color:var(--fp-text2);background:var(--fp-bg2);border-radius:4px;padding:1px 6px}
.fhir-studio .fp-table .fp-num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.fhir-studio .fp-table .fp-nw{white-space:nowrap}
.fhir-studio .fp-table tr.fp-row{position:relative}
.fhir-studio .fp-table a.fp-stretch{color:var(--fp-text)}
.fhir-studio .fp-table a.fp-stretch::after{content:"";position:absolute;inset:0;z-index:0}
.fhir-studio .fp-table a.fp-stretch:hover{text-decoration:none}
.fhir-studio .fp-table tr.fp-row:hover a.fp-stretch .fp-name{text-decoration:underline}
.fhir-studio .fp-table .fp-above{position:relative;z-index:1}
.fhir-studio .fp-pkg{display:flex;align-items:baseline;gap:6px;min-width:0}
.fhir-studio .fp-pkg .fp-name{font-weight:500}
.fhir-studio .fp-pin{color:var(--fp-info);flex:none;align-self:center}
.fhir-studio .fp-desc{font-size:12px;line-height:16px;color:var(--fp-text2);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;max-width:560px}
.fhir-studio .fp-tags{display:flex;flex-wrap:wrap;gap:2px 8px}
.fhir-studio .fp-tag{font-size:11px;line-height:16px;white-space:nowrap;color:var(--fp-info)}
.fhir-studio .fp-list{list-style:none;margin:0;padding:0;border:1px solid var(--fp-border);border-radius:8px;overflow:hidden}
.fhir-studio .fp-li{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:start;padding:10px 16px;border-bottom:1px solid var(--fp-border);transition:background-color .15s}
.fhir-studio .fp-li:last-child{border-bottom:0}
.fhir-studio .fp-li:hover{background:var(--fp-hover)}
.fhir-studio .fp-li-head{display:flex;align-items:center;gap:8px;min-width:0}
.fhir-studio .fp-li a.fp-stretch{color:var(--fp-text);min-width:0}
.fhir-studio .fp-li a.fp-stretch::after{content:"";position:absolute;inset:0;z-index:0}
.fhir-studio .fp-li a.fp-stretch:hover{text-decoration:none}
.fhir-studio .fp-li:hover .fp-name{text-decoration:underline}
.fhir-studio .fp-li .fp-name{font-size:14px}
.fhir-studio .fp-chip{font-size:11px;line-height:16px;padding:0 6px;border-radius:4px;background:var(--fp-bg3);color:var(--fp-text2);white-space:nowrap;font-variant-numeric:tabular-nums}
.fhir-studio .fp-li-main{min-width:0}
.fp-li-side{position:relative;z-index:1;display:flex;justify-content:flex-end;padding-top:3px}
.fp-li-types{display:flex;gap:10px;justify-content:flex-end;white-space:nowrap}
.fp-ti{position:relative;z-index:1;display:inline-flex;align-items:center;gap:3px;font-size:11px;line-height:16px;color:var(--fp-text2);font-variant-numeric:tabular-nums}
.fp-ti svg{flex:none;opacity:.85}
.fp-ti:hover{color:var(--fp-text)}
.fp-ti:hover::after{content:attr(data-label);position:absolute;bottom:calc(100% + 4px);right:0;padding:2px 6px;border-radius:4px;background:var(--fp-text);color:var(--fp-bg);font-size:11px;white-space:nowrap;pointer-events:none;z-index:5}
.fp-li-count{font-size:12px;color:var(--fp-text2);white-space:nowrap;font-variant-numeric:tabular-nums}
.fhir-studio .fp-li-desc{margin:2px 0 4px;font-size:12px;line-height:16px;color:var(--fp-text2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;max-width:820px}
.fhir-studio .fp-badge{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:6px;border:1px solid var(--fp-border);font-size:12px;font-weight:500;background:var(--fp-bg2);color:var(--fp-text2);white-space:nowrap}
.fhir-studio .fp-badge.fp-success{color:var(--fp-success);border-color:color-mix(in srgb,var(--fp-success) 30%,transparent)}
.fhir-studio .fp-badge.fp-warning{color:var(--fp-warning);border-color:color-mix(in srgb,var(--fp-warning) 30%,transparent)}
.fhir-studio .fp-badge.fp-danger{color:var(--fp-danger);border-color:color-mix(in srgb,var(--fp-danger) 30%,transparent)}
.fhir-studio .fp-sections{display:flex;flex-direction:column;gap:24px;padding:16px 16px 40px 28px;max-width:900px}
.fhir-studio .fp-section{display:flex;flex-direction:column;gap:12px}
.fhir-studio .fp-section>h3{margin:0;font-size:14px;font-weight:500;color:var(--fp-text)}
.fhir-studio .fp-kv{display:flex;flex-direction:column;gap:12px}
.fhir-studio .fp-kv>div{display:flex;gap:8px;font-size:14px}
.fhir-studio .fp-kv>div>span:first-child{width:112px;flex:none;color:var(--fp-text2)}
.fhir-studio .fp-kv>div>span:last-child{min-width:0;word-break:break-word;white-space:pre-wrap}
.fhir-studio .fp-kv.fp-kv2{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:8px 24px}
.fhir-studio .fp-deps{display:flex;flex-direction:column;gap:6px;padding-left:12px}
.fhir-studio .fp-deps>div{display:flex;align-items:center;gap:8px}
.fhir-studio .fp-chain{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 28px 8px;font-size:12px;color:var(--fp-text2)}
.fhir-studio .fp-chain i{font-style:normal;opacity:.6}
.fhir-studio .fp-chain b{color:inherit;font-weight:600}
.fhir-studio details.fp-meta{border-bottom:1px solid var(--fp-border)}
.fhir-studio details.fp-meta>summary{cursor:pointer;padding:8px 28px;font-size:12px;color:var(--fp-text2);list-style:none}
.fhir-studio details.fp-meta>summary::-webkit-details-marker{display:none}
.fhir-studio details.fp-meta>summary::before{content:"▸";display:inline-block;width:14px}
.fhir-studio details.fp-meta[open]>summary::before{content:"▾"}
.fhir-studio table.fp-kvt{width:calc(100% - 56px);margin:0 28px 12px;border-collapse:collapse;font-size:13px;line-height:18px}
.fhir-studio table.fp-kvt th,.fhir-studio table.fp-kvt td{padding:6px 0;border-bottom:1px solid var(--fp-border);vertical-align:top;text-align:left}
.fhir-studio table.fp-kvt tr:last-child>*{border-bottom:0}
.fhir-studio table.fp-kvt th{width:1%;white-space:nowrap;padding-right:24px;font-weight:400;color:var(--fp-text2)}
.fhir-studio table.fp-kvt td{color:var(--fp-text);overflow-wrap:anywhere}
.fhir-studio .fp-filter{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-tree{width:calc(100% - 48px);margin:12px 24px 24px;border-collapse:collapse;font-size:12px;line-height:16px;table-layout:auto}
.fhir-studio .fp-tree thead th{position:sticky;top:0;z-index:2;background:var(--fp-bg);text-align:left;font-weight:600;font-size:12px;color:var(--fp-text2);padding:8px 8px;white-space:nowrap}
.fhir-studio .fp-tree thead th:first-child{padding-left:34px}
.fhir-studio .fp-tree td{padding:5px 8px;vertical-align:top;color:var(--fp-text)}
.fhir-studio .fp-tree tbody tr:hover{background:var(--fp-hover)}
.fhir-studio .fp-tree td.fp-n{padding:0 8px 0 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:repeating-linear-gradient(to right,transparent 0,transparent 7px,var(--fp-border) 7px,var(--fp-border) 8px,transparent 8px,transparent 22px) no-repeat 12px 0/calc(var(--d) * 22px) 100%}
.fhir-studio .fp-tree .fp-guide{display:flex;align-items:center;gap:6px;min-height:26px;padding-left:calc(var(--d) * 22px)}
.fhir-studio .fp-tree .fp-guide svg{flex:none;width:13px;height:14px;color:var(--fp-text3);opacity:.55}
.fhir-studio .fp-tree .fp-guide svg *{stroke:currentColor}
.fhir-studio .fp-tree .fp-guide svg [fill]:not([fill="none"]){fill:currentColor}
.fhir-studio .fp-tree .fp-guide span{overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-tree.fp-mark tr.fp-inh td,.fhir-studio .fp-tree.fp-mark tr.fp-inh td a{color:var(--fp-text3)}
.fhir-studio .fp-tree.fp-mark tr.fp-inh:hover td,.fhir-studio .fp-tree.fp-mark tr.fp-inh:hover td a{color:var(--fp-text)}
.fhir-studio .fp-tree.fp-mark tr.fp-inh:hover td a{color:var(--fp-link,#1d4ed8)}
.fhir-studio .fp-tree tr.fp-off{opacity:.5}
.fhir-studio .fp-tree tr.fp-removed .fp-guide span{text-decoration:line-through}
.fhir-studio .fp-tree td.fp-flags{white-space:nowrap}
.fhir-studio .fp-tree td.fp-n,.fhir-studio .fp-tree td.fp-flags,.fhir-studio .fp-tree td.fp-cd{width:1%;white-space:nowrap}
.fhir-studio .fp-tree td.fp-ty{width:100%;max-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-tree th:nth-child(5){display:none}
.fhir-studio .fp-tree tbody tr{position:relative;cursor:pointer}
.fhir-studio .fp-sel{position:absolute;opacity:0;pointer-events:none;width:0;height:0;margin:0}
.fhir-studio .fp-tree label.fp-hit{position:absolute;inset:0;z-index:0;cursor:pointer}
.fhir-studio .fp-tree td a,.fhir-studio .fp-tree .fp-flag{position:relative;z-index:1}
.fhir-studio .fp-tree tbody tr:has(.fp-sel:checked){background:var(--fp-hover)}
.fhir-studio .fp-tree td.fp-ds{display:none;position:fixed;top:0;right:0;bottom:0;z-index:50;width:min(640px,85%);overflow:auto;cursor:auto;font-size:14px;line-height:20px;padding:0 20px 20px;background:var(--fp-bg);border-left:1px solid var(--fp-border2,#d4d4d8);box-shadow:-8px 0 24px rgba(0,0,0,.12);white-space:normal}
.fhir-studio .fp-tree tbody tr:has(.fp-sel:checked) td.fp-ds{display:block}
.fhir-studio .fp-tree td.fp-ds .fp-dr-h{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0 10px;margin-bottom:6px;background:var(--fp-bg);border-bottom:1px solid var(--fp-border);font-size:15px}
.fhir-studio .fp-tree td.fp-ds .fp-dr-x{cursor:pointer;padding:2px 8px;border-radius:6px;color:var(--fp-text2)}
.fhir-studio .fp-tree td.fp-ds .fp-dr-x:hover{background:var(--fp-hover);color:var(--fp-text)}
.fhir-studio .fp-tree td.fp-ds .fp-dr-h{align-items:flex-start;margin:0 -20px;padding:14px 20px 12px;background:var(--fp-bg2)}
.fhir-studio .fp-dr-path{font-family:var(--fp-mono,ui-monospace,monospace);font-size:13px;font-weight:600;overflow-wrap:anywhere}
.fhir-studio .fp-dr-from{font-size:12px;color:var(--fp-text2);margin-top:2px}
.fhir-studio .fp-dr-chg{color:#b54708;font-weight:600}
.fhir-studio .fp-dsec{padding:12px 0;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-dsec:last-child{border-bottom:0}
.fhir-studio .fp-dsec h4{margin:0 0 6px;font-size:11px;line-height:14px;font-weight:500;text-transform:uppercase;letter-spacing:.05em;color:var(--fp-text3)}
.fhir-studio .fp-dsec.fp-dr-lead{font-weight:600}
.fhir-studio .fp-dr-note{margin-left:6px;font-size:13px;color:var(--fp-text2);overflow-wrap:anywhere}
.fhir-studio div.fp-dr-note{display:block;margin:6px 0 0}
.fhir-studio .fp-dr-exv{padding:6px 0;border-top:1px solid var(--fp-border)}
.fhir-studio .fp-dr-exv:first-of-type{border-top:0}
.fhir-studio .fp-dr-exv .fp-dr-note{margin-left:0}
.fhir-studio .fp-dr-exf{font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.fhir-studio .fp-dr-act{display:flex;align-items:center;gap:2px}
.fhir-studio .fp-dr-act a{padding:2px 6px;border-radius:6px;text-decoration:none;font-size:13px;opacity:.6}
.fhir-studio .fp-dr-act a:hover{opacity:1;background:var(--fp-hover)}
.fhir-studio .fp-dr-box{padding:0;border:0;background:none}
.fhir-studio .fp-ty .fp-vs{margin-left:6px;color:var(--fp-muted)}
.fhir-studio .fp-dr-type{font-size:11px;color:var(--fp-text3);margin-bottom:6px}
.fhir-studio .fp-code{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;padding:4px 0}
.fhir-studio .fp-code+.fp-code{border-top:1px solid var(--fp-border)}
.fhir-studio .fp-code-c{font-family:var(--fp-mono,ui-monospace,monospace);font-size:14px;font-weight:600}
.fhir-studio .fp-code-d{font-size:14px}
.fhir-studio .fp-code-s{font-family:var(--fp-mono,ui-monospace,monospace);font-size:12px;color:var(--fp-text3)}
.fhir-studio .fp-dr-kv2{display:grid;grid-template-columns:max-content 1fr;gap:8px 14px;font-size:13px;align-items:baseline}
.fhir-studio .fp-dr-kv2>span{color:var(--fp-text3);font-size:12px}
.fhir-studio .fp-dr-bind .fp-dr-vs{margin-top:8px;font-size:15px;font-weight:600}
.fhir-studio .fp-dr-add{margin-top:10px}
.fhir-studio .fp-dr-add-h{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:var(--fp-text3);margin:4px 0 6px}
.fhir-studio .fp-dr-addb{margin-top:8px;border-left:3px solid #8250df;padding:10px 14px;background:var(--fp-bg2,#f6f8fa);border-radius:0 8px 8px 0}
.fhir-studio .fp-dr-addb .fp-dr-url{margin-top:2px}
.fhir-studio .fp-dr-addb div.fp-dr-note{margin-top:8px}
.fhir-studio .fp-dr-addb .fp-dr-vs{margin-top:6px;font-size:14px;font-weight:600}
.fhir-studio .fp-p-current{background:#dafbe1;color:#1a7f37}.fhir-studio .fp-p-minimum{background:#ddf4ff;color:#0969da}.fhir-studio .fp-p-maximum,.fhir-studio .fp-p-required{background:#ffebe9;color:#cf222e}.fhir-studio .fp-p-candidate{background:#fbefff;color:#8250df}
.fhir-studio .fp-dr-url{font-size:12px;color:var(--fp-text3);overflow-wrap:anywhere;margin-top:2px}
.fhir-studio .fp-md{font-size:14px;line-height:21px;overflow-wrap:anywhere}
.fhir-studio .fp-md p{margin:0 0 8px}.fhir-studio .fp-md p:last-child{margin:0}
.fhir-studio .fp-md ul,.fhir-studio .fp-md ol{margin:0 0 8px;padding-left:20px}
.fhir-studio .fp-md code{font-family:var(--fp-mono,ui-monospace,monospace);font-size:12.5px;padding:0 4px;border-radius:4px;background:var(--fp-bg3)}
.fhir-studio .fp-md a{color:var(--fp-link,#1d4ed8)}
.fhir-studio .fp-dr-warn{padding:8px 12px;border-radius:8px;background:#fff4e5;color:#93370d;font-size:13px}
.fhir-studio .fp-dr-kv{display:flex;flex-direction:column;gap:3px;margin-bottom:12px;font-size:14px}
.fhir-studio .fp-dr-kv:last-child{margin-bottom:0}
.fhir-studio .fp-dr-kv>span:first-child{color:var(--fp-text3);font-size:12px}
.fhir-studio .fp-dr-rule{padding:10px 12px;border:1px solid var(--fp-border);border-radius:8px;margin-bottom:8px}
.fhir-studio .fp-dr-rule:last-child{margin-bottom:0}
.fhir-studio .fp-dr-rule-h{display:flex;align-items:baseline;gap:6px;font-size:14px}
.fhir-studio .fp-dr-rule-h .fp-pill{flex:none}
.fhir-studio code.fp-dr-expr{display:block;margin-top:8px;padding:6px 8px;border-radius:6px;background:var(--fp-bg2);font-family:var(--fp-mono,ui-monospace,monospace);font-size:12px;line-height:17px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--fp-text2)}
.fhir-studio dl.fp-dr-maps{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0;font-size:13px}
.fhir-studio dl.fp-dr-maps dt{color:var(--fp-text3);font-size:12px;line-height:19px}
.fhir-studio dl.fp-dr-maps dd{margin:0;font-family:var(--fp-mono,ui-monospace,monospace);font-size:12.5px;overflow-wrap:anywhere}
.fhir-studio .fp-pill{display:inline-block;padding:0 7px;margin:0 4px 3px 0;border-radius:10px;font-size:12px;line-height:19px;background:var(--fp-bg3);color:var(--fp-text)}
.fhir-studio .fp-pill.fp-mono{font-family:var(--fp-mono,ui-monospace,monospace)}
.fhir-studio .fp-pill.fp-s-required{background:#fde8e8;color:#b42318}
.fhir-studio .fp-pill.fp-s-extensible{background:#fff4e5;color:#b54708}
.fhir-studio .fp-pill.fp-s-preferred{background:#e8f0fe;color:#1d4ed8}
.fhir-studio .fp-tree td.fp-n{max-width:420px}
.fhir-studio .fp-flag{display:inline-block;padding:0 2px;margin-right:2px;border-radius:3px;cursor:help}
.fhir-studio .fp-flag.fp-ms{color:var(--fp-brand);font-weight:600}
.fhir-studio .fp-flag.fp-c{color:var(--fp-info)}
.fhir-studio .fp-card{font-family:var(--fp-mono);white-space:nowrap}
.fhir-studio .fp-card.fp-chg{font-weight:700}
.fhir-studio .fp-clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fhir-studio .fp-tree .fp-dl{display:flex;flex-wrap:wrap;gap:0 4px}
.fhir-studio .fp-tree .fp-dl a,.fhir-studio .fp-tree .fp-dl b{font-weight:500}
.fhir-studio .fp-val{font-family:var(--fp-mono);color:var(--fp-success)}
.fhir-studio .fp-str-required{color:var(--fp-danger)}.fhir-studio .fp-str-extensible{color:var(--fp-warning)}.fhir-studio .fp-str-preferred{color:var(--fp-info)}.fhir-studio .fp-str-example{color:var(--fp-text2)}
.fhir-studio .fp-json pre{margin:0;padding:12px 28px;border:0;border-radius:0;font-family:var(--fp-mono);font-size:12px;line-height:18px;overflow:auto;white-space:pre}
.fhir-studio .fp-json .shiki,.fhir-studio .fp-json .shiki span{background-color:transparent!important}
/* One block per highlighted line: pretty JSON/YAML survives even if a sanitizer drops the newlines */
.fhir-studio .fp-json pre:has(.line){white-space:normal}
.fhir-studio .fp-json .line{display:block;min-height:18px;white-space:pre}
.fhir-studio .fp-empty{padding:24px 28px;color:var(--fp-text2);font-size:14px}
.fhir-studio .fp-footer{display:flex;align-items:center;height:40px;padding:0 28px;border-top:1px solid var(--fp-border);background:var(--fp-bg2);color:var(--fp-text2);font-size:14px}
.fhir-studio .fp-part{border:1px solid var(--fp-border);border-radius:8px;margin:12px 28px;overflow:hidden}
.fhir-studio .fp-part>header{padding:8px 16px;background:var(--fp-bg2);border-bottom:1px solid var(--fp-border);font-weight:500;word-break:break-all}
.fhir-studio .fp-part>header.fp-ex{color:var(--fp-danger)}
.fhir-studio .fp-part>div{padding:8px 16px;font-size:12px}
.fhir-studio .fp-btn.fp-primary{background:var(--fp-text);border-color:var(--fp-text);color:var(--w-on-ink,#fff);display:inline-flex;align-items:center;white-space:nowrap}
.fhir-studio a.fp-btn{text-decoration:none}
.fhir-studio .fp-ex-edit{display:flex;flex-direction:column;gap:8px;height:100%}
.fhir-studio .fp-ex-edit-bar{display:flex;align-items:center;gap:12px}
.fhir-studio .fp-ex-edit textarea{flex:1;min-height:60vh;width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--fp-border2);border-radius:8px;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--fp-text);background:var(--fp-bg);resize:vertical}
.fhir-studio .fp-btn.fp-primary:hover{filter:brightness(1.15);background:var(--fp-text)}
.fhir-studio .fp-select{height:36px;padding:0 8px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg);color:var(--fp-text);font:inherit;font-size:13px}
.fhir-studio .fp-install{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin:0}
.fhir-studio .fp-install .fp-select,.fhir-studio .fp-install .fp-btn{height:28px;font-size:12px}
.fhir-studio .fp-install .fp-btn{padding:0 10px}
.fhir-studio .fp-ver{max-width:200px;font-family:var(--fp-mono)}
.fhir-studio .fp-act{text-align:right}
.fhir-studio .fp-badge{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 8px;border-radius:6px;font-size:12px;white-space:nowrap;border:1px solid var(--fp-border)}
.fhir-studio a.fp-badge.fp-ok{color:var(--fp-success);background:color-mix(in srgb,var(--fp-success) 10%,transparent);border-color:transparent}
.fhir-studio .fp-badge.fp-busy{color:var(--fp-info);background:color-mix(in srgb,var(--fp-info) 10%,transparent);border-color:transparent}
.fhir-studio .fp-badge.fp-bad{color:var(--fp-danger);background:color-mix(in srgb,var(--fp-danger) 10%,transparent);border-color:transparent;cursor:help}
.fhir-studio .fp-progress{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:8px 12px;border-radius:8px;font-size:12px;color:var(--fp-info);background:color-mix(in srgb,var(--fp-info) 8%,transparent)}
.fhir-studio .fp-spin{width:12px;height:12px;flex:none;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:fp-spin .8s linear infinite}

.fhir-studio .fp-seg{display:inline-flex;flex:none;padding:2px;border-radius:8px;background:var(--fp-bg3);border:1px solid var(--fp-border)}
.fhir-studio .fp-seg a{display:inline-flex;align-items:center;height:30px;padding:0 10px;border-radius:6px;font-size:12px;font-weight:500;color:var(--fp-text2);white-space:nowrap}
.fhir-studio .fp-seg a:hover{color:var(--fp-text);text-decoration:none}
.fhir-studio .fp-seg a[aria-current=page]{background:var(--fp-bg);color:var(--fp-text);box-shadow:0 1px 2px rgba(0,0,0,.08)}
@keyframes fp-spin{to{transform:rotate(360deg)}}

.gi-table{width:100%;border-collapse:collapse;font-size:14px;line-height:20px;color:var(--fp-text2)}
.gi-table thead tr{border-bottom:1px solid var(--fp-border-strong,#9ca3af)}
.gi-table th{padding:4px 8px;text-align:left;vertical-align:top;font-weight:600;color:var(--fp-text2);white-space:nowrap}
.gi-table tbody tr{position:relative;border-bottom:1px solid var(--fp-border)}
.gi-table tbody tr:hover{background:var(--fp-hover)}
.gi-table td{padding:6px 8px;height:20px;vertical-align:middle;white-space:nowrap}
.gi-table td.gi-mute{color:var(--fp-text3,#6b7280)}
.gi-table td.gi-desc{white-space:normal;width:100%;max-width:0}
.gi-table td.gi-desc div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gi-table .gi-res{text-align:right}
.gi-table td.gi-res .fp-li-types{display:inline-grid;grid-auto-flow:column;grid-auto-columns:64px;gap:0;justify-items:end;vertical-align:middle}
.gi-pkg a.fp-stretch{display:inline-flex;align-items:center;gap:8px;color:#0284c7;vertical-align:middle}
.gi-pkg a.fp-stretch::after{content:"";position:absolute;inset:0;z-index:0}
.gi-pkg a.fp-stretch:hover{text-decoration:none}
.gi-table tbody tr:hover .gi-name{text-decoration:underline}
.gi-cube{color:#9ca3af;flex:none}
.gi-pkg .fp-pin{color:var(--fp-text3,#9ca3af);vertical-align:middle;margin-left:6px}
.fhir-studio .fp-search input{border-radius:12px}
.gi-table tr.gi-group td{padding:14px 8px 4px;font-size:12px;font-weight:600;color:var(--fp-text);background:none}
.gi-table tr.gi-group td span{color:var(--fp-text3,#9ca3af);font-weight:400;margin-left:4px}
.gi-table tbody tr.gi-group:hover{background:none}
.fhir-studio .tr,.fhir-studio .tr ul{list-style:none;margin:0;padding:0}
.fhir-studio .tr{border-top:1px solid var(--fp-border);font-size:13px;line-height:20px;color:var(--fp-text2)}
.fhir-studio .tr ul{padding-left:20px;border-left:1px solid var(--fp-border);margin-left:14px}
.fhir-studio .tr summary{list-style:none;display:flex;align-items:center;cursor:pointer}
.fhir-studio .tr summary::-webkit-details-marker{display:none}
.fhir-studio .tr-chev{flex:none;color:var(--fp-text3,#9ca3af);transition:transform .15s;margin-right:2px}
.fhir-studio .tr details[open]>summary .tr-chev{transform:rotate(90deg)}
.fhir-studio .tr-leaf{display:flex;align-items:center;padding-left:16px}
.fhir-studio .tr-line{flex:1;min-width:0;display:grid;grid-template-columns:calc(260px - var(--d,0) * 35px) 56px minmax(0,1fr) 80px;align-items:center;gap:12px;padding:5px 8px;border-radius:6px}
.fhir-studio .tr summary:hover .tr-line,.fhir-studio .tr-leaf:hover .tr-line{background:var(--fp-hover)}
.fhir-studio .tr-name{display:inline-flex;align-items:center;gap:8px;color:#0284c7;white-space:nowrap}
.fhir-studio .tr-name:hover{text-decoration:underline}
.fhir-studio .tr-ver{color:var(--fp-text);font-variant-numeric:tabular-nums}
.fhir-studio .tr-count{text-align:right;color:var(--fp-text2);font-variant-numeric:tabular-nums}
.fhir-studio .tr-desc,.fhir-studio .tr-note{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--fp-text3,#9ca3af)}
.fhir-studio .tr-note{font-style:italic}
.fhir-studio .tr-dup .tr-name,.fhir-studio .tr-dup .tr-ver{color:var(--fp-text3,#9ca3af)}
.fhir-studio .tr-types{display:inline-grid;grid-auto-flow:column;grid-auto-columns:64px;justify-content:end;justify-items:end}
.fhir-studio .fp-ub{width:calc(100% - 56px);margin:0 28px 28px;border-collapse:collapse;border:1px solid var(--fp-border);font-size:13px;line-height:20px}
.fhir-studio .fp-ub th{background:var(--fp-bg2);font-size:12px;font-weight:400;color:var(--fp-text2);text-align:left;padding:6px 12px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-ub td{padding:6px 12px;border-bottom:1px solid var(--fp-border);vertical-align:top}
.fhir-studio .fp-ub td .fp-pill{margin:0}
.fhir-studio .fp-ub-t{font-size:12px;color:var(--fp-text2)}
.fhir-studio .fp-ub-w{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
.fhir-studio .fp-ub-p{font-size:12px;color:var(--fp-text2);white-space:nowrap}
.fhir-studio .fp-narr{padding:16px 28px 28px}
.fhir-studio .fp-narr-st{margin-bottom:12px;font-size:12px;color:var(--fp-text2)}
.fhir-studio .fp-narr-st .fp-pill{margin:0 0 0 6px}
.fhir-studio .fp-narr-div{font-size:13px;line-height:20px;color:var(--fp-text);overflow-x:auto}
.fhir-studio .fp-narr-div *{font-family:inherit!important;background-image:none!important}
.fhir-studio .fp-narr-div table{width:100%;border-collapse:collapse!important;border:1px solid var(--fp-border)!important;font-size:13px!important;margin:4px 0 12px}
.fhir-studio .fp-narr-div tr{border:0!important;font-size:inherit!important}
.fhir-studio .fp-narr-div th,.fhir-studio .fp-narr-div td{padding:4px 12px!important;border:0!important;border-bottom:1px solid var(--fp-border)!important;background-color:transparent!important;text-align:left;vertical-align:top!important;font-size:13px!important;width:auto!important}
.fhir-studio .fp-narr-div th{background-color:var(--fp-bg2)!important;font-size:12px!important;font-weight:400;color:var(--fp-text2);white-space:nowrap}
.fhir-studio .fp-narr-div th a{color:var(--fp-text2)}
.fhir-studio .fp-narr-div th img{display:none}
.fhir-studio .fp-narr-div tr:nth-child(even) td{background-color:var(--fp-bg2)!important}
.fhir-studio .fp-narr-div td:first-child{white-space:nowrap}
.fhir-studio .fp-narr-div span[style*="background-color: red"]{display:inline-block;min-width:16px;padding:0 4px!important;border-radius:3px;background-color:#dc2626!important;font-size:11px;line-height:16px;text-align:center}
.fhir-studio .fp-narr-div span[style*="darkgreen"]{color:#15803d!important}
.fhir-studio .fp-narr-div span[style*="opacity: 0.5"]{opacity:.6}
.fhir-studio .fp-narr-div p{margin:0 0 8px}
.fhir-studio .fp-narr-div ul,.fhir-studio .fp-narr-div ol{margin:4px 0 8px;padding-left:22px}
.fhir-studio .fp-narr-div h1,.fhir-studio .fp-narr-div h2,.fhir-studio .fp-narr-div h3{font-size:15px;font-weight:600;margin:12px 0 6px}
.fhir-studio .fp-narr-div img{max-width:100%}
/* Narrative as a readable document card (IG-generated text.div) */
.fhir-studio .fp-narr{padding:16px 28px 32px;background:var(--fp-bg2)}
.fhir-studio .fp-narr-div{max-width:960px;padding:20px 28px;background:var(--fp-bg);border:1px solid var(--fp-border);border-radius:8px;font-size:13px;line-height:20px}
.fhir-studio .fp-narr-div p{margin:0 0 6px}
.fhir-studio .fp-narr-div b{font-weight:600;color:var(--fp-text2)}
.fhir-studio .fp-narr-div h1,.fhir-studio .fp-narr-div h2,.fhir-studio .fp-narr-div h3,.fhir-studio .fp-narr-div h4{font-size:14px;line-height:20px;font-weight:600;color:var(--fp-text);margin:16px 0 8px;padding-bottom:4px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-narr-div>p:first-child b,.fhir-studio .fp-narr-div>div>p:first-child>b:only-child{color:var(--fp-text);font-size:14px}
.fhir-studio .fp-narr-div div[style*="inline-block"]{display:flex!important;flex-wrap:wrap;gap:4px 16px;margin:0 0 12px!important;padding:6px 12px!important;line-height:18px!important;font-size:12px;color:var(--fp-text2);background-color:var(--fp-bg2)!important;border:1px solid var(--fp-border)!important;border-radius:6px!important}
.fhir-studio .fp-narr-div div[style*="inline-block"] p{margin:0!important}
.fhir-studio .fp-narr-div blockquote{margin:8px 0 12px;padding:8px 14px;border-left:3px solid var(--fp-border);background:var(--fp-bg2);border-radius:0 6px 6px 0;color:var(--fp-text)}
.fhir-studio .fp-narr-div blockquote p:first-child{color:var(--fp-text2);font-size:12px;text-transform:uppercase;letter-spacing:.03em}
.fhir-studio .fp-narr-div blockquote ul{margin:2px 0 0}
.fhir-studio .fp-narr-div code{font-family:var(--fp-mono)!important;font-size:12px;padding:0 4px;border-radius:3px;background:var(--fp-bg2)}
.fhir-studio .fp-narr-div td{word-break:break-word}

.fhir-studio .fp-qs{position:relative;flex:1;max-width:440px;min-width:160px;margin:0 8px}
.fhir-studio .fp-qs-box{display:flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg2);color:var(--fp-text3)}
.fhir-studio .fp-qs-box:focus-within{border-color:var(--w-focus,#1e71d9);background:var(--fp-bg)}
.fhir-studio .fp-qs-box input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:13px;color:var(--fp-text);padding:0}
.fhir-studio .fp-qs-drop{position:absolute;left:0;right:0;top:34px;z-index:30;background:var(--fp-bg);border:1px solid var(--fp-border2);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);overflow:hidden}
.fhir-studio .fp-qs-drop:empty,.fhir-studio .fp-qs:not(:focus-within) .fp-qs-drop{display:none}
.fhir-studio .fp-qs-list{max-height:420px;overflow:auto;padding:4px 0}
.fhir-studio .fp-qs-hit{display:grid;grid-template-columns:auto 1fr;column-gap:8px;padding:6px 12px;color:var(--fp-text)}
.fhir-studio .fp-qs-hit:hover,.fhir-studio .fp-qs-hit:focus{background:var(--fp-bg3);text-decoration:none;outline:0}
.fhir-studio .fp-qs-hit .fp-chip{grid-row:span 2;align-self:start;margin-top:2px}
.fhir-studio .fp-qs-t{font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhir-studio .fp-qs-u{grid-column:2;font-family:var(--fp-mono);font-size:11px;color:var(--fp-text2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhir-studio .fp-qs-p{grid-column:2;font-size:11px;color:var(--fp-text3)}
.fhir-studio .fp-qs-empty{padding:10px 12px;color:var(--fp-text2);font-size:13px}
.fhir-studio .fp-qs-more{display:flex;gap:16px;padding:8px 12px;border-top:1px solid var(--fp-border);background:var(--fp-bg2);font-size:12px}
.fhir-studio .fp-tx-err{margin:12px 28px;padding:8px 12px;border-radius:6px;background:color-mix(in srgb,var(--fp-danger) 10%,transparent);color:var(--fp-danger);font-size:13px}
.fhir-studio .fp-tx-check{margin:12px 28px 0;padding:8px 12px;border-radius:6px;font-size:13px}
.fhir-studio .fp-tx-ok{background:color-mix(in srgb,var(--fp-success) 12%,transparent);color:var(--fp-success)}
.fhir-studio .fp-tx-no{background:color-mix(in srgb,var(--fp-danger) 10%,transparent);color:var(--fp-danger)}
.fhir-studio .fp-tx-inactive td{color:var(--fp-text3)}
.fhir-studio .fp-tx-h{margin:16px 28px 6px;font-size:13px;font-weight:600;color:var(--fp-text2)}
.fhir-studio .fp-tx-val{word-break:break-word}
.fhir-studio .fp-tx-sys{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 28px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-tx-sys a{padding:2px 10px;border:1px solid var(--fp-border2);border-radius:12px;font-size:12px;color:var(--fp-text)}
.fhir-studio .fp-tx-sys a.fp-on{background:var(--fp-text);border-color:var(--fp-text);color:var(--fp-bg)}
.fhir-studio .fp-tx-other input{height:24px;width:240px;padding:0 10px;border:1px solid var(--fp-border2);border-radius:12px;font:inherit;font-size:12px;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .fp-q-intro{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 28px 10px}
.fhir-studio .fp-q-intro p{flex-basis:100%;margin:0;color:var(--fp-text2);font-size:13px}
.fhir-studio .fp-q-role{display:inline-flex;align-items:center;gap:5px;padding:1px 9px;border-radius:10px;font-size:12px;font-weight:600;border:1px solid currentColor}
.fhir-studio .fp-q-r-library{color:#7c4dbd}.fhir-studio .fp-q-r-module{color:#1e71d9}.fhir-studio .fp-q-r-scenario{color:#b36b00}.fhir-studio .fp-q-r-form{color:var(--fp-text2)}
.fhir-studio .fp-q-grid td{vertical-align:top;padding-top:6px;padding-bottom:6px}
.fhir-studio .fp-q-grid tr:target td{background:var(--fp-hover)}
.fhir-studio .fp-q-group td:not(.fp-ds){background:var(--fp-bg2);font-weight:500}
.fhir-studio .fp-q-ns{color:var(--fp-text3);font-style:italic}
.fhir-studio .fp-q-strong{background:color-mix(in srgb,#b36b00 14%,transparent)}
.fhir-studio .fp-q-issue{background:color-mix(in srgb,var(--fp-danger) 12%,transparent);color:var(--fp-danger)}
.fhir-studio .fp-q-form{display:flex;flex-direction:column;gap:12px;max-width:640px;padding:16px 28px}
.fhir-studio .fp-q-field{display:flex;flex-direction:column;gap:4px;font-size:13px}
.fhir-studio .fp-q-field input,.fhir-studio .fp-q-field select,.fhir-studio .fp-q-field textarea{font:inherit;padding:5px 8px;border:1px solid var(--fp-border2);border-radius:6px;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .fp-q-qty{display:flex;gap:6px}.fhir-studio .fp-q-qty input{flex:1}
.fhir-studio .fp-q-fs{display:flex;flex-direction:column;gap:10px;margin:0;padding:10px 14px;border:1px solid var(--fp-border);border-radius:8px}
.fhir-studio .fp-q-fs legend{font-weight:600;font-size:13px;padding:0 4px}
.fhir-studio .fp-q-again::after{content:" (2nd entry)";font-weight:400;color:var(--fp-text3)}
.fhir-studio .fp-q-req{color:var(--fp-danger)}
.fhir-studio .fp-q-display{margin:0;color:var(--fp-text2);font-size:13px}
.fhir-studio .fp-q-flow{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 28px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-q-step{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.fhir-studio .fp-q-arrow{color:var(--fp-text3)}
.fhir-studio .fp-q-example{display:flex;align-items:center;gap:12px;margin:12px 28px;padding:10px 14px;border:1px dashed var(--fp-border2);border-radius:8px;font-size:13px}
.fhir-studio .fp-q-example button{font:inherit;padding:4px 12px;border-radius:6px;border:1px solid var(--fp-border2);background:var(--fp-bg2);color:var(--fp-text);cursor:pointer}
.fhir-studio .fp-q-t{font-weight:500;color:var(--fp-text)}
.fhir-studio .fp-q-txt{margin-left:10px;color:var(--fp-text2)}
.fhir-studio .fp-tree tr.fp-q-group td.fp-n span{font-weight:600}
.fhir-studio .fp-tree tr.fp-q-group td:not(.fp-ds){background:none}
.fhir-studio .fp-tree tr:target{background:var(--fp-hover)}
.fhir-studio .fp-card.fp-q-ns{color:var(--fp-text3)}
.fhir-studio .fp-q-intro.fp-chain{border-bottom:0}
.fhir-studio .fp-q-live{display:block}
.fhir-studio .fp-q-off{opacity:.45}
.fhir-studio .fp-q-checks{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px}
.fhir-studio .fp-q-checks label{display:inline-flex;align-items:center;gap:5px}
.fhir-studio .fp-q-btn{font:inherit;font-size:12px;padding:3px 10px;border-radius:6px;border:1px solid var(--fp-border2);background:var(--fp-bg2);color:var(--fp-text);cursor:pointer;align-self:flex-start}
.fhir-studio .fp-q-btn:hover{background:var(--fp-hover)}
.fhir-studio .fp-q-mini{padding:1px 6px}
.fhir-studio .fp-q-qr{margin:0 28px 24px;max-width:640px;font-size:13px}
.fhir-studio .fp-q-qr pre{max-height:320px;overflow:auto;padding:10px;border:1px solid var(--fp-border);border-radius:6px;background:var(--fp-bg2);white-space:pre-wrap}
.fhir-studio .fp-q-edit{display:flex;flex-direction:column;gap:10px;padding:16px 0 24px}
.fhir-studio .fp-q-list li.fp-q-eitem{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;row-gap:2px;align-items:start;height:auto;padding:6px 16px}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-eid{box-sizing:border-box;width:150px;min-width:150px;padding-left:calc(var(--d) * 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-erow{flex-wrap:wrap}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-erow>.fp-q-more{flex-basis:100%;margin:2px 0 0 156px}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-erow input[name=text]{width:230px}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-erow input[name=answerValueSet]{width:180px}
.fhir-studio .fp-q-list li.fp-q-eitem>.fp-q-reuse{grid-column:1;margin-left:156px}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-more{margin:2px 0 0 156px}
.fhir-studio .fp-q-list li.fp-q-eitem .fp-q-more:not([open]){flex-basis:auto}
.fhir-studio .fp-q-eitem>form.fp-q-erow{min-width:0}
.fhir-studio .fp-q-eitem>.fp-q-eops{padding-top:4px}
.fhir-studio .fp-q-erow{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.fhir-studio .fp-q-erow input,.fhir-studio .fp-q-erow select{font:inherit;font-size:12px;padding:3px 6px;border:1px solid var(--fp-border2);border-radius:6px;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .fp-q-erow input[name=text]{width:260px}
.fhir-studio .fp-q-erow input[name=answerValueSet]{width:220px}
.fhir-studio .fp-q-eid{min-width:110px}
.fhir-studio .fp-q-inline{display:inline}
.fhir-studio .fp-q-eops{display:inline-flex;gap:2px}
.fhir-studio .fp-q-add{margin-top:10px;padding-top:10px;border-top:1px solid var(--fp-border)}
.fhir-studio .fp-q-derive .fp-q-erow{padding:12px 28px 0}
.fhir-studio .fp-q-st{font-size:12px}
.fhir-studio .fp-q-list{padding-left:0;border-top:1px solid var(--fp-border)}
.fhir-studio .fp-q-list li.fp-q-pick{gap:12px}
.fhir-studio .fp-q-list li.fp-q-pick .fp-rn{display:inline-flex;align-items:center;gap:6px;min-width:120px}
.fhir-studio .fp-q-list li.fp-q-pick select,.fhir-studio .fp-q-list li select{font:inherit;font-size:12px;padding:1px 4px;border:1px solid var(--fp-border2);border-radius:6px;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .fp-q-list li.fp-q-sub{height:28px;padding-left:calc(44px + var(--d) * 18px);font-size:13px}
.fhir-studio .fp-q-list .fp-q-okmark{color:var(--fp-success);font-size:13px}
.fhir-studio .fp-q-note{margin:0 0 10px}
.fhir-studio .fp-q-note code{font-family:var(--fp-mono);font-size:11px;padding:0 3px;border-radius:3px;background:var(--fp-bg2)}
.fhir-studio .fp-input,.fhir-studio .fp-select{height:36px;padding:0 10px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg);color:var(--fp-text);font:inherit;font-size:13px}
.fhir-studio .fp-q-derive .fp-toolbar .fp-input{width:220px}
.fhir-studio .fp-q-more{flex-basis:100%;margin:2px 0 4px 116px}
.fhir-studio .fp-q-more[open]{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}
.fhir-studio .fp-q-more summary{cursor:pointer}
.fhir-studio .fp-q-more[open] summary{flex-basis:100%}
.fhir-studio .fp-q-more input[name=options],.fhir-studio .fp-q-more input[name=rules]{width:300px;font:inherit;font-size:12px;padding:3px 6px;border:1px solid var(--fp-border2);border-radius:6px;background:var(--fp-bg);color:var(--fp-text)}
.fhir-studio .fp-q-help code{font-family:var(--fp-mono);font-size:11px;padding:0 3px;border-radius:3px;background:var(--fp-bg2)}
.fhir-studio .fp-q-bar{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px;margin:0 0 10px}
.fhir-studio .fp-q-bar .fp-q-flow{padding:0;border:0}
.fhir-studio .fp-q-new{display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.fhir-studio .fp-q-new>summary{list-style:none;display:inline-flex;align-items:center;height:32px}
.fhir-studio .fp-q-new>summary::-webkit-details-marker{display:none}
.fhir-studio .fp-q-new[open]{flex-basis:100%}
.fhir-studio .fp-rlist .fp-ri.fp-q-r-library,.fhir-studio .fp-rlist .fp-ri.fp-q-r-module,.fhir-studio .fp-rlist .fp-ri.fp-q-r-scenario{opacity:.9}
.fhir-studio .fp-q-example{margin:0 0 12px}
.fhir-studio .fp-q-ok{color:var(--fp-success)}.fhir-studio .fp-q-err{color:var(--fp-danger)}
.fhir-studio.bv{--bv-card:var(--fp-bg);--bv-line:var(--fp-border)}
.fhir-studio .bv-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 28px 8px}
.fhir-studio .bv-hero{display:flex;align-items:center;gap:14px}
.fhir-studio .bv-hero h1{margin:0;font-size:20px;line-height:26px;font-weight:600}
.fhir-studio .bv-av{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-weight:600;font-size:17px;color:#fff;background:linear-gradient(135deg,#7c4dbd,#1e71d9)}
.fhir-studio .bv-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.fhir-studio .bv-chip{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border:1px solid var(--bv-line);border-radius:12px;font-size:12px;color:var(--fp-text2)}
.fhir-studio .bv-chip i{width:7px;height:7px;border-radius:50%}
.fhir-studio .bv-chip b{color:var(--fp-text);font-weight:600}
.fhir-studio .bv-main{display:grid;grid-template-columns:minmax(0,1fr);gap:0}
.fhir-studio .bv-body{padding:16px 28px 28px;overflow:auto;min-width:0}
.fhir-studio .bv-grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
.fhir-studio .bv-card{border:1px solid var(--bv-line);border-radius:12px;padding:12px 14px;background:var(--bv-card);box-shadow:0 1px 2px rgba(0,0,0,.03)}
.fhir-studio .bv-card.bv-wide{margin-top:14px}
.fhir-studio .bv-card h3{margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--fp-text2)}
.fhir-studio .bv-card h3 span{color:var(--fp-text3);font-weight:400}
.fhir-studio .bv-card ul{list-style:none;margin:0;padding:0}
.fhir-studio .bv-card li{padding:6px 8px;margin:0 -8px;border-radius:6px}
.fhir-studio .bv-card li:hover,.fhir-studio .bv-card li.on{background:var(--fp-hover)}
.fhir-studio .bv-card li a{color:var(--fp-text);font-weight:500}
.fhir-studio .bv-card li div{font-size:12px;color:var(--fp-text2)}
.fhir-studio .bv-trends{grid-row:span 2}
.fhir-studio .bv-trend{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--bv-line)}
.fhir-studio .bv-trend:last-child{border-bottom:0}
.fhir-studio .bv-spark{fill:none;stroke:#1e71d9;stroke-width:2;stroke-linejoin:round}
.fhir-studio .bv-dot{fill:var(--fp-bg);stroke:#1e71d9;stroke-width:2;cursor:pointer}
.fhir-studio .bv-pv{font-size:10px;fill:var(--fp-text2);text-anchor:middle}
.fhir-studio .bv-delta{color:var(--fp-text2)}
.fhir-studio .bv-svg{display:block;max-width:100%;height:auto;font-family:var(--fp-sans);overflow:visible}
.fhir-studio .bv-grid{stroke:var(--bv-line);stroke-dasharray:2 4}
.fhir-studio .bv-tick{font-size:10px;fill:var(--fp-text3);text-anchor:middle}
.fhir-studio .bv-lane{font-size:11px;fill:var(--fp-text2);font-weight:500}
.fhir-studio .bv-laneline{stroke:var(--bv-line)}
.fhir-studio .bv-ev circle{stroke:var(--fp-bg);stroke-width:2;cursor:pointer;transition:r .1s}
.fhir-studio .bv-ev:hover circle{r:8}
.fhir-studio .bv-ev.on circle{stroke:var(--fp-text);stroke-width:2}
.fhir-studio .bv-evl{font-size:10px;fill:var(--fp-text2)}
.fhir-studio .bv-colh{font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;fill:var(--fp-text3)}
.fhir-studio .bv-node .bv-box{fill:var(--fp-bg);stroke:var(--fp-border2);transition:stroke .1s}
.fhir-studio .bv-node:hover .bv-box{stroke:var(--fp-text2);fill:var(--fp-hover)}
.fhir-studio .bv-node.on .bv-box{stroke:var(--fp-text);stroke-width:2}
.fhir-studio .bv-evn{font-size:9px;font-weight:700;fill:#fff;text-anchor:middle;pointer-events:none}
.fhir-studio .bv-ev.early circle{opacity:.55}
.fhir-studio .bv-node.dim,.fhir-studio .bv-edge.dim{opacity:.18}
.fhir-studio .bv-nt{font-size:9.5px;fill:var(--fp-text3)}
.fhir-studio .bv-nl{font-size:11.5px;fill:var(--fp-text);font-weight:500}
.fhir-studio .bv-edge{fill:none;stroke:var(--fp-border2);stroke-width:1.2}
.fhir-studio .bv-edge.hot{stroke:#1e71d9;stroke-width:2}
.fhir-studio .bv-arrowhead{fill:var(--fp-text3)}
.fhir-studio .bv-note{margin:0 0 10px}
.fhir-studio .bv-list .bv-dotk{flex:none;width:8px;height:8px;border-radius:50%}
.fhir-studio .bv-list li.on{background:var(--fp-hover)}
.fhir-studio .bv-panel{position:fixed;top:0;right:0;bottom:0;z-index:50;width:min(440px,85%);padding:16px 20px 24px;overflow:auto;background:var(--fp-bg);border-left:1px solid var(--fp-border2);box-shadow:-12px 0 32px rgba(15,23,42,.12);animation:bv-in .16s ease-out}
.fhir-studio .bv-scrim{position:fixed;inset:0;z-index:49;background:rgba(15,23,42,.06);cursor:default}
@keyframes bv-in{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.fhir-studio .bv-panel header{position:sticky;top:-16px;margin:-16px -20px 0;padding:16px 20px 10px;background:var(--fp-bg2)}
.fhir-studio .bv-panel header{display:flex;justify-content:space-between;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--bv-line)}
.fhir-studio .bv-panel h4{margin:14px 0 6px;font-size:11px;font-weight:500;letter-spacing:.05em;text-transform:uppercase;color:var(--fp-text3)}
.fhir-studio .bv-link{display:block;padding:4px 6px;margin:0 -6px;border-radius:6px;font-size:13px;color:var(--fp-text)}
.fhir-studio .bv-link:hover{background:var(--fp-hover);text-decoration:none}
.fhir-studio .bv-x{color:var(--fp-text2);padding:2px 6px;border-radius:6px}
.fhir-studio .bv-fmt{display:flex;gap:4px}
.fhir-studio .bv-fmt a{padding:1px 8px;border-radius:6px;color:var(--fp-text3)}
.fhir-studio .bv-fmt a.on{background:var(--fp-bg3);color:var(--fp-text)}
.fhir-studio .bv-json{font-size:11px;overflow-x:auto}
.fhir-studio .bv-json pre{margin:0;white-space:pre}
.fhir-studio .qf{display:block;max-width:820px;margin:0 auto;padding:8px 28px 0}
.fhir-studio .qf-sheet{display:flex;flex-direction:column;gap:14px;padding:12px 0 18px}
.fhir-studio .qf-hint{margin:0;font-size:12px;color:var(--fp-text3)}
.fhir-studio .qf-q{display:block;font-size:14px;line-height:20px;font-weight:500;color:var(--fp-text)}
.fhir-studio .qf-q>*{margin-left:5px}
.fhir-studio .qf-q>.qf-pre{margin:0 6px 0 0}
.fhir-studio .qf-pre{color:var(--fp-text3);font-weight:600}
.fhir-studio .qf-req{color:var(--fp-danger)}
.fhir-studio .qf-tag{display:inline-block;font-size:11px;font-weight:400;padding:0 6px;border-radius:8px;background:var(--fp-bg3);color:var(--fp-text2)}
.fhir-studio .qf-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.fhir-studio .qf-field.off,.fhir-studio .qf-display.off,.fhir-studio .qf-group.off{opacity:.42}
.fhir-studio .qf-field input:not([type=radio]):not([type=checkbox]):not([type=range]),.fhir-studio .qf-field select,.fhir-studio .qf-field textarea{font:inherit;font-size:14px;min-height:36px;padding:6px 10px;border:1px solid var(--fp-border2);border-radius:8px;background:var(--fp-bg);color:var(--fp-text);width:100%}
.fhir-studio .qf-field input:focus,.fhir-studio .qf-field select:focus,.fhir-studio .qf-field textarea:focus{outline:2px solid color-mix(in srgb,#1e71d9 35%,transparent);border-color:#1e71d9}
.fhir-studio .qf-field.bad input,.fhir-studio .qf-field.bad select,.fhir-studio .qf-field.bad textarea{border-color:var(--fp-danger)}
.fhir-studio .qf-err{font-size:12px;color:var(--fp-danger)}
.fhir-studio .qf-note{font-size:12px;color:var(--fp-text3)}
.fhir-studio .qf-ok{font-size:12px;color:var(--fp-success)}
.fhir-studio .qf-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
.fhir-studio .qf-qty{display:grid;grid-template-columns:2fr 1fr;gap:6px}
.fhir-studio .qf-seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--fp-border2);border-radius:8px;overflow:hidden;align-self:flex-start}
.fhir-studio .qf-seg label{position:relative;cursor:pointer}
.fhir-studio .qf-seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.fhir-studio .qf-seg span{display:block;padding:6px 14px;font-size:13px;border-right:1px solid var(--fp-border2);color:var(--fp-text2)}
.fhir-studio .qf-seg label:last-child span{border-right:0}
.fhir-studio .qf-seg input:checked+span{background:var(--fp-text);color:var(--fp-bg)}
.fhir-studio .qf-seg input:focus-visible+span{outline:2px solid #1e71d9;outline-offset:-2px}
.fhir-studio .qf-lines{display:flex;flex-direction:column;gap:2px}
.fhir-studio .qf-lines label{display:flex;align-items:center;gap:8px;padding:5px 8px;margin:0 -8px;border-radius:6px;font-size:14px;cursor:pointer}
.fhir-studio .qf-lines label:hover{background:var(--fp-hover)}
.fhir-studio .qf-slider{display:flex;align-items:center;gap:10px}.fhir-studio .qf-slider input{flex:1}.fhir-studio .qf-slider output{min-width:24px;font-weight:600}
.fhir-studio .qf-matrix{width:100%;border-collapse:separate;border-spacing:0;border:1px solid var(--fp-border);border-radius:10px;overflow:hidden}
.fhir-studio .qf-matrix thead th{position:sticky;top:0;background:var(--fp-bg2);font-size:11.5px;font-weight:500;color:var(--fp-text2);padding:8px 6px;text-align:center;vertical-align:bottom;line-height:1.25;border-bottom:1px solid var(--fp-border)}
.fhir-studio .qf-matrix tbody th{text-align:left;font-weight:400;padding:10px 12px;width:46%}
.fhir-studio .qf-matrix tbody th .qf-q{font-weight:400}
.fhir-studio .qf-matrix tbody tr+tr>*{border-top:1px solid var(--fp-border)}
.fhir-studio .qf-matrix tbody tr:hover{background:var(--fp-hover)}
.fhir-studio .qf-matrix tbody tr.bad th{box-shadow:inset 3px 0 0 var(--fp-danger)}
.fhir-studio .qf-matrix td{text-align:center;padding:0}
.fhir-studio .qf-mark{display:flex;align-items:center;justify-content:center;height:44px;cursor:pointer;position:relative}
.fhir-studio .qf-mark input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.fhir-studio .qf-mark span{width:18px;height:18px;border-radius:50%;border:1.5px solid var(--fp-border2);transition:all .1s}
.fhir-studio .qf-mark:hover span{border-color:var(--fp-text2)}
.fhir-studio .qf-mark input:checked+span{border:6px solid #1e71d9}
.fhir-studio .qf-mark input:focus-visible+span{outline:2px solid #1e71d9;outline-offset:2px}
.fhir-studio .qf-group{display:flex;flex-direction:column;gap:14px;padding:14px 16px 16px;border:1px solid var(--fp-border);border-radius:10px}
.fhir-studio .qf-group>header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--fp-border)}
.fhir-studio .qf-group>header .qf-q{font-weight:600}
.fhir-studio .qf-count{font-size:12px;color:var(--fp-text3);white-space:nowrap}
.fhir-studio .qf-children{padding-left:16px;border-left:2px solid var(--fp-border);display:flex;flex-direction:column;gap:12px}
.fhir-studio .qf-display{margin:0;font-size:13px;color:var(--fp-text2)}
.fhir-studio .qf-add{align-self:flex-start;font:inherit;font-size:13px;padding:5px 12px;border:1px dashed var(--fp-border2);border-radius:8px;background:none;color:var(--fp-text2);cursor:pointer}
.fhir-studio .qf-add:hover{border-color:var(--fp-text2);color:var(--fp-text)}
.fhir-studio .qf-foot{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;background:var(--fp-bg);border-top:1px solid var(--fp-border)}
.fhir-studio .qf-status{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.fhir-studio .qf-score{font-size:13px;color:var(--fp-text2)}.fhir-studio .qf-score b{font-size:18px;color:var(--fp-text)}
.fhir-studio .qf-bar{width:120px;height:6px;border-radius:3px;background:var(--fp-bg3);overflow:hidden}.fhir-studio .qf-bar i{display:block;height:100%;background:linear-gradient(90deg,#1e71d9,#7c4dbd)}
.fhir-studio .qf-actions{display:flex;gap:8px}
.fhir-studio .qf-btn{font:inherit;font-size:13px;font-weight:500;height:32px;padding:0 14px;border-radius:8px;border:1px solid var(--fp-border2);background:var(--fp-bg);color:var(--fp-text);cursor:pointer}
.fhir-studio .qf-btn.primary{background:var(--fp-text);border-color:var(--fp-text);color:var(--fp-bg)}
.fhir-studio .qf-qr{margin:6px 0 24px;font-size:13px;color:var(--fp-text2)}
.fhir-studio .qf-qr pre{max-height:320px;overflow:auto;padding:10px;border:1px solid var(--fp-border);border-radius:6px;background:var(--fp-bg2);white-space:pre-wrap}
.fhir-studio .fp-q-narr{font-size:12px;line-height:16px;color:var(--fp-text2);margin-top:2px;max-width:640px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fhir-studio .fp-q-narr-full{font-size:13px;line-height:20px}.fhir-studio .fp-q-narr-full p{margin:0 0 8px}
.fhir-studio .qf-hint{margin:2px 0 0;font-size:12px;line-height:16px;color:var(--fp-text2)}
.fhir-studio .qf-help{margin:2px 0 0;font-size:12px;line-height:17px;color:var(--fp-text2)}
.fhir-studio .qf-help summary{cursor:pointer;list-style:none}.fhir-studio .qf-help summary::after{content:" more";color:var(--fp-link)}
.fhir-studio .qf-help[open] summary::after{content:" less"}.fhir-studio .qf-help p{margin:4px 0}
.fhir-studio .qf-hint.off,.fhir-studio .qf-help.off{display:none}
/* Page frame (DESIGN.md): every fhir-studio page fills the canvas tab; the header stays, the content scrolls inside,
   and the page is the containing block for fixed drawers, so a drawer spans the tab top to bottom, never the window. */
:is([data-canvas-view],.rpc-view,.rpc-live):has(>.fhir-studio,>.rpc-view>.fhir-studio,>.rpc-live>.fhir-studio,>.rpc-view>.rpc-live>.fhir-studio){height:100%;box-sizing:border-box}
.rpc-view:has(>.fhir-studio,>.rpc-live>.fhir-studio){padding:0}
.fhir-studio{height:100%;display:flex;flex-direction:column;overflow:hidden;transform:translateZ(0)}
.fhir-studio>*{flex:none}
.fhir-studio>.fp-body,.fhir-studio>.fp-wrap,.fhir-studio>.bv-main,.fhir-studio>.fp-scroll,.fhir-studio>.fp-sections,.fhir-studio>form.qf{flex:1 1 auto;min-height:0;overflow:auto}
.fhir-studio>.fp-wrap{max-width:none;margin:0;padding:0 max(32px,calc((100% - 1100px)/2 + 32px))}
/* Examples: value tree (exampleDraw) and lists */
.fhir-studio .fp-ex-list{padding:12px 24px 24px}
.fhir-studio .fp-ex{margin:12px 24px 24px;font-size:13px;line-height:18px}
.fhir-studio .fp-ex-row{display:grid;grid-template-columns:max(120px,calc(400px - var(--d) * 18px - 14px)) 1fr;gap:16px;align-items:baseline;padding:4px 8px 4px calc(8px + var(--d) * 18px + 14px);border-radius:4px;list-style:none}
.fhir-studio .fp-ex-row:hover{background:var(--fp-hover)}
.fhir-studio summary.fp-ex-row{cursor:pointer;padding-left:calc(8px + var(--d) * 18px);grid-template-columns:max(134px,calc(400px - var(--d) * 18px)) 1fr}
.fhir-studio summary.fp-ex-row::-webkit-details-marker{display:none}
.fhir-studio summary.fp-ex-row .fp-ex-l::before{content:"";display:inline-block;width:0;height:0;margin:0 8px 1px 0;border-left:5px solid var(--fp-text3);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .12s;vertical-align:middle}
.fhir-studio details[open]>summary.fp-ex-row .fp-ex-l::before{transform:rotate(90deg)}
.fhir-studio .fp-ex-l{font-size:13px;font-weight:600;color:var(--fp-text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fhir-studio .fp-ex-v{color:var(--fp-text);font-size:13px;font-weight:400;word-break:break-word}
.fhir-studio .fp-ex-t-boolean{color:#d73a49;font-family:var(--fp-mono);font-size:12px}
.fhir-studio .fp-ex-t-number{color:#005cc5;font-family:var(--fp-mono);font-size:12px}
.fhir-studio .fp-ex-t-date{color:#6f42c1;font-family:var(--fp-mono);font-size:12px}
.fhir-studio .fp-ex-t-uri{color:#22863a}
.fhir-studio .fp-ex-note{margin-left:8px;color:var(--fp-text3);font-size:12px;font-weight:400}
.fhir-studio .fp-ex-i{font-style:normal;color:var(--fp-text3);font-size:11px;margin-left:3px}
.fhir-studio .fp-ex-kids{position:relative}
.fhir-studio .fp-ex-kids::before{content:"";position:absolute;top:0;bottom:4px;left:calc(10px + var(--d) * 18px);border-left:1px solid var(--fp-border)}
.fhir-studio .fp-ex-group>summary .fp-ex-v{font-weight:400;color:var(--fp-text3)}
.fhir-studio .fp-ex-resource>summary.fp-ex-row{background:var(--fp-bg2);margin-top:6px;padding-top:6px;padding-bottom:6px}
.fhir-studio .fp-ex-resource>summary .fp-ex-l{color:var(--fp-text);font-weight:600}
.fhir-studio .fp-ex-rt{display:inline-block;margin-right:8px;padding:0 6px;border-radius:4px;background:var(--fp-bg);border:1px solid var(--fp-border);font-size:11px;font-weight:600;color:var(--fp-text2)}
.fhir-studio .fp-ex-resource:target>summary{outline:2px solid var(--fp-border)}
.fhir-studio .fp-ex-l[hx-get]{cursor:help}
.fhir-studio .fp-ex-l[hx-get]:hover{color:var(--fp-text);text-decoration:underline dotted;text-underline-offset:3px}
.fhir-studio .fp-ex-dr{position:fixed;top:0;right:0;bottom:0;z-index:50;width:min(520px,80%);overflow:auto;background:var(--fp-bg);border-left:1px solid var(--fp-border);box-shadow:-8px 0 24px rgba(0,0,0,.08);font-size:14px;line-height:20px}
.fhir-studio .fp-ex-dr:empty{display:none}
.fhir-studio .fp-ex-dr-in{padding:0 20px 20px}
.fhir-studio .fp-ex-dr .fp-dr-h{position:sticky;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:0 -20px 6px;padding:14px 20px 12px;background:var(--fp-bg2);border-bottom:1px solid var(--fp-border)}
.fhir-studio .fp-ex-dr .fp-dr-x{cursor:pointer;padding:2px 8px;border:0;border-radius:6px;background:none;color:var(--fp-text2);font:inherit}
.fhir-studio .fp-ex-dr .fp-dr-x:hover{background:var(--fp-hover);color:var(--fp-text)}
.fhir-studio .fp-ex-st{flex:none;font-size:12px;line-height:18px;padding:0 8px;border-radius:10px;white-space:nowrap}
.fhir-studio .fp-ex-st-valid{background:#dcfce7;color:#166534}
.fhir-studio .fp-ex-st-errors{background:#fee2e2;color:#991b1b}
.fhir-studio .fp-ex-st-warn{background:#fef3c7;color:#92400e}
.fhir-studio .fp-ex-chips .fp-ex-st{margin-right:6px}
.fhir-studio .fp-ex-iss{display:inline-block;margin-left:8px;padding:0 6px;border-radius:4px;font-size:12px;line-height:18px;max-width:520px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.fhir-studio .fp-ex-iss-error,.fhir-studio .fp-ex-iss-fatal{background:#fee2e2;color:#991b1b}
.fhir-studio .fp-ex-iss-warning,.fhir-studio .fp-ex-iss-information{background:#fef3c7;color:#92400e}
.fhir-studio .fp-ex-row.fp-ex-bad{box-shadow:inset 3px 0 0 #dc2626}
.fhir-studio .fp-ex-row.fp-ex-warn{box-shadow:inset 3px 0 0 #d97706}
.fhir-studio .fp-ex-row:target{background:var(--fp-hover)}
.fhir-studio .fp-ex-issues{margin:12px 24px}
.fhir-studio .fp-ex-chips{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 24px 10px}
.fhir-studio .fp-ex-k{font-size:12px;color:var(--fp-text3);margin-right:2px}
.fhir-studio a.fp-ex-chip{font-size:12px;line-height:18px;padding:1px 8px;border-radius:10px;background:var(--fp-bg2);color:var(--fp-text)}
.fhir-studio a.fp-ex-chip:hover{background:var(--fp-hover);text-decoration:none}
.fhir-studio a.fp-ex-act{font-size:12px;margin-left:auto}
.fhir-studio .fp-ex-toc{display:flex;flex-wrap:wrap;gap:6px;padding:12px 24px 0}
.fhir-studio .fp-ex-toc a{font-size:12px;padding:3px 8px;border:1px solid var(--fp-border);border-radius:4px;color:var(--fp-text)}
.fhir-studio .fp-ex-toc a:hover{background:var(--fp-hover);text-decoration:none}
</style>`;
}

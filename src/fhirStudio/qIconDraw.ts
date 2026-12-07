/**
 * Draws the small inline SVG icon of a Questionnaire role (Library, Module, Scenario, Form)
 * @param opts.role Library, Module, Scenario or Form
 */
export default function (_ctx: Context, _session: Session | null, opts: { role: string }): string {
    const p: Record<string, string> = {
        Library: `<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16 5 3.5-1 3 15.5-3.5 1z"/>`,
        Module: `<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>`,
        Scenario: `<path d="M9 5h11M9 12h11M9 19h11"/><path d="m3 5 1.5 1.5L7 4M3 12l1.5 1.5L7 11"/><circle cx="5" cy="19" r="1.5"/>`,
        Form: `<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>`,
    };
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[opts.role] ?? p.Form}</svg>`;
}

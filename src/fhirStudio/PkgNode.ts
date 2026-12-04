/** One package in the installed-packages tree: texts final, children are its dependencies. */
export type PkgNode = {
    name: string; version: string; canonicals: string; description: string;
    /** Grey note instead of the description: "shown above", "requested", "dependency", … — empty for none. */
    note: string;
    href: string;
    children: PkgNode[];
};

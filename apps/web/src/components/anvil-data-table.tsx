import type { ReactNode } from "react";

export type TableDensity = "compact" | "standard" | "comfortable";

export function AnvilDataTable({ label, density = "standard", headings, children }: {
  label: string;
  density?: TableDensity;
  headings: ReactNode;
  children: ReactNode;
}): React.ReactElement {
  return (
    <div className="anvil-table-scroller" tabIndex={0} role="region" aria-label={label}>
      <table className="anvil-table" data-density={density} aria-label={label}>
        <thead><tr>{headings}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

import { notFound } from "next/navigation";
import { PROJECT_NAV_ITEMS, Badge, Button, StatusState } from "@searchanvil/ui";
import { DesktopShell } from "@/components/desktop-shell";
import { AnvilDataTable } from "@/components/anvil-data-table";

export default function AnvilShowcase(): React.ReactElement {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <DesktopShell projectName="Component showcase" items={PROJECT_NAV_ITEMS("demo")} pathname="/dev/anvil">
      <div className="anvil-page">
        <header className="anvil-page-heading"><h1>Anvil UI component showcase</h1></header>
        <div className="anvil-table-tools">
          <Button>Primary action</Button><Button disabled>Unavailable action</Button>
          <Badge tone="success">Completed</Badge><Badge tone="danger">Failed</Badge>
        </div>
        <AnvilDataTable label="Fixture table" density="compact" headings={<><th scope="col">URL</th><th scope="col">Response</th></>}>
          <tr><td className="anvil-url">https://example.test/</td><td>200</td></tr>
          <tr><td className="anvil-url">https://example.test/missing</td><td>404</td></tr>
        </AnvilDataTable>
        <StatusState kind="empty" title="No audit history" description="An audit result appears here after completion." />
      </div>
    </DesktopShell>
  );
}

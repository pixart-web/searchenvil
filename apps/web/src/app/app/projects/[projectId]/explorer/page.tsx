import { ResearchWorkspace } from "@/components/research-workspace";

export default async function ModulePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <ResearchWorkspace projectId={projectId} section="explorer" />;
}

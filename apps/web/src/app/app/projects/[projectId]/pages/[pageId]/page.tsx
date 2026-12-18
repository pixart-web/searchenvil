"use client";

import { use } from "react";
import { PageDetails } from "@/components/page-details";

export default function PageDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; pageId: string }>;
}): React.ReactElement {
  const { projectId, pageId } = use(params);
  return <PageDetails projectId={projectId} pageId={pageId} />;
}

"use client";

import { use } from "react";
import { IssueDetails } from "@/components/issue-details";

export default function IssueDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; issueId: string }>;
}): React.ReactElement {
  const { projectId, issueId } = use(params);
  return <IssueDetails projectId={projectId} issueId={issueId} />;
}

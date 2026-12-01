"use client";

import { createContext, useContext } from "react";

export const ProjectSiteContext = createContext<string | undefined>(undefined);

export function useProjectSite(): string | undefined {
  return useContext(ProjectSiteContext);
}

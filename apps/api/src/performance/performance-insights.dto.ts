import { IsIn, IsOptional, IsUUID, Matches } from "class-validator";
import type { InsightDevice } from "@searchanvil/shared";

export class PerformanceInsightsDto {
  @IsUUID()
  siteId!: string;

  @IsOptional()
  @IsUUID()
  pageId?: string;

  @IsIn(["mobile", "desktop"])
  device!: InsightDevice;

  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{20,128}$/)
  apiKey?: string;
}

import { IsOptional, IsUUID } from "class-validator";

export class SiteSelectionQueryDto {
  @IsOptional()
  @IsUUID()
  siteId?: string;
}

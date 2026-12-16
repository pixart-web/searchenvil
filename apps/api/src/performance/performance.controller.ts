import { Throttle } from "@nestjs/throttler";
import { PerformanceInsightsDto } from "./performance-insights.dto";
import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, UseGuards } from "@nestjs/common";
import { SiteSelectionQueryDto } from "../sites/dto/site-selection-query.dto";
import { OrgRolesGuard } from "../auth/guards/org-roles.guard";
import { RequireRole } from "../auth/decorators/require-role.decorator";
import { PerformanceService } from "./performance.service";

@Controller("organizations/:organizationId/projects/:projectId/performance")
@UseGuards(OrgRolesGuard)
@RequireRole("MEMBER")
export class PerformanceController {
  constructor(private readonly performanceService: PerformanceService) {}

  @Post("insights")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  insights(
    @Param("organizationId") organizationId: string,
    @Param("projectId") projectId: string,
    @Body() input: PerformanceInsightsDto,
  ) {
    return this.performanceService.insights(organizationId, projectId, input);
  }

  @Get()
  list(
    @Param("organizationId") organizationId: string,
    @Param("projectId") projectId: string,
    @Query() query: SiteSelectionQueryDto,
  ) {
    return this.performanceService.list(organizationId, projectId, query.siteId);
  }
}

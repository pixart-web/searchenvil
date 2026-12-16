import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { IsIn, IsISO8601, IsOptional, Matches, MaxLength } from "class-validator";
import { OrgRolesGuard } from "../auth/guards/org-roles.guard";
import { RequireRole } from "../auth/decorators/require-role.decorator";
import { PrismaService } from "../common/prisma/prisma.service";
import { ProjectsService } from "./projects.service";

const statuses = ["TODO", "IN_PROGRESS", "DONE", "ARCHIVED"] as const;

class CreateSeoTaskDto {
  @Matches(/\S/)
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsISO8601({ strict: true })
  dueDate?: string;
}

class ChangeSeoTaskStatusDto {
  @IsIn(statuses)
  status!: (typeof statuses)[number];
}

@Controller("organizations/:organizationId/projects/:projectId/seo-tasks")
@UseGuards(OrgRolesGuard)
@RequireRole("MEMBER")
export class SeoTasksController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async list(
    @Param("organizationId") org: string,
    @Param("projectId", ParseUUIDPipe) projectId: string,
  ) {
    await this.projects.getOrThrow(org, projectId);
    return this.prisma.seoTask.findMany({
      where: { projectId, status: { not: "ARCHIVED" } },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
      take: 200,
    });
  }

  @Post()
  async create(
    @Param("organizationId") org: string,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Body() input: CreateSeoTaskDto,
  ) {
    await this.projects.getOrThrow(org, projectId);
    return this.prisma.seoTask.create({
      data: {
        projectId,
        title: input.title.trim(),
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
      },
    });
  }

  @Patch(":taskId")
  @HttpCode(204)
  async update(
    @Param("organizationId") org: string,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body() input: ChangeSeoTaskStatusDto,
  ): Promise<void> {
    await this.projects.getOrThrow(org, projectId);
    const result = await this.prisma.seoTask.updateMany({
      where: { id: taskId, projectId },
      data: { status: input.status },
    });
    if (!result.count) throw new NotFoundException("SEO task not found.");
  }
}

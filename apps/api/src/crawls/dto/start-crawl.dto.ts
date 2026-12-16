import {
  ArrayMaxSize, ArrayNotEmpty, IsArray, IsInt, IsISO8601, IsOptional, IsString, Matches,
  Max, MaxLength, Min, MinLength,
} from "class-validator";

export class StartCrawlDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  maxPages?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  maxDepth?: number;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  urls?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @Matches(/^\/(?!\/)[^\s?#\\]*$/, { each: true })
  @MaxLength(256, { each: true })
  includePaths?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @Matches(/^\/(?!\/)[^\s?#\\]*$/, { each: true })
  @MaxLength(256, { each: true })
  excludePaths?: string[];

  @IsOptional()
  @Matches(/^[\x21-\x7e][\x20-\x7e]*$/)
  @MaxLength(180)
  userAgent?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  requestDelayMs?: number;

  @IsOptional()
  @IsString()
  @MaxLength(4096)
  additionalRobots?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  sourceTerms?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  cssSelectors?: string[];

  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  scheduledAt?: string;
}

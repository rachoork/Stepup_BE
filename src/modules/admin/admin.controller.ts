import { Body, Controller, Get, Header, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AuthUser } from '../../common/types/auth-user.type';
import { GenerateAiQuestionDto } from '../questions/dto/generate-ai-question.dto';
import { GenerateAiQuestionResponse, QuestionsAiService } from '../questions/questions-ai.service';
import { AdminService } from './admin.service';
import { ImportQuestionBankQueryDto } from './dto/import-question-bank.dto';
import { UpsertDsaQuestionDto } from './dto/upsert-dsa-question.dto';
import { UpsertTechQuestionDto } from './dto/upsert-tech-question.dto';
import { QuestionBankImportService } from './question-bank-import.service';
import { SuperAdminGuard } from './super-admin.guard';

class DateRangeQueryDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}

class TrafficQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsIn(['day'])
  granularity?: 'day';
}

class InterestQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

class UsageQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize?: number;
}

class ExportQueryDto extends DateRangeQueryDto {
  @IsIn(['users', 'traffic', 'questions'])
  type!: 'users' | 'traffic' | 'questions';
}

@ApiTags('admin')
@ApiBearerAuth('bearer')
@Controller('admin')
@UseGuards(JwtAuthGuard, SuperAdminGuard)
export class AdminController {
  public constructor(
    private readonly adminService: AdminService,
    private readonly questionsAiService: QuestionsAiService,
    private readonly questionBankImportService: QuestionBankImportService,
  ) {}

  @Get('overview')
  public overview(@CurrentUser() user: AuthUser): Promise<Record<string, unknown>> {
    return this.adminService.overview(user);
  }

  @Get('traffic')
  public traffic(@CurrentUser() user: AuthUser, @Query() query: TrafficQueryDto): Promise<Record<string, unknown>[]> {
    return this.adminService.traffic(user, query.from, query.to, query.granularity ?? 'day');
  }

  @Get('questions/interest')
  public questionInterest(
    @CurrentUser() user: AuthUser,
    @Query() query: InterestQueryDto,
  ): Promise<Record<string, unknown>[]> {
    return this.adminService.questionInterest(user, query.from, query.to, query.limit ?? 10);
  }

  @Get('users/usage')
  public usersUsage(@CurrentUser() user: AuthUser, @Query() query: UsageQueryDto): Promise<Record<string, unknown>[]> {
    return this.adminService.usersUsage(user, query.from, query.to, query.page ?? 1, query.pageSize ?? 50);
  }

  @Get('funnel')
  public funnel(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto): Promise<Record<string, number>> {
    return this.adminService.funnel(user, query.from, query.to);
  }

  @Get('category-breakdown')
  public categoryBreakdown(
    @CurrentUser() user: AuthUser,
    @Query() query: DateRangeQueryDto,
  ): Promise<Record<string, unknown>[]> {
    return this.adminService.categoryBreakdown(user, query.from, query.to);
  }

  @Get('errors')
  public errors(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto): Promise<Record<string, unknown>[]> {
    return this.adminService.errors(user, query.from, query.to);
  }

  @Get('code-runs/metrics')
  public codeRunMetrics(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto): Promise<Record<string, unknown>> {
    return this.adminService.codeRunMetrics(user, query.from, query.to);
  }

  @Get('code-runs/question-interest')
  public codeRunQuestionInterest(
    @CurrentUser() user: AuthUser,
    @Query() query: DateRangeQueryDto,
  ): Promise<Record<string, unknown>[]> {
    return this.adminService.codeRunQuestionInterest(user, query.from, query.to);
  }

  @Get('code-runs/language-breakdown')
  public codeRunLanguageBreakdown(
    @CurrentUser() user: AuthUser,
    @Query() query: DateRangeQueryDto,
  ): Promise<Record<string, unknown>[]> {
    return this.adminService.codeRunLanguageBreakdown(user, query.from, query.to);
  }

  @Get('code-runs/errors')
  public codeRunErrors(
    @CurrentUser() user: AuthUser,
    @Query() query: DateRangeQueryDto,
  ): Promise<Record<string, unknown>[]> {
    return this.adminService.codeRunErrors(user, query.from, query.to);
  }

  @Get('export')
  @Header('Content-Type', 'text/csv')
  public async exportData(@CurrentUser() user: AuthUser, @Query() query: ExportQueryDto): Promise<string> {
    return this.adminService.exportData(user, query.type, query.from, query.to);
  }

  /**
   * Super-admin only endpoint for force-fresh generation from LLM.
   * Never serves from shared pool.
   */
  @Post('questions/ai/generate-new')
  public generateNewAiQuestionForAdmin(
    @CurrentUser() user: AuthUser,
    @Body() dto: GenerateAiQuestionDto,
  ): Promise<GenerateAiQuestionResponse> {
    return this.questionsAiService.generate({
      ...dto,
      strategy: 'fresh',
      userId: dto.userId ?? user.id,
    });
  }

  /**
   * Super-admin DSA question bank import (enriched CSV).
   * This replaces the full DSA dataset.
   */
  @Post('question-banks/dsa/import')
  @UseInterceptors(FileInterceptor('file'))
  public async importDsaQuestionBank(
    @CurrentUser() _user: AuthUser,
    @Query() query: ImportQuestionBankQueryDto,
    @UploadedFile() file?: { buffer?: Buffer },
  ): Promise<{ mode: 'upsert' | 'replace'; dryRun: boolean; imported: number }> {
    const mode = (query.mode ?? 'upsert') as 'upsert' | 'replace';
    const dryRun = query.dryRun === 'true';
    const csvText = file?.buffer?.toString('utf-8') ?? '';

    if (dryRun) {
      const parsed = this.questionBankImportService.parseDsaEnrichedCsv(csvText);
      return { mode, dryRun: true, imported: parsed.count };
    }

    const result =
      mode === 'replace'
        ? await this.questionBankImportService.importDsaEnrichedCsvReplace(csvText)
        : await this.questionBankImportService.importDsaEnrichedCsv(csvText);
    return { mode, dryRun: false, imported: result.imported };
  }

  @Get('question-banks/dsa/template')
  @Header('Content-Type', 'text/csv')
  public dsaTemplate(): string {
    return [
      'S.No,Patterns,Difficulty,Title,Problem Description,Input,Output,Constraints,Tags,Hints,Sample Example 1,Sample Example 2,Test Case Inputs,Test Case Outputs,Important Notes,Time Complexity,Space Complexity,Memory Complexity',
      '1,"Two Pointers, sliding window",Medium,Distinct Signal Span,Problem...,Input...,Output...,"1 ≤ length ≤ 100,000","array, hash-table",Hints...,"Input: ...","Input: ...","a=1; b=2","3;4",Notes...,O(n),O(1),Memory...',
      '',
    ].join('\n');
  }

  /**
   * Upsert a single DSA question (admin form).
   * This does NOT delete other questions.
   */
  @Post('question-banks/dsa/question')
  public async upsertSingleDsaQuestion(
    @CurrentUser() _user: AuthUser,
    @Body() dto: UpsertDsaQuestionDto,
  ): Promise<{ imported: number }> {
    return this.questionBankImportService.upsertSingleDsaQuestion({
      externalId: dto.externalId.trim(),
      title: dto.title.trim(),
      difficulty: dto.difficulty,
      patterns: dto.patterns ?? [],
      tags: dto.tags ?? [],
      problemDescription: dto.problemDescription ?? '',
      inputDescription: dto.inputDescription ?? '',
      outputDescription: dto.outputDescription ?? '',
      constraints: dto.constraints ?? '',
      hints: dto.hints ?? '',
      sampleExamples: dto.sampleExamples ?? [],
      testCaseInputs: dto.testCaseInputs ?? [],
      testCaseOutputs: dto.testCaseOutputs ?? [],
      importantNotes: dto.importantNotes ?? '',
      timeComplexity: dto.timeComplexity ?? null,
      spaceComplexity: dto.spaceComplexity ?? null,
      memoryComplexity: dto.memoryComplexity ?? null,
    });
  }

  @Post('question-banks/tech/import')
  @UseInterceptors(FileInterceptor('file'))
  public async importTechQuestionBank(
    @CurrentUser() _user: AuthUser,
    @Query() query: ImportQuestionBankQueryDto,
    @UploadedFile() file?: { buffer?: Buffer },
  ): Promise<{ mode: 'upsert' | 'replace'; dryRun: boolean; imported: number }> {
    const mode = (query.mode ?? 'upsert') as 'upsert' | 'replace';
    const dryRun = query.dryRun === 'true';
    const jsonText = file?.buffer?.toString('utf-8') ?? '';

    if (dryRun) {
      const parsed = this.questionBankImportService.parseTechQuestionsJson(jsonText);
      return { mode, dryRun: true, imported: parsed.count };
    }

    const result =
      mode === 'replace'
        ? await this.questionBankImportService.importTechQuestionsJsonReplace(jsonText)
        : await this.questionBankImportService.importTechQuestionsJsonUpsert(jsonText);
    return { mode, dryRun: false, imported: result.imported };
  }

  /**
   * Super-admin Technical Deep Dives (system design / architecture corpus) JSON import.
   */
  @Post('question-banks/tdd/import')
  @UseInterceptors(FileInterceptor('file'))
  public async importTddQuestionBank(
    @CurrentUser() _user: AuthUser,
    @Query() query: ImportQuestionBankQueryDto,
    @UploadedFile() file?: { buffer?: Buffer },
  ): Promise<{ mode: 'upsert' | 'replace'; dryRun: boolean; imported: number; hasBundle?: boolean }> {
    const mode = (query.mode ?? 'upsert') as 'upsert' | 'replace';
    const dryRun = query.dryRun === 'true';
    const jsonText = file?.buffer?.toString('utf-8') ?? '';

    if (dryRun) {
      const parsed = this.questionBankImportService.parseTddQuestionsJson(jsonText);
      return { mode, dryRun: true, imported: parsed.count, hasBundle: parsed.hasBundle };
    }

    const result =
      mode === 'replace'
        ? await this.questionBankImportService.importTddQuestionsJsonReplace(jsonText)
        : await this.questionBankImportService.importTddQuestionsJsonUpsert(jsonText);
    return { mode, dryRun: false, imported: result.imported };
  }

  @Post('question-banks/tech/question')
  public async upsertSingleTechQuestion(
    @CurrentUser() _user: AuthUser,
    @Body() dto: UpsertTechQuestionDto,
  ): Promise<{ imported: number }> {
    return this.questionBankImportService.upsertSingleTechQuestion(dto);
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CodeRunEntity } from './code-run.entity';
import { Judge0LanguageEntity } from './judge0-language.entity';

interface RunCodeInput {
  userId: string;
  questionId?: string;
  language?: string;
  languageId?: number;
  sourceCode: string;
  stdin?: string;
}

@Injectable()
export class CodeRunsService {
  public constructor(
    @InjectRepository(CodeRunEntity)
    private readonly repository: Repository<CodeRunEntity>,
    @InjectRepository(Judge0LanguageEntity)
    private readonly judge0LanguageRepository: Repository<Judge0LanguageEntity>,
  ) {}

  public async createRun(input: RunCodeInput): Promise<CodeRunEntity> {
    if (input.sourceCode.length > 100_000) {
      throw new BadRequestException('Source code too large');
    }

    const judge0Key = process.env.JUDGE0_API_KEY;
    if (!judge0Key) {
      return this.repository.save(
        this.repository.create({
          ...input,
          questionId: input.questionId ?? 'dsa-code-run',
          language: input.language ?? 'plaintext',
          stdin: input.stdin ?? null,
          status: 'completed',
          stdout: 'Mock run: configure JUDGE0_API_KEY for real execution.',
          stderr: null,
          compileOutput: null,
          provider: 'mock',
          timeMs: 1,
          memoryKb: 1024,
          providerRunId: null,
          errorMessage: null,
        }),
      );
    }

    const host = process.env.JUDGE0_API_HOST;
    if (!host) {
      throw new BadRequestException('JUDGE0_API_HOST is required when JUDGE0_API_KEY is configured');
    }

    const submitResponse = await fetch(`${host}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RapidAPI-Key': judge0Key,
        'X-RapidAPI-Host': host.replace(/^https?:\/\//, ''),
      },
      body: JSON.stringify({
        language_id: input.languageId ?? (await this.resolveJudgeLanguageId(input.language ?? '')),
        source_code: input.sourceCode,
        stdin: input.stdin ?? '',
      }),
    });

    if (!submitResponse.ok) {
      throw new BadRequestException(`Code run provider failed with ${submitResponse.status}`);
    }

    const payload = (await submitResponse.json()) as Record<string, unknown>;
    return this.repository.save(
      this.repository.create({
        ...input,
        questionId: input.questionId ?? 'dsa-code-run',
        language: input.language ?? 'plaintext',
        stdin: input.stdin ?? null,
        status: ((payload.status as Record<string, unknown> | undefined)?.description as string) ?? 'completed',
        stdout: (payload.stdout as string | null) ?? null,
        stderr: (payload.stderr as string | null) ?? null,
        compileOutput: (payload.compile_output as string | null) ?? null,
        provider: 'judge0',
        providerRunId: (payload.token as string | null) ?? null,
        timeMs: payload.time ? Number(payload.time) : null,
        memoryKb: payload.memory ? Number(payload.memory) : null,
        errorMessage: (payload.message as string | null) ?? null,
      }),
    );
  }

  public async getRunById(id: string, userId: string): Promise<CodeRunEntity> {
    const run = await this.repository.findOne({ where: { id, userId } });
    if (!run) {
      throw new NotFoundException(`Run ${id} not found`);
    }
    return run;
  }

  private async resolveJudgeLanguageId(language: string): Promise<number> {
    const alias = this.normalizeLanguageAlias(language);
    if (alias) {
      return alias;
    }

    const row = await this.judge0LanguageRepository.query(
      `
      SELECT language_id
      FROM judge0_languages
      WHERE LOWER(language) = LOWER($1)
      LIMIT 1
      `,
      [language.trim()],
    );
    const fromDb = Number(row?.[0]?.language_id);
    if (Number.isFinite(fromDb) && fromDb > 0) {
      return fromDb;
    }

    // Safe fallback keeps existing behavior if DB mapping is missing.
    return 71;
  }

  private normalizeLanguageAlias(language: string): number | null {
    const normalized = language.toLowerCase();
    if (normalized === 'python' || normalized === 'python3' || normalized === 'python 3') {
      return 71;
    }
    if (normalized === 'javascript' || normalized === 'js') {
      return 63;
    }
    if (normalized === 'typescript') {
      return 74;
    }
    if (normalized === 'java') {
      return 62;
    }
    if (normalized === 'cpp' || normalized === 'c++') {
      return 54;
    }
    return null;
  }
}

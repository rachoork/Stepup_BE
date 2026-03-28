import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';

import { Difficulty, QuestionCategory } from '../../common/enums';
import { CreateQuestionDto } from './dto/create-question.dto';
import { GenerateAiQuestionDto } from './dto/generate-ai-question.dto';
import { QuestionEntity } from './question.entity';
import { QuestionsService } from './questions.service';

export type AiQuestionOrigin = 'shared_pool' | 'ai_new';

export interface GenerateAiQuestionResponse {
  origin: AiQuestionOrigin;
  question: QuestionEntity;
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const codeBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = codeBlock ? codeBlock[1]!.trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function normalizeDifficulty(value: string | undefined, fallback: Difficulty): Difficulty {
  const n = (value ?? '').trim().toLowerCase();
  if (n === 'easy') {
    return Difficulty.EASY;
  }
  if (n === 'medium') {
    return Difficulty.MEDIUM;
  }
  if (n === 'hard') {
    return Difficulty.HARD;
  }
  return fallback;
}

const VALID_CATEGORIES = new Set<string>(['HLD', 'LLD', 'DB', 'TD', 'STAR']);

function parseCategory(value: string | undefined, fallback: QuestionCategory): QuestionCategory {
  const v = (value ?? '').trim().toUpperCase();
  return VALID_CATEGORIES.has(v) ? (v as QuestionCategory) : fallback;
}

function buildCreateDtoFromParsed(
  parsed: Record<string, unknown>,
  fallbackCategory: QuestionCategory,
  lockedDifficulty?: string,
): CreateQuestionDto {
  const metaKeys = new Set(['id', 'title', 'category', 'difficulty', 'config']);
  const baseConfig =
    typeof parsed.config === 'object' && parsed.config !== null
      ? { ...(parsed.config as Record<string, unknown>) }
      : {};

  for (const [key, val] of Object.entries(parsed)) {
    if (!metaKeys.has(key) && val !== undefined) {
      baseConfig[key] = val;
    }
  }

  baseConfig.source = 'ai_generated';

  const idRaw = String(parsed.id ?? '').trim();
  const id =
    idRaw.length > 0 ? idRaw.slice(0, 256) : `ai_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

  const title = String(parsed.title ?? 'AI-generated question').slice(0, 500);
  const category = parseCategory(String(parsed.category), fallbackCategory);
  const difficulty = normalizeDifficulty(
    lockedDifficulty ?? String(parsed.difficulty ?? ''),
    Difficulty.MEDIUM,
  );

  return {
    id,
    title,
    category,
    difficulty,
    config: baseConfig,
  };
}

function buildGenerationPrompt(dto: GenerateAiQuestionDto, effectiveFresh: boolean): string {
  const lines = [
    'You are generating interview practice questions for a system-design prep app.',
    `Target category: ${dto.category}.`,
    effectiveFresh
      ? 'Generate a brand-new question (not a variation of a famous trivial exercise unless asked).'
      : 'Generate one strong question suitable for the shared question bank.',
    dto.targetLevel ? `Target seniority / level: ${dto.targetLevel}.` : '',
    dto.preferDifficulty ? `Preferred difficulty hint: ${dto.preferDifficulty}.` : '',
    dto.difficulty && dto.prompt?.trim()
      ? `Difficulty must be: ${dto.difficulty} (author flow).`
      : '',
    typeof dto.recentAverageScore === 'number'
      ? `User recent average score in this category: ${dto.recentAverageScore}/100 (sample size ${dto.submissionsSampleSize ?? 'unknown'}).`
      : '',
    dto.avoidTitles?.length
      ? `Avoid duplicating these titles (or very close paraphrases): ${dto.avoidTitles.join('; ')}.`
      : '',
    dto.prompt?.trim() ? `Author brief / user prompt:\n${dto.prompt.trim()}` : '',
    '',
    'Return a single JSON object only (no markdown outside the object) with this shape:',
    '{',
    '  "id": "kebab-case-unique-id",',
    '  "title": "short title",',
    `  "category": "${dto.category}",`,
    '  "difficulty": "Easy" | "Medium" | "Hard",',
    '  "config": {',
    '    "description": "1-3 paragraph prompt for the candidate",',
    '    "source": "ai_generated",',
    '    "tags": ["string"],',
    '    "estimatedMinutes": 45,',
    '    For HLD: include "steps" with keys requirements, coreEntities, apiInterface, dataFlow, hld, deepDives — each { enabled, instructions, rubric }.',
    '    For LLD include plausible "lldSteps" object; for DB "dbSteps"; for TD "tdSteps" and optional "tdTopics"; for STAR "starSteps".',
    '    Use realistic interview-style content.',
    '  }',
    '}',
    'Ensure "config.source" is exactly "ai_generated".',
  ];
  return lines.filter(Boolean).join('\n');
}

@Injectable()
export class QuestionsAiService {
  public constructor(
    @InjectRepository(QuestionEntity)
    private readonly questionsRepository: Repository<QuestionEntity>,
    private readonly questionsService: QuestionsService,
  ) {}

  public async generate(dto: GenerateAiQuestionDto): Promise<GenerateAiQuestionResponse> {
    const hasPrompt = Boolean(dto.prompt?.trim());
    const strategy = dto.strategy ?? 'next';
    const effectiveFresh = hasPrompt || strategy === 'fresh';

    if (!effectiveFresh) {
      const fromPool = await this.pickFromSharedPool(dto);
      if (fromPool) {
        await this.recordExposure(dto.userId, fromPool.id);
        return { origin: 'shared_pool', question: fromPool };
      }
    }

    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'OpenRouter API key is not configured on the server (OPENROUTER_API_KEY).',
      );
    }

    const model =
      process.env.OPENROUTER_AI_QUESTIONS_MODEL?.trim() || 'google/gemini-2.0-flash-001';
    const userMessage = buildGenerationPrompt(dto, effectiveFresh);

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.65,
        max_tokens: 4096,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new BadGatewayException(
        `OpenRouter question generation failed (${response.status}): ${text.slice(0, 500)}`,
      );
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const content = (((payload.choices as Array<Record<string, unknown>>)?.[0]?.message ??
      {}) as Record<string, unknown>).content as string | undefined;

    const parsed = extractJsonObject(content ?? '');
    if (!parsed) {
      throw new BadRequestException('Model did not return parseable JSON for the question.');
    }

    const createDto = buildCreateDtoFromParsed(parsed, dto.category, dto.difficulty);
    if (dto.difficulty?.trim()) {
      createDto.difficulty = normalizeDifficulty(dto.difficulty, createDto.difficulty);
    }

    const question = await this.questionsService.create(createDto);
    await this.recordExposure(dto.userId, question.id);
    return { origin: 'ai_new', question };
  }

  private async pickFromSharedPool(dto: GenerateAiQuestionDto): Promise<QuestionEntity | null> {
    const excludedIds = new Set<string>(dto.excludeQuestionIds ?? []);
    if (dto.userId) {
      const previouslySeen = await this.findSeenQuestionIds(dto.userId);
      for (const id of previouslySeen) {
        excludedIds.add(id);
      }
    }

    const params: unknown[] = [dto.category, 'ai_generated'];
    let idx = 3;
    let excludeClause = '';
    if (excludedIds.size > 0) {
      const ids = [...excludedIds];
      const placeholders = ids.map(() => `$${idx++}`);
      excludeClause = ` AND q.external_id NOT IN (${placeholders.join(', ')})`;
      params.push(...ids);
    }
    let titlesClause = '';
    if (dto.avoidTitles?.length) {
      const placeholders = dto.avoidTitles.map(() => `$${idx++}`);
      titlesClause = ` AND q.title NOT IN (${placeholders.join(', ')})`;
      params.push(...dto.avoidTitles);
    }

    const rows = (await this.questionsRepository.query(
      `
      SELECT q.external_id AS id, q.title, q.category, q.difficulty, q.config
      FROM questions q
      WHERE q.category = $1
        AND (q.config->>'source') = $2
        ${excludeClause}
        ${titlesClause}
      ORDER BY random()
      LIMIT 1
      `,
      params,
    )) as Array<{
      id: string;
      title: string;
      category: QuestionCategory;
      difficulty: Difficulty;
      config: Record<string, unknown>;
    }>;

    const row = rows[0];
    if (!row) {
      return null;
    }

    const entity = this.questionsRepository.create({
      id: row.id,
      title: row.title,
      category: row.category,
      difficulty: row.difficulty,
      config: row.config,
    });
    return entity;
  }

  private async findSeenQuestionIds(userId: string): Promise<string[]> {
    try {
      const rows = (await this.questionsRepository.query(
        `
        SELECT DISTINCT t.question_id
        FROM (
          SELECT question_id FROM workspace_answers WHERE user_id = $1
          UNION
          SELECT question_id FROM submissions WHERE user_id = $1
          UNION
          SELECT question_id FROM ai_question_exposures WHERE user_id = $1
        ) t
        `,
        [userId],
      )) as Array<{ question_id: string }>;

      return rows
        .map((row) => row.question_id)
        .filter((id): id is string => typeof id === 'string' && id.length > 0);
    } catch {
      // If this lookup fails for any reason, don't break generation.
      return [];
    }
  }

  private async recordExposure(userId: string | undefined, questionId: string): Promise<void> {
    if (!userId || !questionId) {
      return;
    }
    try {
      await this.questionsRepository.query(
        `
        INSERT INTO ai_question_exposures (user_id, question_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, question_id) DO NOTHING
        `,
        [userId, questionId],
      );
    } catch {
      // Exposure tracking should never block generation.
    }
  }
}

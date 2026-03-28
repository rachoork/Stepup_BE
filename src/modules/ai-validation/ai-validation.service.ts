import { Injectable } from '@nestjs/common';

export interface ValidateInput {
  apiKey?: string;
  model?: string;
  questionContext: string;
  rubric: string;
  answer: Record<string, unknown>;
}

export interface ValidateResult {
  status: 'ok' | 'needs_improvement';
  feedback: string[];
  messages: string[];
  model: string;
  provider: string;
  verdict?: string;
  strengths?: string[];
  improvements?: string[];
  practiceChecklist?: string[];
  score?: number;
}

@Injectable()
export class AiValidationService {
  public async validate(input: ValidateInput): Promise<ValidateResult> {
    const model = input.model ?? 'google/gemini-2.0-flash-001';

    if (!input.apiKey) {
      return {
        status: 'needs_improvement',
        feedback: [
          'No API key provided; returning deterministic mock validation.',
          'Add OpenRouter API key to receive AI-powered rubric evaluation.',
        ],
        messages: [
          'No API key provided; returning deterministic mock validation.',
          'Add OpenRouter API key to receive AI-powered rubric evaluation.',
        ],
        model,
        provider: 'mock',
        verdict: 'fallback',
        score: 40,
        strengths: [],
        improvements: ['Configure OpenRouter API key'],
        practiceChecklist: ['Add API key', 'Retry validation'],
      };
    }

    const prompt = [
      'Evaluate user answer for interview-system-design context.',
      `Question: ${input.questionContext}`,
      `Rubric: ${input.rubric}`,
      `Answer JSON: ${JSON.stringify(input.answer)}`,
      'Return strict JSON with fields: status (ok|needs_improvement), feedback (string[]).',
    ].join('\n');

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 1200,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) {
      return {
        status: 'needs_improvement',
        feedback: [`Validation failed: OpenRouter returned ${response.status}`],
        messages: [`Validation failed: OpenRouter returned ${response.status}`],
        model,
        provider: 'openrouter',
        verdict: 'provider_failure',
        score: 30,
        strengths: [],
        improvements: ['Retry request', 'Verify provider health'],
        practiceChecklist: ['Retry with same payload', 'Inspect rate limits'],
      };
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const content = (((payload.choices as Array<Record<string, unknown>>)?.[0]?.message ??
      {}) as Record<string, unknown>).content as string | undefined;

    try {
      const parsed = JSON.parse(content ?? '{}') as {
        status?: 'ok' | 'needs_improvement';
        feedback?: string[];
      };
      return {
        status: parsed.status ?? 'needs_improvement',
        feedback: parsed.feedback ?? ['Model response could not be validated.'],
        messages: parsed.feedback ?? ['Model response could not be validated.'],
        model,
        provider: 'openrouter',
        verdict: parsed.status === 'ok' ? 'pass' : 'revise',
        score: parsed.status === 'ok' ? 80 : 55,
        strengths: parsed.status === 'ok' ? ['Relevant answer coverage'] : [],
        improvements: parsed.status === 'ok' ? [] : ['Improve coverage as per rubric'],
        practiceChecklist: ['Refine answer', 'Re-run validation'],
      };
    } catch {
      return {
        status: 'needs_improvement',
        feedback: ['Model response was not valid JSON.'],
        messages: ['Model response was not valid JSON.'],
        model,
        provider: 'openrouter',
        verdict: 'parse_error',
        score: 35,
        strengths: [],
        improvements: ['Retry validation; provider returned malformed payload'],
        practiceChecklist: ['Retry once', 'Switch model if persistent'],
      };
    }
  }
}

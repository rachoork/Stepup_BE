import { Client } from 'pg';

import { DsaQuestionSeed } from './types';

interface UpsertDsaQuestionsOptions {
  /**
   * If true, for each touched question we replace relations (patterns/tags/examples/testcases)
   * with what the import provides. This does NOT affect other questions.
   */
  replaceRelations?: boolean;
}

export async function upsertDsaQuestions(
  client: Client,
  questions: DsaQuestionSeed[],
  options: UpsertDsaQuestionsOptions = {},
): Promise<number> {
  const replaceRelations = options.replaceRelations ?? true;

  for (const question of questions) {
    const upsertResult = await client.query<{ id: string }>(
      `
      INSERT INTO dsa_questions (
        external_id,
        title,
        difficulty,
        problem_description,
        input_description,
        output_description,
        constraints,
        hints,
        important_notes,
        time_complexity,
        space_complexity,
        memory_complexity
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (external_id)
      DO UPDATE SET
        title = EXCLUDED.title,
        difficulty = EXCLUDED.difficulty,
        problem_description = EXCLUDED.problem_description,
        input_description = EXCLUDED.input_description,
        output_description = EXCLUDED.output_description,
        constraints = EXCLUDED.constraints,
        hints = EXCLUDED.hints,
        important_notes = EXCLUDED.important_notes,
        time_complexity = EXCLUDED.time_complexity,
        space_complexity = EXCLUDED.space_complexity,
        memory_complexity = EXCLUDED.memory_complexity
      RETURNING id
      `,
      [
        question.externalId,
        question.title,
        question.difficulty,
        question.problemDescription,
        question.inputDescription,
        question.outputDescription,
        question.constraints,
        question.hints,
        question.importantNotes,
        question.timeComplexity,
        question.spaceComplexity,
        question.memoryComplexity,
      ],
    );

    const questionId = upsertResult.rows[0]!.id;

    if (replaceRelations) {
      await client.query(`DELETE FROM dsa_question_test_cases WHERE question_id = $1`, [questionId]);
      await client.query(`DELETE FROM dsa_question_examples WHERE question_id = $1`, [questionId]);
      await client.query(`DELETE FROM dsa_question_tags WHERE question_id = $1`, [questionId]);
      await client.query(`DELETE FROM dsa_question_patterns WHERE question_id = $1`, [questionId]);
    }

    for (const pattern of question.patterns) {
      const p = pattern.trim();
      if (!p) continue;
      const patternRow = await client.query<{ id: string }>(
        `
        INSERT INTO dsa_patterns (name)
        VALUES ($1)
        ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
        `,
        [p],
      );
      await client.query(
        `INSERT INTO dsa_question_patterns (question_id, pattern_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [questionId, patternRow.rows[0]!.id],
      );
    }

    for (const tag of question.tags) {
      const t = tag.trim();
      if (!t) continue;
      const tagRow = await client.query<{ id: string }>(
        `
        INSERT INTO dsa_tags (name)
        VALUES ($1)
        ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
        `,
        [t],
      );
      await client.query(
        `INSERT INTO dsa_question_tags (question_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [questionId, tagRow.rows[0]!.id],
      );
    }

    for (let i = 0; i < question.sampleExamples.length; i += 1) {
      await client.query(
        `
        INSERT INTO dsa_question_examples (question_id, kind, idx, content)
        VALUES ($1, 'sample', $2, $3)
        ON CONFLICT (question_id, kind, idx) DO UPDATE SET content = EXCLUDED.content
        `,
        [questionId, i + 1, question.sampleExamples[i]!],
      );
    }

    const count = Math.min(question.testCaseInputs.length, question.testCaseOutputs.length);
    for (let i = 0; i < count; i += 1) {
      await client.query(
        `
        INSERT INTO dsa_question_test_cases (question_id, idx, input, output)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (question_id, idx) DO UPDATE SET input = EXCLUDED.input, output = EXCLUDED.output
        `,
        [questionId, i + 1, question.testCaseInputs[i]!, question.testCaseOutputs[i]!],
      );
    }
  }

  return questions.length;
}


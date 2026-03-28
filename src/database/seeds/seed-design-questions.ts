import { Client } from 'pg';

import { DesignQuestionSeed } from './types';

export async function seedDesignQuestions(client: Client, questions: DesignQuestionSeed[]): Promise<number> {
  for (const question of questions) {
    await client.query(
      `
      INSERT INTO questions (external_id, title, category, difficulty, config)
      VALUES ($1, $2, $3, $4, $5::jsonb)
      ON CONFLICT (external_id)
      DO UPDATE SET
        title = EXCLUDED.title,
        category = EXCLUDED.category,
        difficulty = EXCLUDED.difficulty,
        config = EXCLUDED.config
      `,
      [
        question.id,
        question.title,
        question.category,
        question.difficulty,
        JSON.stringify({
          description: question.description,
          source: 'StepUp_Complete_Question_Database.docx',
          seedVersion: '2026-03-23',
        }),
      ],
    );
  }

  return questions.length;
}

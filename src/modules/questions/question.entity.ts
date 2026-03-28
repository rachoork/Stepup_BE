import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { Difficulty, QuestionCategory } from '../../common/enums';

@Entity('questions')
export class QuestionEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  dbId!: string;

  // Public/stable identifier used by UI and existing payloads.
  @Column({ name: 'external_id', type: 'varchar', unique: true })
  id!: string;

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ type: 'enum', enum: QuestionCategory })
  category!: QuestionCategory;

  @Column({ type: 'enum', enum: Difficulty })
  difficulty!: Difficulty;

  @Column({ type: 'jsonb' })
  config!: Record<string, unknown>;
}

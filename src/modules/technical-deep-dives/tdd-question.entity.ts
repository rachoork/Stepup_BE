import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('tdd_questions')
export class TddQuestionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'external_id', type: 'varchar' })
  externalId!: string;

  @Column({ type: 'varchar', default: '' })
  pattern!: string;

  @Column({ type: 'varchar', default: '' })
  difficulty!: string;

  @Column({ type: 'varchar', default: '' })
  role!: string;

  @Column({ name: 'question_type', type: 'varchar', default: '' })
  questionType!: string;

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ name: 'question_description', type: 'text', default: '' })
  questionDescription!: string;

  @Column({ type: 'text', default: '' })
  input!: string;

  @Column({ type: 'text', default: '' })
  output!: string;

  @Column({ name: 'test_check', type: 'text', default: '' })
  testCheck!: string;

  @Column({ name: 'answer_short', type: 'text', default: '' })
  answerShort!: string;

  @Column({ name: 'answer_detailed', type: 'text', default: '' })
  answerDetailed!: string;

  @Column({ name: 'answer_deep_dive', type: 'jsonb', default: () => "'{}'::jsonb" })
  answerDeepDive!: Record<string, unknown>;

  @Column({ name: 'mock_interview', type: 'jsonb', default: () => "'{}'::jsonb" })
  mockInterview!: Record<string, unknown>;

  @Column({ name: 'ui_metadata', type: 'jsonb', default: () => "'{}'::jsonb" })
  uiMetadata!: Record<string, unknown>;

  @Column({ name: 'mermaid_diagrams', type: 'jsonb', default: () => "'{}'::jsonb" })
  mermaidDiagrams!: Record<string, unknown>;

  @Column({ name: 'source_version', type: 'varchar', default: 'v1' })
  sourceVersion!: string;

  @Column({ name: 'import_batch_id', type: 'uuid', nullable: true })
  importBatchId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  checksum!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt!: Date;
}

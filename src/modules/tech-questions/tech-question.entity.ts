import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('tech_questions')
export class TechQuestionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'external_id', type: 'varchar' })
  externalId!: string;

  @Column({ type: 'varchar' })
  pattern!: 'SQL' | 'NoSQL';

  @Column({ type: 'varchar' })
  difficulty!: 'Easy' | 'Medium' | 'Hard+';

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ name: 'problem_statement', type: 'text', default: '' })
  problemStatement!: string;

  @Column({ name: 'schema_or_data_model', type: 'text', default: '' })
  schemaOrDataModel!: string;

  @Column({ name: 'input_or_task', type: 'text', default: '' })
  inputOrTask!: string;

  @Column({ name: 'expected_output', type: 'text', default: '' })
  expectedOutput!: string;

  @Column({ name: 'test_check', type: 'text', default: '' })
  testCheck!: string;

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

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  metadata!: Record<string, unknown>;
}


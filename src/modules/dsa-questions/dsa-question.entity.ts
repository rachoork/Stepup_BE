import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('dsa_questions')
export class DsaQuestionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'external_id', type: 'varchar' })
  externalId!: string;

  @Column({ type: 'varchar' })
  title!: string;

  @Column({ type: 'varchar' })
  difficulty!: string;

  @Column({ name: 'problem_description', type: 'text', default: '' })
  problemDescription!: string;

  @Column({ name: 'input_description', type: 'text', default: '' })
  inputDescription!: string;

  @Column({ name: 'output_description', type: 'text', default: '' })
  outputDescription!: string;

  @Column({ type: 'text', default: '' })
  constraints!: string;

  @Column({ type: 'text', default: '' })
  hints!: string;

  @Column({ name: 'important_notes', type: 'text', default: '' })
  importantNotes!: string;

  @Column({ name: 'time_complexity', type: 'varchar', nullable: true })
  timeComplexity!: string | null;

  @Column({ name: 'space_complexity', type: 'varchar', nullable: true })
  spaceComplexity!: string | null;

  @Column({ name: 'memory_complexity', type: 'text', nullable: true })
  memoryComplexity!: string | null;
}

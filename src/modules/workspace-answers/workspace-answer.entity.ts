import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

import { QuestionCategory } from '../../common/enums';
import { QuestionEntity } from '../questions/question.entity';
import { UserEntity } from '../users/user.entity';

@Entity('workspace_answers')
@Index(['userId', 'questionId'], { unique: true })
export class WorkspaceAnswerEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'question_id', type: 'varchar' })
  questionId!: string;

  @Column({ type: 'enum', enum: QuestionCategory })
  category!: QuestionCategory;

  @Column({ type: 'jsonb' })
  answers!: Record<string, unknown>;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity;

  @ManyToOne(() => QuestionEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id', referencedColumnName: 'id' })
  question!: QuestionEntity;
}

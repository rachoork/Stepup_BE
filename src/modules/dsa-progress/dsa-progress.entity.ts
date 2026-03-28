import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

import { DsaStatus } from '../../common/enums';

@Entity('dsa_progress')
@Index(['userId', 'questionId'], { unique: true })
export class DsaProgressEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ name: 'question_id', type: 'varchar' })
  questionId!: string;

  @Column({ type: 'boolean', default: false })
  completed!: boolean;

  @Column({ type: 'enum', enum: DsaStatus, default: DsaStatus.NOT_STARTED })
  status!: DsaStatus;

  @Column({ type: 'text', default: '' })
  notes!: string;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

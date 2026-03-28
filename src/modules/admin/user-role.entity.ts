import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_roles')
@Index(['userId', 'role'], { unique: true })
export class UserRoleEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar' })
  role!: string;
}

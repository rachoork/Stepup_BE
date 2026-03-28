import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DsaStatus } from '../../common/enums';
import { DsaProgressEntity } from './dsa-progress.entity';

interface UpsertDsaProgressInput {
  userId: string;
  questionId: string;
  completed?: boolean;
  status?: DsaStatus;
  notes: string;
}

@Injectable()
export class DsaProgressService {
  public constructor(
    @InjectRepository(DsaProgressEntity)
    private readonly repository: Repository<DsaProgressEntity>,
  ) {}

  public async upsert(input: UpsertDsaProgressInput): Promise<DsaProgressEntity> {
    const status =
      input.status ?? (typeof input.completed === 'boolean' ? this.statusFromCompleted(input.completed) : undefined);
    const completed = status ? status === DsaStatus.COMPLETED : (input.completed ?? false);
    await this.repository.upsert({ ...input, status: status ?? DsaStatus.NOT_STARTED, completed }, [
      'userId',
      'questionId',
    ]);
    return this.repository.findOneOrFail({
      where: { userId: input.userId, questionId: input.questionId },
    });
  }

  public listByUser(userId: string): Promise<DsaProgressEntity[]> {
    return this.repository.find({ where: { userId }, order: { updatedAt: 'DESC' } });
  }

  private statusFromCompleted(completed: boolean): DsaStatus {
    return completed ? DsaStatus.COMPLETED : DsaStatus.NOT_STARTED;
  }
}

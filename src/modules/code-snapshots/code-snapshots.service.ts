import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CodeSnapshotEntity } from './code-snapshot.entity';

interface UpsertCodeSnapshotInput {
  userId: string;
  questionId: string;
  language: string;
  code: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class CodeSnapshotsService {
  public constructor(
    @InjectRepository(CodeSnapshotEntity)
    private readonly repository: Repository<CodeSnapshotEntity>,
  ) {}

  public async upsert(input: UpsertCodeSnapshotInput): Promise<CodeSnapshotEntity> {
    const existing = await this.repository.findOne({
      where: { userId: input.userId, questionId: input.questionId, language: input.language },
    });
    if (existing) {
      existing.code = input.code;
      existing.metadata = input.metadata ?? {};
      return this.repository.save(existing);
    }
    return this.repository.save(
      this.repository.create({
        ...input,
        metadata: input.metadata ?? {},
      }),
    );
  }

  public listByUser(userId: string): Promise<CodeSnapshotEntity[]> {
    return this.repository.find({ where: { userId }, order: { updatedAt: 'DESC' } });
  }
}

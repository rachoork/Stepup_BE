import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SubmissionCommentEntity } from './submission-comment.entity';
import { SubmissionEntity } from './submission.entity';

interface CreateSubmissionInput {
  userId: string;
  questionId: string;
  answers: Record<string, unknown>;
  score: number;
  validationSummary: Array<Record<string, unknown>>;
}

interface CreateSubmissionCommentInput {
  submissionId: string;
  userId: string;
  authorUserId: string | null;
  authorType: 'USER' | 'REVIEWER' | 'AI' | 'SYSTEM';
  comment: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class SubmissionsService {
  public constructor(
    @InjectRepository(SubmissionEntity)
    private readonly repository: Repository<SubmissionEntity>,
    @InjectRepository(SubmissionCommentEntity)
    private readonly commentRepository: Repository<SubmissionCommentEntity>,
  ) {}

  public create(input: CreateSubmissionInput): Promise<SubmissionEntity> {
    return this.repository.save(this.repository.create(input));
  }

  public listByUser(userId: string, page: number, limit: number): Promise<[SubmissionEntity[], number]> {
    return this.repository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  public async remove(id: string, userId: string): Promise<void> {
    const entity = await this.repository.findOne({ where: { id, userId } });
    if (!entity) {
      throw new NotFoundException(`Submission ${id} not found`);
    }
    await this.repository.remove(entity);
  }

  public async addComment(input: CreateSubmissionCommentInput): Promise<SubmissionCommentEntity> {
    const submission = await this.repository.findOne({
      where: { id: input.submissionId, userId: input.userId },
      select: ['id'],
    });
    if (!submission) {
      throw new NotFoundException(`Submission ${input.submissionId} not found`);
    }
    return this.commentRepository.save(
      this.commentRepository.create({
        submissionId: input.submissionId,
        userId: input.userId,
        authorUserId: input.authorUserId,
        authorType: input.authorType,
        comment: input.comment,
        metadata: input.metadata ?? {},
      }),
    );
  }

  public async listCommentsBySubmission(submissionId: string, userId: string): Promise<SubmissionCommentEntity[]> {
    const submission = await this.repository.findOne({
      where: { id: submissionId, userId },
      select: ['id'],
    });
    if (!submission) {
      throw new NotFoundException(`Submission ${submissionId} not found`);
    }
    return this.commentRepository.find({
      where: { submissionId, userId },
      order: { createdAt: 'ASC' },
    });
  }

  public listCommentsByUser(userId: string): Promise<SubmissionCommentEntity[]> {
    return this.commentRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}

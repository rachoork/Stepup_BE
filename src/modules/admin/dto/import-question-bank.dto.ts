import { IsIn, IsOptional } from 'class-validator';

export class ImportQuestionBankQueryDto {
  /**
   * - upsert: add new + update existing by external_id (default)
   * - replace: wipe and reload entire bank (dangerous)
   */
  @IsOptional()
  @IsIn(['upsert', 'replace'])
  mode?: 'upsert' | 'replace';

  /**
   * If true, parse/validate only; do not touch DB.
   */
  @IsOptional()
  @IsIn(['true', 'false'])
  dryRun?: 'true' | 'false';
}


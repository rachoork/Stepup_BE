import { ForbiddenException } from '@nestjs/common';

export function resolveUserId(authUserId: string, userIdFromPayloadOrPath?: string): string {
  if (!userIdFromPayloadOrPath) {
    return authUserId;
  }
  if (authUserId !== userIdFromPayloadOrPath) {
    throw new ForbiddenException('Cannot access another user scope');
  }
  return authUserId;
}

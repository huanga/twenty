import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AiChatThreadsTarget } from '@/ai-chat/threads/types/AiChatThreadsTarget';

export const isAiChatThreadsTargetEmpty = (target: AiChatThreadsTarget) =>
  'threadIds' in target && !isNonEmptyArray(target.threadIds);

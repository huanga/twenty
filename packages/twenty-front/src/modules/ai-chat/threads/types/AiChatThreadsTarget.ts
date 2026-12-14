import { type RecordGqlOperationFilter } from 'twenty-shared/types';

export type AiChatThreadsTarget =
  | { threadIds: string[] }
  | { allThreadsMatchingFilter: RecordGqlOperationFilter };

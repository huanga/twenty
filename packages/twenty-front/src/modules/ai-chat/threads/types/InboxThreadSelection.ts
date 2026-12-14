import { type RecordGqlOperationFilter } from 'twenty-shared/types';

export type InboxThreadSelection =
  | { threadIds: string[] }
  | { allThreadsMatchingFilter: RecordGqlOperationFilter };

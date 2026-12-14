import { isNonEmptyArray } from 'twenty-shared/utils';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';

export const isInboxThreadSelectionEmpty = (
  threadSelection: InboxThreadSelection,
) =>
  'threadIds' in threadSelection && !isNonEmptyArray(threadSelection.threadIds);

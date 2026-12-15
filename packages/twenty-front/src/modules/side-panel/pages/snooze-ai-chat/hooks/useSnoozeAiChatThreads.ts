import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { useSnoozeInboxThreadsInChannel } from '@/inbox/hooks/useSnoozeInboxThreadsInChannel';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useSnoozeAiChatThreads = () => {
  const inboxThreadSelection = useAtomComponentStateValue(
    inboxThreadSelectionComponentState,
  );
  const isSnoozeInboxForChannel = useAtomComponentStateValue(
    isSnoozeInboxForChannelComponentState,
  );
  const { runInboxThreadAction } =
    useRunInboxThreadAction(inboxThreadSelection);
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { snoozeInboxThreadsInChannel } = useSnoozeInboxThreadsInChannel();

  const hasSelection =
    'filter' in inboxThreadSelection ||
    isNonEmptyArray(inboxThreadSelection.threadIds);

  const snoozeAiChatThreads = ({ snoozedUntil }: { snoozedUntil: Date }) =>
    runInboxThreadAction((target) => {
      if (isSnoozeInboxForChannel) {
        return snoozeInboxThreadsInChannel({ ...target, snoozedUntil });
      }

      return updateAiChatThreadInboxState({
        ...target,
        action: AgentChatInboxAction.SNOOZE,
        snoozedUntil,
      });
    });

  return { hasSelection, snoozeAiChatThreads };
};

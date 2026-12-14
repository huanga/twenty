import { useState } from 'react';

import { useGetThreadIdsFromInboxThreadSelection } from '@/ai-chat/threads/hooks/useGetThreadIdsFromInboxThreadSelection';
import { useMarkAiChatThreadAsDoneInChannel } from '@/ai-chat/threads/hooks/useMarkAiChatThreadAsDoneInChannel';
import { useReopenAiChatThreadInChannel } from '@/ai-chat/threads/hooks/useReopenAiChatThreadInChannel';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { isInboxThreadSelectionEmpty } from '@/ai-chat/threads/utils/isInboxThreadSelectionEmpty';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useExecuteAiChatThreadStatusAction = () => {
  const [isPending, setIsPending] = useState(false);
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { markAiChatThreadAsDoneInChannel } =
    useMarkAiChatThreadAsDoneInChannel();
  const { reopenAiChatThreadInChannel } = useReopenAiChatThreadInChannel();
  const { openSnoozeAiChatInSidePanel } = useOpenSnoozeAiChatInSidePanel();
  const { openAssignAiChatInSidePanel } = useOpenAssignAiChatInSidePanel();
  const { getThreadIdsFromInboxThreadSelection } =
    useGetThreadIdsFromInboxThreadSelection();

  const updateInboxState = async ({
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: AgentChatInboxAction;
    isInChannel: boolean;
  }) => {
    if (isInChannel && action === AgentChatInboxAction.ARCHIVE) {
      await Promise.all(threadIds.map(markAiChatThreadAsDoneInChannel));

      return;
    }

    if (isInChannel && action === AgentChatInboxAction.MOVE_TO_INBOX) {
      await Promise.all(threadIds.map(reopenAiChatThreadInChannel));

      return;
    }

    await updateAiChatThreadInboxState({ threadIds, action });
  };

  const executeAiChatThreadStatusAction = async ({
    threadSelection,
    action,
    isInChannel,
  }: {
    threadSelection: InboxThreadSelection;
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (isPending || isInboxThreadSelectionEmpty(threadSelection)) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ threadSelection, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ threadSelection });
      return;
    }

    setIsPending(true);

    try {
      const threadIds =
        await getThreadIdsFromInboxThreadSelection(threadSelection);

      for (const threadIdsChunk of arrayToChunks(
        threadIds,
        DEFAULT_MUTATION_BATCH_SIZE,
      )) {
        await updateInboxState({
          threadIds: threadIdsChunk,
          action,
          isInChannel,
        });
      }
    } finally {
      setIsPending(false);
    }
  };

  return { executeAiChatThreadStatusAction, isPending };
};

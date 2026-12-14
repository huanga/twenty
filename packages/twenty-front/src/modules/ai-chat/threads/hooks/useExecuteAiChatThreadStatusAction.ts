import { useState } from 'react';

import { useGetAiChatThreadIdsFromTarget } from '@/ai-chat/threads/hooks/useGetAiChatThreadIdsFromTarget';
import { useMarkAiChatThreadAsDoneInChannel } from '@/ai-chat/threads/hooks/useMarkAiChatThreadAsDoneInChannel';
import { useReopenAiChatThreadInChannel } from '@/ai-chat/threads/hooks/useReopenAiChatThreadInChannel';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { type AiChatThreadsTarget } from '@/ai-chat/threads/types/AiChatThreadsTarget';
import { isAiChatThreadsTargetEmpty } from '@/ai-chat/threads/utils/isAiChatThreadsTargetEmpty';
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
  const { getAiChatThreadIdsFromTarget } = useGetAiChatThreadIdsFromTarget();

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
    target,
    action,
    isInChannel,
  }: {
    target: AiChatThreadsTarget;
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (isPending || isAiChatThreadsTargetEmpty(target)) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ target, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ target });
      return;
    }

    setIsPending(true);

    try {
      const threadIds = await getAiChatThreadIdsFromTarget(target);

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

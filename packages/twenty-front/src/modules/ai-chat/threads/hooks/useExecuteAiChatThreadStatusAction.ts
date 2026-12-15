import { useStore } from 'jotai';
import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useGetInboxThreadIdsTargetedInContextStoreOrThrow } from '@/ai-chat/threads/hooks/useGetInboxThreadIdsTargetedInContextStoreOrThrow';
import { useMarkAiChatThreadAsDoneInChannel } from '@/ai-chat/threads/hooks/useMarkAiChatThreadAsDoneInChannel';
import { useReopenAiChatThreadInChannel } from '@/ai-chat/threads/hooks/useReopenAiChatThreadInChannel';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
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
  const { getInboxThreadIdsTargetedInContextStoreOrThrow } =
    useGetInboxThreadIdsTargetedInContextStoreOrThrow();
  const store = useStore();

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
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (!isNonEmptyArray(threadIds) || isPending) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ threadIds, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ threadIds });
      return;
    }

    setIsPending(true);

    try {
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

  const executeAiChatThreadStatusActionOnTargetedRecords = async ({
    contextStoreInstanceId,
    action,
    isInChannel,
  }: {
    contextStoreInstanceId: string;
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    const isWholeViewTargeted =
      store.get(
        contextStoreTargetedRecordsRuleComponentState.atomFamily({
          instanceId: contextStoreInstanceId,
        }),
      ).mode === 'exclusion';

    if (isWholeViewTargeted && action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ contextStoreInstanceId, isInChannel });
      return;
    }

    if (isWholeViewTargeted && action === 'assign') {
      openAssignAiChatInSidePanel({ contextStoreInstanceId });
      return;
    }

    await executeAiChatThreadStatusAction({
      threadIds: await getInboxThreadIdsTargetedInContextStoreOrThrow(
        contextStoreInstanceId,
      ),
      action,
      isInChannel,
    });
  };

  return {
    executeAiChatThreadStatusAction,
    executeAiChatThreadStatusActionOnTargetedRecords,
    isPending,
  };
};

import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import {
  AssignAgentChatThreadDocument,
  AssignAgentChatThreadsByFilterDocument,
} from '~/generated-metadata/graphql';

export const useAssignAiChatThreads = () => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const assignAiChatThreads = useCallback(
    async ({
      threadIds,
      filter,
      assigneeWorkspaceMemberId,
    }: {
      threadIds: string[];
      filter?: RecordGqlOperationFilter;
      assigneeWorkspaceMemberId: string | null;
    }) => {
      const applyAssignment = (id: string) =>
        applyOptimisticAiChatThreadUpdate({
          id,
          assigneeId: assigneeWorkspaceMemberId,
        });

      if (isDefined(filter)) {
        const optimisticUpdates = threadIds.map(applyAssignment);

        try {
          await apolloClient.mutate({
            mutation: AssignAgentChatThreadsByFilterDocument,
            variables: { filter, assigneeWorkspaceMemberId },
          });
        } catch (error) {
          for (const { rollback } of optimisticUpdates) {
            rollback();
          }
          enqueueToast(getToastOptionsFromError({ error }));
        }

        return;
      }

      await Promise.all(
        threadIds.map(async (threadId) => {
          const { rollback } = applyAssignment(threadId);

          try {
            await apolloClient.mutate({
              mutation: AssignAgentChatThreadDocument,
              variables: { threadId, assigneeWorkspaceMemberId },
            });
          } catch (error) {
            rollback();
            enqueueToast(getToastOptionsFromError({ error }));
          }
        }),
      );
    },
    [apolloClient, applyOptimisticAiChatThreadUpdate, enqueueToast],
  );

  return { assignAiChatThreads };
};

import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { useGetAiChatThreadIdsFromTarget } from '@/ai-chat/threads/hooks/useGetAiChatThreadIdsFromTarget';
import { type AiChatThreadsTarget } from '@/ai-chat/threads/types/AiChatThreadsTarget';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { AssignAgentChatThreadDocument } from '~/generated-metadata/graphql';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useAssignAiChatThreads = () => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();
  const { getAiChatThreadIdsFromTarget } = useGetAiChatThreadIdsFromTarget();

  const assignAiChatThreads = useCallback(
    async ({
      target,
      assigneeWorkspaceMemberId,
    }: {
      target: AiChatThreadsTarget;
      assigneeWorkspaceMemberId: string | null;
    }) => {
      const threadIds = await getAiChatThreadIdsFromTarget(target);

      for (const threadIdsChunk of arrayToChunks(
        threadIds,
        DEFAULT_MUTATION_BATCH_SIZE,
      )) {
        await Promise.all(
          threadIdsChunk.map(async (threadId) => {
            const { rollback } = applyOptimisticAiChatThreadUpdate({
              id: threadId,
              assigneeId: assigneeWorkspaceMemberId,
            });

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
      }
    },
    [
      apolloClient,
      applyOptimisticAiChatThreadUpdate,
      enqueueToast,
      getAiChatThreadIdsFromTarget,
    ],
  );

  return { assignAiChatThreads };
};

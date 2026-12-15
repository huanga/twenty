import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconUsers } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useTargetAiChatThreadsInContextStore } from '@/ai-chat/threads/hooks/useTargetAiChatThreadsInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { shouldGoBackAfterAssignAiChatComponentState } from '@/side-panel/states/shouldGoBackAfterAssignAiChatComponentState';

type OpenAssignAiChatInSidePanelParams = {
  shouldGoBackAfterAssign?: boolean;
} & ({ threadIds: string[] } | { contextStoreInstanceId: string });

export const useOpenAssignAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();
  const { targetAiChatThreadsInContextStore } =
    useTargetAiChatThreadsInContextStore();

  const openAssignAiChatInSidePanel = useCallback(
    (params: OpenAssignAiChatInSidePanelParams) => {
      const pageId =
        'threadIds' in params ? v4() : params.contextStoreInstanceId;

      if ('threadIds' in params) {
        targetAiChatThreadsInContextStore({
          contextStoreInstanceId: pageId,
          threadIds: params.threadIds,
        });
      }

      store.set(
        shouldGoBackAfterAssignAiChatComponentState.atomFamily({
          instanceId: pageId,
        }),
        params.shouldGoBackAfterAssign ?? false,
      );

      navigateSidePanelMenu({
        page: SidePanelPages.AssignAiChat,
        pageTitle: t`Assign`,
        pageIcon: IconUsers,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t, targetAiChatThreadsInContextStore],
  );

  return { openAssignAiChatInSidePanel };
};

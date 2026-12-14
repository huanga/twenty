import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconUsers } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { assignAiChatThreadSelectionComponentState } from '@/side-panel/states/assignAiChatThreadSelectionComponentState';
import { shouldGoBackAfterAssignAiChatComponentState } from '@/side-panel/states/shouldGoBackAfterAssignAiChatComponentState';

export const useOpenAssignAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openAssignAiChatInSidePanel = useCallback(
    ({
      threadSelection,
      shouldGoBackAfterAssign = false,
    }: {
      threadSelection: InboxThreadSelection;
      shouldGoBackAfterAssign?: boolean;
    }) => {
      const pageId = v4();

      store.set(
        assignAiChatThreadSelectionComponentState.atomFamily({
          instanceId: pageId,
        }),
        threadSelection,
      );
      store.set(
        shouldGoBackAfterAssignAiChatComponentState.atomFamily({
          instanceId: pageId,
        }),
        shouldGoBackAfterAssign,
      );

      navigateSidePanelMenu({
        page: SidePanelPages.AssignAiChat,
        pageTitle: t`Assign`,
        pageIcon: IconUsers,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  return { openAssignAiChatInSidePanel };
};

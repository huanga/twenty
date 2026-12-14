import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconZzz } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { snoozeAiChatThreadSelectionComponentState } from '@/side-panel/states/snoozeAiChatThreadSelectionComponentState';

export const useOpenSnoozeAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openSnoozeAiChatInSidePanel = useCallback(
    ({
      threadSelection,
      isInChannel,
    }: {
      threadSelection: InboxThreadSelection;
      isInChannel: boolean;
    }) => {
      const pageId = v4();

      store.set(
        snoozeAiChatThreadSelectionComponentState.atomFamily({
          instanceId: pageId,
        }),
        threadSelection,
      );
      store.set(
        isSnoozeInboxForChannelComponentState.atomFamily({
          instanceId: pageId,
        }),
        isInChannel,
      );

      navigateSidePanelMenu({
        page: SidePanelPages.SnoozeAiChat,
        pageTitle: t`Snooze`,
        pageIcon: IconZzz,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t],
  );

  return { openSnoozeAiChatInSidePanel };
};

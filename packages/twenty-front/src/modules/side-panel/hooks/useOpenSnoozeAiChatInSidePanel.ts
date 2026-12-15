import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconZzz } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';

type OpenSnoozeAiChatInSidePanelParams = {
  selection: InboxThreadSelection;
  isInChannel: boolean;
};

export const useOpenSnoozeAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();

  const openSnoozeAiChatInSidePanel = useCallback(
    ({ selection, isInChannel }: OpenSnoozeAiChatInSidePanelParams) => {
      const pageId = v4();

      store.set(
        inboxThreadSelectionComponentState.atomFamily({ instanceId: pageId }),
        selection,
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

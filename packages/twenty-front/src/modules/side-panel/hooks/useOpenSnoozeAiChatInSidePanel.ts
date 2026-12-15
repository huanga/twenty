import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { IconZzz } from 'twenty-ui/icon';
import { v4 } from 'uuid';

import { useTargetAiChatThreadsInContextStore } from '@/ai-chat/threads/hooks/useTargetAiChatThreadsInContextStore';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';

type OpenSnoozeAiChatInSidePanelParams = { isInChannel: boolean } & (
  | { threadIds: string[] }
  | { contextStoreInstanceId: string }
);

export const useOpenSnoozeAiChatInSidePanel = () => {
  const { t } = useLingui();
  const store = useStore();
  const { navigateSidePanelMenu } = useSidePanelMenu();
  const { targetAiChatThreadsInContextStore } =
    useTargetAiChatThreadsInContextStore();

  const openSnoozeAiChatInSidePanel = useCallback(
    (params: OpenSnoozeAiChatInSidePanelParams) => {
      const pageId =
        'threadIds' in params ? v4() : params.contextStoreInstanceId;

      if ('threadIds' in params) {
        targetAiChatThreadsInContextStore({
          contextStoreInstanceId: pageId,
          threadIds: params.threadIds,
        });
      }

      store.set(
        isSnoozeInboxForChannelComponentState.atomFamily({
          instanceId: pageId,
        }),
        params.isInChannel,
      );

      navigateSidePanelMenu({
        page: SidePanelPages.SnoozeAiChat,
        pageTitle: t`Snooze`,
        pageIcon: IconZzz,
        pageId,
      });
    },
    [navigateSidePanelMenu, store, t, targetAiChatThreadsInContextStore],
  );

  return { openSnoozeAiChatInSidePanel };
};

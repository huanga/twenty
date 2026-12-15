import { useStore } from 'jotai';

import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/ai-chat/threads/states/selectors/isOnChannelInboxViewComponentSelector';
import { getInboxThreadSelectionOrThrow } from '@/ai-chat/threads/utils/getInboxThreadSelectionOrThrow';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const commandContext = useHeadlessCommandContextApi();
  const store = useStore();

  const isInChannel = useAtomComponentSelectorValue(
    isOnChannelInboxViewComponentSelector,
    commandContext.contextStoreInstanceId,
  );

  const { executeAiChatThreadStatusAction } =
    useExecuteAiChatThreadStatusAction(
      getInboxThreadSelectionOrThrow({ store, commandContext }),
    );

  const handleExecute = () =>
    executeAiChatThreadStatusAction({
      action,
      isInChannel,
    });

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};

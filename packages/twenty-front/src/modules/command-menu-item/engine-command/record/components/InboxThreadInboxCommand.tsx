import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/ai-chat/threads/states/selectors/isOnChannelInboxViewComponentSelector';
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
  const { contextStoreInstanceId } = useHeadlessCommandContextApi();

  const isInChannel = useAtomComponentSelectorValue(
    isOnChannelInboxViewComponentSelector,
    contextStoreInstanceId,
  );

  const { executeAiChatThreadStatusActionOnTargetedRecords } =
    useExecuteAiChatThreadStatusAction();

  const handleExecute = () =>
    executeAiChatThreadStatusActionOnTargetedRecords({
      contextStoreInstanceId,
      action,
      isInChannel,
    });

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};

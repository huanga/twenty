import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/ai-chat/threads/states/selectors/isOnChannelInboxViewComponentSelector';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const {
    contextStoreInstanceId,
    selectedRecords,
    targetedRecordsRule,
    graphqlFilter,
    recordIndexId,
  } = useHeadlessCommandContextApi();

  const isInChannel = useAtomComponentSelectorValue(
    isOnChannelInboxViewComponentSelector,
    contextStoreInstanceId,
  );

  const { executeAiChatThreadStatusAction } =
    useExecuteAiChatThreadStatusAction();

  const { resetRecordSelection } = useResetRecordSelection(
    recordIndexId ?? PLACEHOLDER_RECORD_INDEX_ID,
  );

  const isSelectAll = targetedRecordsRule.mode === 'exclusion';

  const threadSelection: InboxThreadSelection = isSelectAll
    ? { allThreadsMatchingFilter: graphqlFilter ?? {} }
    : { threadIds: selectedRecords.map(({ id }) => id) };

  const handleExecute = async () => {
    if (isSelectAll) {
      resetRecordSelection();
    }

    await executeAiChatThreadStatusAction({
      threadSelection,
      action,
      isInChannel,
    });
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};

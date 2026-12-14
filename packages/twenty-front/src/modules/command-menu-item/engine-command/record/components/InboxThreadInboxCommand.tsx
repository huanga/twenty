import { useExecuteAiChatThreadStatusAction } from '@/ai-chat/threads/hooks/useExecuteAiChatThreadStatusAction';
import { isOnChannelInboxViewComponentSelector } from '@/ai-chat/threads/states/selectors/isOnChannelInboxViewComponentSelector';
import { HeadlessEngineCommandWrapperEffect } from '@/command-menu-item/engine-command/components/HeadlessEngineCommandWrapperEffect';
import { useHeadlessCommandContextApi } from '@/command-menu-item/engine-command/hooks/useHeadlessCommandContextApi';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

type InboxThreadInboxCommandProps = {
  action: AgentChatInboxAction | 'assign';
};

export const InboxThreadInboxCommand = ({
  action,
}: InboxThreadInboxCommandProps) => {
  const { t } = useLingui();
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

  const handleExecute = async () => {
    if (targetedRecordsRule.mode === 'selection') {
      await executeAiChatThreadStatusAction({
        threadSelection: { threadIds: selectedRecords.map(({ id }) => id) },
        action,
        isInChannel,
      });

      return;
    }

    if (!isDefined(graphqlFilter)) {
      throw new Error(t`Cannot update chats without a valid filter`);
    }

    resetRecordSelection();

    await executeAiChatThreadStatusAction({
      threadSelection: { allThreadsMatchingFilter: graphqlFilter },
      action,
      isInChannel,
    });
  };

  return <HeadlessEngineCommandWrapperEffect execute={handleExecute} />;
};

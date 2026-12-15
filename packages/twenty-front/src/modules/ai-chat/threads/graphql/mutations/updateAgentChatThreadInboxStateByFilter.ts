import { gql } from '@apollo/client';

export const UPDATE_AGENT_CHAT_THREAD_INBOX_STATE_BY_FILTER = gql`
  mutation UpdateAgentChatThreadInboxStateByFilter(
    $action: AgentChatInboxAction!
    $filter: JSON!
    $isInChannel: Boolean!
    $snoozedUntil: DateTime
  ) {
    updateAgentChatThreadInboxStateByFilter(
      action: $action
      filter: $filter
      isInChannel: $isInChannel
      snoozedUntil: $snoozedUntil
    )
  }
`;

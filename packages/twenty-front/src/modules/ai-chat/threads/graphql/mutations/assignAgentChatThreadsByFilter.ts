import { gql } from '@apollo/client';

export const ASSIGN_AGENT_CHAT_THREADS_BY_FILTER = gql`
  mutation AssignAgentChatThreadsByFilter(
    $assigneeWorkspaceMemberId: UUID
    $filter: JSON!
  ) {
    assignAgentChatThreadsByFilter(
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
      filter: $filter
    )
  }
`;

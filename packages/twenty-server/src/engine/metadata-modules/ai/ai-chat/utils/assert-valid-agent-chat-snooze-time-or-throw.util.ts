import { isDefined } from 'twenty-shared/utils';

import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export const assertValidAgentChatSnoozeTimeOrThrow = ({
  action,
  snoozedUntil,
}: {
  action: AgentChatInboxAction;
  snoozedUntil: Date | null;
}) => {
  if (
    action === AgentChatInboxAction.SNOOZE &&
    (!isDefined(snoozedUntil) || snoozedUntil.getTime() <= Date.now())
  ) {
    throw new AiException(
      'Snooze time must be in the future',
      AiExceptionCode.INVALID_CHAT_THREAD_SNOOZE_TIME,
    );
  }
};

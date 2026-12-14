import { type AiChatThreadsTarget } from '@/ai-chat/threads/types/AiChatThreadsTarget';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const snoozeAiChatThreadsTargetComponentState =
  createAtomComponentState<AiChatThreadsTarget>({
    key: 'side-panel/snooze-ai-chat-threads-target',
    defaultValue: { threadIds: [] },
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });

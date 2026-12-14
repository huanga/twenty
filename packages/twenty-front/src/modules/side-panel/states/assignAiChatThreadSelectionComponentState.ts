import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const assignAiChatThreadSelectionComponentState =
  createAtomComponentState<InboxThreadSelection>({
    key: 'side-panel/assign-ai-chat-thread-selection',
    defaultValue: { threadIds: [] },
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });

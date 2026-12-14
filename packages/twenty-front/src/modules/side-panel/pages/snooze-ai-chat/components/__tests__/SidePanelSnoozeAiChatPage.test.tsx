import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { SidePanelSnoozeAiChatPage } from '@/side-panel/pages/snooze-ai-chat/components/SidePanelSnoozeAiChatPage';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { snoozeAiChatThreadSelectionComponentState } from '@/side-panel/states/snoozeAiChatThreadSelectionComponentState';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';

const updateAiChatThreadInboxState = jest.fn();
const snoozeInboxThreadsInChannel = jest.fn();
const closeSidePanelMenu = jest.fn();
const getThreadIdsFromInboxThreadSelection = jest.fn(
  async (threadSelection: InboxThreadSelection) =>
    'threadIds' in threadSelection
      ? threadSelection.threadIds
      : ['thread-3', 'thread-4'],
);

jest.mock(
  '@/ai-chat/threads/hooks/useGetThreadIdsFromInboxThreadSelection',
  () => ({
    useGetThreadIdsFromInboxThreadSelection: () => ({
      getThreadIdsFromInboxThreadSelection,
    }),
  }),
);

jest.mock('@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState', () => ({
  useUpdateAiChatThreadInboxState: () => ({
    updateAiChatThreadInboxState,
  }),
}));

jest.mock('@/inbox/hooks/useSnoozeInboxThreadsInChannel', () => ({
  useSnoozeInboxThreadsInChannel: () => ({
    snoozeInboxThreadsInChannel,
  }),
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({ closeSidePanelMenu }),
}));

const PAGE_ID = 'snooze-page';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <I18nProvider i18n={i18n}>
      <SidePanelPageComponentInstanceContext.Provider
        value={{ instanceId: PAGE_ID }}
      >
        <MemoryRouter>{children}</MemoryRouter>
      </SidePanelPageComponentInstanceContext.Provider>
    </I18nProvider>
  </JotaiProvider>
);

describe('SidePanelSnoozeAiChatPage', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 1, 17, 59));
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(
      snoozeAiChatThreadSelectionComponentState.atomFamily({
        instanceId: PAGE_ID,
      }),
      { threadIds: ['thread-1', 'thread-2'] },
    );
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('snoozes the chats until the picked time', async () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    fireEvent.click(screen.getByText('This evening'));

    expect(closeSidePanelMenu).toHaveBeenCalled();
    await waitFor(() =>
      expect(updateAiChatThreadInboxState).toHaveBeenCalledWith({
        threadIds: ['thread-1', 'thread-2'],
        action: 'SNOOZE',
        snoozedUntil: new Date(2026, 9, 1, 18, 0),
      }),
    );
  });

  it('snoozes every chat matching the view once the time is picked', async () => {
    jotaiStore.set(
      snoozeAiChatThreadSelectionComponentState.atomFamily({
        instanceId: PAGE_ID,
      }),
      { allThreadsMatchingFilter: { title: { ilike: '%invoice%' } } },
    );

    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    expect(getThreadIdsFromInboxThreadSelection).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('This evening'));

    await waitFor(() =>
      expect(updateAiChatThreadInboxState).toHaveBeenCalledWith({
        threadIds: ['thread-3', 'thread-4'],
        action: 'SNOOZE',
        snoozedUntil: new Date(2026, 9, 1, 18, 0),
      }),
    );
  });

  it('snoozes the chats for their channel from a channel view', async () => {
    jotaiStore.set(
      isSnoozeInboxForChannelComponentState.atomFamily({
        instanceId: PAGE_ID,
      }),
      true,
    );

    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    fireEvent.click(screen.getByText('This evening'));

    await waitFor(() =>
      expect(snoozeInboxThreadsInChannel).toHaveBeenCalledWith({
        threadIds: ['thread-1', 'thread-2'],
        snoozedUntil: new Date(2026, 9, 1, 18, 0),
      }),
    );
    expect(updateAiChatThreadInboxState).not.toHaveBeenCalled();
  });

  it('shows when each option ends', () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    expect(screen.getByText('Today, 6:00 PM')).toBeInTheDocument();
  });

  it('refreshes the options instead of snoozing into the past', () => {
    render(<SidePanelSnoozeAiChatPage />, { wrapper: Wrapper });

    act(() => {
      jest.setSystemTime(new Date(2026, 9, 1, 18, 1));
    });
    fireEvent.click(screen.getByText('This evening'));

    expect(updateAiChatThreadInboxState).not.toHaveBeenCalled();
    expect(screen.queryByText('This evening')).not.toBeInTheDocument();
    expect(screen.getByText('Tomorrow')).toBeInTheDocument();
  });
});

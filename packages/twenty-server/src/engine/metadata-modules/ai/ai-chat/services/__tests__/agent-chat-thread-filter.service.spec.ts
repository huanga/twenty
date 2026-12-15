import { StandardObjectNameSingular } from 'twenty-shared/types';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AgentChatThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-filter.service';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';

const AUTH_CONTEXT = {
  type: 'user',
  workspaceMemberId: 'member-id',
  workspace: { id: 'workspace-id' },
} as UserWorkspaceAuthContext;

const FILTER = {
  and: [
    {
      participants: {
        workspaceMemberId: { eq: AUTH_CONTEXT.workspaceMemberId },
      },
    },
    { not: { id: { in: ['excluded-thread'] } } },
  ],
};

const buildService = () => {
  const queryRunnerContext = { authContext: AUTH_CONTEXT };
  const build = jest.fn().mockResolvedValue({ queryRunnerContext });
  const execute = jest.fn();
  const processBatch = jest.fn().mockResolvedValue(undefined);
  const service = new AgentChatThreadFilterService(
    { build } as never,
    { execute } as never,
  );

  return { service, build, execute, processBatch, queryRunnerContext };
};

describe('AgentChatThreadFilterService.forEachBatch', () => {
  it('keeps the caller and selection filter when continuing from the last processed thread', async () => {
    const { service, build, execute, processBatch, queryRunnerContext } =
      buildService();

    execute
      .mockResolvedValueOnce({
        results: {
          records: [{ id: 'first' }, { id: 'second' }],
          pageInfo: { hasNextPage: true, endCursor: 'after-second' },
        },
      })
      .mockResolvedValueOnce({
        results: {
          records: [{ id: 'third' }],
          pageInfo: { hasNextPage: false, endCursor: 'after-third' },
        },
      });

    await service.forEachBatch({
      authContext: AUTH_CONTEXT,
      filter: FILTER,
      processBatch,
    });

    expect(build).toHaveBeenCalledWith({
      authContext: AUTH_CONTEXT,
      objectName: StandardObjectNameSingular.AgentChatThread,
    });
    expect(execute).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ filter: FILTER, after: 'after-second' }),
      queryRunnerContext,
    );
    expect(processBatch).toHaveBeenNthCalledWith(1, ['first', 'second']);
    expect(processBatch).toHaveBeenNthCalledWith(2, ['third']);
  });

  it.each([{ and: [{ or: [] }, {}] }, { and: [null] }, { id: {} }])(
    'rejects an empty or malformed filter %j before reading any threads',
    async (filter) => {
      const { service, execute, processBatch } = buildService();

      await expect(
        service.forEachBatch({
          authContext: AUTH_CONTEXT,
          filter,
          processBatch,
        }),
      ).rejects.toMatchObject({ code: AiExceptionCode.INVALID_AGENT_INPUT });
      expect(execute).not.toHaveBeenCalled();
    },
  );

  it('stops before applying the same batch twice when the cursor repeats', async () => {
    const { service, execute, processBatch } = buildService();

    execute.mockResolvedValue({
      results: {
        records: [{ id: 'first' }],
        pageInfo: { hasNextPage: true, endCursor: 'stuck' },
      },
    });

    await expect(
      service.forEachBatch({
        authContext: AUTH_CONTEXT,
        filter: FILTER,
        processBatch,
      }),
    ).rejects.toMatchObject({
      code: AiExceptionCode.INVALID_CHAT_CHANNEL_THREAD_CURSOR,
    });
    expect(processBatch).toHaveBeenCalledTimes(1);
  });
});

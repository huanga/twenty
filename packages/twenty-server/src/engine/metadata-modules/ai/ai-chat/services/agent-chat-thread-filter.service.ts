import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import { DEFAULT_ID_ORDER_BY_TIEBREAKER } from 'src/engine/api/common/constants/default-id-order-by-tiebreaker.constant';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { hasValidAgentChatThreadFilterShape } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-valid-agent-chat-thread-filter-shape.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const THREAD_BATCH_SIZE = 30;

@Injectable()
export class AgentChatThreadFilterService {
  constructor(
    private readonly commonApiContextBuilder: CommonApiContextBuilderService,
    private readonly commonFindManyRunner: CommonFindManyQueryRunnerService,
  ) {}

  async forEachBatch({
    authContext,
    filter,
    processBatch,
  }: {
    authContext: UserWorkspaceAuthContext;
    filter: Partial<ObjectRecordFilter>;
    processBatch: (threadIds: string[]) => Promise<void>;
  }): Promise<void> {
    if (
      !hasValidAgentChatThreadFilterShape(filter) ||
      isRecordFilterEmpty(filter)
    ) {
      throw new AiException(
        'A non-empty filter is required for bulk chat actions',
        AiExceptionCode.INVALID_AGENT_INPUT,
      );
    }

    const { queryRunnerContext } = await this.commonApiContextBuilder.build({
      authContext,
      objectName: StandardObjectNameSingular.AgentChatThread,
    });
    let after: string | undefined;

    while (true) {
      const {
        results: { records, pageInfo },
      } = await this.commonFindManyRunner.execute(
        {
          filter,
          first: THREAD_BATCH_SIZE,
          orderBy: [DEFAULT_ID_ORDER_BY_TIEBREAKER],
          after,
          selectedFields: {
            fields: { id: true },
            aggregates: [],
            relations: {},
          },
        },
        queryRunnerContext,
      );

      const nextCursor = pageInfo.endCursor ?? undefined;
      const canAdvance = isNonEmptyString(nextCursor) && nextCursor !== after;

      if (pageInfo.hasNextPage && !canAdvance) {
        throw new AiException(
          'Unable to load the next page of chat threads',
          AiExceptionCode.INVALID_CHAT_CHANNEL_THREAD_CURSOR,
        );
      }

      if (isNonEmptyArray(records)) {
        await processBatch(records.map(({ id }) => id));
      }

      if (!pageInfo.hasNextPage) {
        return;
      }

      after = nextCursor;
    }
  }
}

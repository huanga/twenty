import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { AgentChatThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-filter.service';
import { AgentChatThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-triage.service';
import { AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { assertValidAgentChatSnoozeTimeOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/assert-valid-agent-chat-snooze-time-or-throw.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class AgentChatThreadBulkActionResolver {
  constructor(
    private readonly threadFilterService: AgentChatThreadFilterService,
    private readonly triageService: AgentChatThreadTriageService,
    private readonly threadService: AgentChatThreadService,
  ) {}

  @Mutation(() => Boolean)
  async updateAgentChatThreadInboxStateByFilter(
    @Args('filter', { type: () => GraphQLJSON })
    filter: Partial<ObjectRecordFilter>,
    @Args('action', { type: () => AgentChatInboxAction })
    action: AgentChatInboxAction,
    @Args('isInChannel', { type: () => Boolean }) isInChannel: boolean,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
    @AuthContext() authContext: UserWorkspaceAuthContext,
  ): Promise<boolean> {
    assertValidAgentChatSnoozeTimeOrThrow({ action, snoozedUntil });

    await this.threadFilterService.forEachBatch({
      authContext,
      filter,
      processBatch: async (threadIds) => {
        if (isInChannel) {
          return this.triageService.applyToChannelCopies({
            authContext,
            threadIds,
            action,
            snoozedUntil,
          });
        }

        await this.triageService.updateInboxState({
          workspaceId: authContext.workspace.id,
          workspaceMemberId: authContext.workspaceMemberId,
          threadIds,
          action,
          snoozedUntil: snoozedUntil ?? null,
        });
      },
    });

    return true;
  }

  @Mutation(() => Boolean)
  async assignAgentChatThreadsByFilter(
    @Args('filter', { type: () => GraphQLJSON })
    filter: Partial<ObjectRecordFilter>,
    @Args('assigneeWorkspaceMemberId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    assigneeWorkspaceMemberId: string | null,
    @AuthContext() authContext: UserWorkspaceAuthContext,
  ): Promise<boolean> {
    let firstAssignmentError: AiException | undefined;

    await this.threadFilterService.forEachBatch({
      authContext,
      filter,
      processBatch: async (threadIds) => {
        for (const threadId of threadIds) {
          try {
            await this.threadService.assign({
              workspaceId: authContext.workspace.id,
              workspaceMemberId: authContext.workspaceMemberId,
              threadId,
              assigneeWorkspaceMemberId: assigneeWorkspaceMemberId ?? null,
            });
          } catch (error) {
            const isIneligibleThread =
              error instanceof AiException &&
              (error.code === AiExceptionCode.THREAD_NOT_FOUND ||
                error.code ===
                  AiExceptionCode.CHAT_THREAD_ASSIGNEE_CANNOT_REPLY);

            if (!isIneligibleThread) {
              throw error;
            }

            firstAssignmentError ??= error;
          }
        }
      },
    });

    if (isDefined(firstAssignmentError)) {
      throw firstAssignmentError;
    }

    return true;
  }
}

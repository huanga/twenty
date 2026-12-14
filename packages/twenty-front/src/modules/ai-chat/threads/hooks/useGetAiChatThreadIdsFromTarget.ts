import { useStore } from 'jotai';
import { useCallback } from 'react';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { type RecordGqlFields } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type AiChatThreadsTarget } from '@/ai-chat/threads/types/AiChatThreadsTarget';
import { fetchAllRecordIdsMatchingFilter } from '@/ai-chat/threads/utils/fetchAllRecordIdsMatchingFilter';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';

const AI_CHAT_THREAD_ID_GQL_FIELDS = { id: true } satisfies RecordGqlFields;

export const useGetAiChatThreadIdsFromTarget = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();

  const getAiChatThreadIdsFromTarget = useCallback(
    async (target: AiChatThreadsTarget) => {
      if ('threadIds' in target) {
        return target.threadIds;
      }

      const aiChatThreadObjectMetadataItem = store.get(
        aiChatThreadObjectMetadataItemSelector.atom,
      );

      if (!isDefined(aiChatThreadObjectMetadataItem)) {
        return [];
      }

      return fetchAllRecordIdsMatchingFilter({
        apolloCoreClient,
        query: generateFindManyRecordsQuery({
          objectMetadataItem: aiChatThreadObjectMetadataItem,
          objectMetadataItems: store.get(objectMetadataItemsSelector.atom),
          recordGqlFields: AI_CHAT_THREAD_ID_GQL_FIELDS,
          objectPermissionsByObjectMetadataId: store.get(
            objectPermissionsByObjectMetadataIdSelector.atom,
          ),
        }).query,
        filter: target.allThreadsMatchingFilter,
        objectNamePlural: aiChatThreadObjectMetadataItem.namePlural,
        pageSize: QUERY_MAX_RECORDS,
      });
    },
    [apolloCoreClient, store],
  );

  return { getAiChatThreadIdsFromTarget };
};

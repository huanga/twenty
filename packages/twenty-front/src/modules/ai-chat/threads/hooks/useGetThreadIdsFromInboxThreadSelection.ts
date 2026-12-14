import { useStore } from 'jotai';
import { useCallback } from 'react';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlFields } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { fetchAllRecordIdsMatchingFilter } from '@/object-record/utils/fetchAllRecordIdsMatchingFilter';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';

const AI_CHAT_THREAD_ID_GQL_FIELDS = { id: true } satisfies RecordGqlFields;

export const useGetThreadIdsFromInboxThreadSelection = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();

  const getThreadIdsFromInboxThreadSelection = useCallback(
    async (threadSelection: InboxThreadSelection) => {
      if ('threadIds' in threadSelection) {
        return threadSelection.threadIds;
      }

      const aiChatThreadObjectMetadataItem = store.get(
        aiChatThreadObjectMetadataItemSelector.atom,
      );

      if (!isDefined(aiChatThreadObjectMetadataItem)) {
        throw new Error(
          doNotTranslate(
            'Inbox thread object metadata is required to select all inbox threads',
          ),
        );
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
        filter: threadSelection.allThreadsMatchingFilter,
        objectNamePlural: aiChatThreadObjectMetadataItem.namePlural,
        pageSize: QUERY_MAX_RECORDS,
      });
    },
    [apolloCoreClient, store],
  );

  return { getThreadIdsFromInboxThreadSelection };
};

import { useStore } from 'jotai';
import { useCallback } from 'react';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlFields } from 'twenty-shared/types';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { computeContextStoreGraphqlFilterFromStore } from '@/context-store/utils/computeContextStoreGraphqlFilterFromStore';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { fetchAllRecordIdsMatchingFilter } from '@/object-record/utils/fetchAllRecordIdsMatchingFilter';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';

const INBOX_THREAD_ID_GQL_FIELDS = { id: true } satisfies RecordGqlFields;

export const useGetInboxThreadIdsTargetedInContextStoreOrThrow = () => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();

  const getInboxThreadIdsTargetedInContextStoreOrThrow = useCallback(
    async (contextStoreInstanceId: string) => {
      const targetedRecordsRule = store.get(
        contextStoreTargetedRecordsRuleComponentState.atomFamily({
          instanceId: contextStoreInstanceId,
        }),
      );

      if (targetedRecordsRule.mode === 'selection') {
        return targetedRecordsRule.selectedRecordIds;
      }

      const inboxThreadObjectMetadataItem = store.get(
        aiChatThreadObjectMetadataItemSelector.atom,
      );
      const graphqlFilter = computeContextStoreGraphqlFilterFromStore({
        store,
        contextStoreInstanceId,
      });

      if (
        !isDefined(inboxThreadObjectMetadataItem) ||
        !isDefined(graphqlFilter)
      ) {
        throw new CustomError(
          doNotTranslate(
            'Cannot find the inbox threads targeted in the context store',
          ),
          'INBOX_THREADS_TARGETED_IN_CONTEXT_STORE_NOT_FOUND',
        );
      }

      return fetchAllRecordIdsMatchingFilter({
        apolloCoreClient,
        query: generateFindManyRecordsQuery({
          objectMetadataItem: inboxThreadObjectMetadataItem,
          objectMetadataItems: store.get(objectMetadataItemsSelector.atom),
          recordGqlFields: INBOX_THREAD_ID_GQL_FIELDS,
          objectPermissionsByObjectMetadataId: store.get(
            objectPermissionsByObjectMetadataIdSelector.atom,
          ),
        }).query,
        filter: graphqlFilter,
        objectNamePlural: inboxThreadObjectMetadataItem.namePlural,
        pageSize: QUERY_MAX_RECORDS,
      });
    },
    [apolloCoreClient, store],
  );

  return { getInboxThreadIdsTargetedInContextStoreOrThrow };
};

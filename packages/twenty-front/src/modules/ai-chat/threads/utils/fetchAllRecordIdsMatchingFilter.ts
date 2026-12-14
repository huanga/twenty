import { type ApolloClient } from '@apollo/client';
import { isNonEmptyString } from '@sniptt/guards';
import { type DocumentNode } from 'graphql';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { DEFAULT_QUERY_PAGE_SIZE } from '@/object-record/constants/DefaultQueryPageSize';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';

export const fetchAllRecordIdsMatchingFilter = async ({
  apolloCoreClient,
  query,
  filter,
  objectNamePlural,
  pageSize = DEFAULT_QUERY_PAGE_SIZE,
}: {
  apolloCoreClient: ApolloClient;
  query: DocumentNode;
  filter: RecordGqlOperationFilter;
  objectNamePlural: string;
  pageSize?: number;
}): Promise<string[]> => {
  const recordIds: string[] = [];
  let lastCursor: string | undefined;
  let hasNextPage = true;

  while (hasNextPage) {
    const { data, error } =
      await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
        query,
        variables: {
          filter,
          limit: pageSize,
          lastCursor,
        },
        fetchPolicy: 'network-only',
      });

    if (isDefined(error)) {
      throw error;
    }

    const connection = data?.[objectNamePlural];

    for (const { node } of connection?.edges ?? []) {
      recordIds.push(node.id);
    }

    hasNextPage = connection?.pageInfo?.hasNextPage === true;

    const nextCursor = connection?.pageInfo?.endCursor;
    const canAdvanceCursor =
      isNonEmptyString(nextCursor) && nextCursor !== lastCursor;

    if (hasNextPage && !canAdvanceCursor) {
      throw new Error(
        doNotTranslate('Unable to load the next page of records.'),
      );
    }

    lastCursor = nextCursor ?? undefined;
  }

  return recordIds;
};

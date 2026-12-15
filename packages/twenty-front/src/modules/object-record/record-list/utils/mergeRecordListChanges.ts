import { type RecordGqlOperationOrderBy } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type OrderByObjectMetadataItem } from '@/apollo/optimistic-effect/types/OrderByObjectMetadataItem';
import { sortCachedObjectEdges } from '@/apollo/optimistic-effect/utils/sortCachedObjectEdges';
import { type RecordGqlConnectionEdgesRequired } from '@/object-record/graphql/types/RecordGqlConnectionEdgesRequired';
import { type RecordGqlEdge } from '@/object-record/graphql/types/RecordGqlEdge';

export const mergeRecordListChanges = ({
  connection,
  matches,
  hasMoreMatches,
  idsByColumn,
  orderBy,
  objectMetadataItem,
  objectMetadataItems,
}: {
  connection: RecordGqlConnectionEdgesRequired;
  matches: RecordGqlEdge[];
  hasMoreMatches: boolean;
  idsByColumn: ReadonlyMap<string, Set<string>>;
  orderBy: RecordGqlOperationOrderBy;
  objectMetadataItem: Pick<OrderByObjectMetadataItem, 'fields'>;
  objectMetadataItems: OrderByObjectMetadataItem[];
}) => {
  const columns = [...idsByColumn];
  const matchedIds = new Set(matches.map(({ node }) => node.id));
  const incoming = new Set(matches);
  const boundary = connection.pageInfo?.hasNextPage
    ? connection.edges.at(-1)
    : undefined;
  const sorted = isNonEmptyArray(matches)
    ? sortCachedObjectEdges({
        edges: [...matches, ...connection.edges],
        orderBy: [...orderBy, { id: 'AscNullsLast' }],
        objectMetadataItem,
        objectMetadataItems,
      })
    : connection.edges;

  const end = isDefined(boundary) ? sorted.indexOf(boundary) : sorted.length;
  const inRange = sorted.filter((edge, index) => {
    if (incoming.has(edge)) {
      return index < end;
    }

    return (
      !matchedIds.has(edge.node.id) &&
      !columns.some(([column, ids]) => ids.has(edge.node[column]))
    );
  });
  const edges = hasMoreMatches ? inRange.slice(0, matches.length) : inRange;

  return {
    ...connection,
    edges,
    pageInfo: {
      ...connection.pageInfo,
      hasNextPage: hasMoreMatches || connection.pageInfo?.hasNextPage,
      startCursor: edges[0]?.cursor ?? connection.pageInfo?.startCursor,
      endCursor: edges.at(-1)?.cursor ?? connection.pageInfo?.endCursor,
    },
  };
};

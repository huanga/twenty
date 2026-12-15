import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client';

import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { updateAffectedRecordListRows } from '@/object-record/record-list/utils/updateAffectedRecordListRows';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const { query } = generateFindManyRecordsQuery({
  objectMetadataItem,
  objectMetadataItems,
  objectPermissionsByObjectMetadataId: {},
  recordGqlFields: { id: true, position: true, companyId: true },
  shouldIncludeTotalCount: false,
});

const filter = { company: { name: { eq: 'Acme' } } };
const variables = {
  filter,
  limit: 2,
  orderBy: [{ position: 'AscNullsFirst' }],
};

const connection = ({
  positions,
  hasNextPage = false,
}: {
  positions: number[];
  hasNextPage?: boolean;
}) => ({
  people: {
    edges: positions.map((position) => ({
      __typename: 'PersonEdge',
      cursor: String(position),
      node: {
        __typename: 'Person',
        id: String(position),
        position,
        companyId: position % 2 === 0 ? 'even' : 'odd',
      },
    })),
    pageInfo: {
      hasPreviousPage: false,
      startCursor: positions[0]?.toString() ?? null,
      endCursor: positions.at(-1)?.toString() ?? null,
      hasNextPage,
    },
  },
});

describe('updateAffectedRecordListRows', () => {
  it.each([
    {
      scenario: 'removes a row that left the view',
      column: 'id',
      id: '3',
      returned: [],
      expected: ['2', '4', '6'],
      limit: 1,
    },
    {
      scenario: 'keeps the last loaded row when it still matches',
      column: 'id',
      id: '6',
      returned: [6],
      expected: ['2', '3', '4', '6'],
      limit: 1,
    },
    {
      scenario: 'updates related rows within the loaded range',
      column: 'companyId',
      id: 'odd',
      returned: [1, 7],
      expected: ['1', '2', '4', '6'],
      limit: 4,
    },
    {
      scenario:
        'leaves the list untouched when the server returns a page without a next cursor',
      column: 'companyId',
      id: 'odd',
      returned: [],
      hasNextPage: true,
      expected: ['2', '3', '4', '6'],
      limit: 4,
    },
  ])(
    '$scenario',
    async ({ column, id, returned, expected, limit, hasNextPage }) => {
      const requests: ApolloLink.Operation['variables'][] = [];
      const client = new ApolloClient({
        cache: new InMemoryCache(),
        link: new ApolloLink(
          (operation) =>
            new Observable((observer) => {
              requests.push(operation.variables);
              observer.next({
                data: connection({ positions: returned, hasNextPage }),
              });
              observer.complete();
            }),
        ),
      });

      client.writeQuery({
        query,
        variables,
        data: connection({ positions: [2, 3, 4, 6], hasNextPage: true }),
      });
      const observableQuery =
        client.watchQuery<RecordGqlOperationFindManyResult>({
          query,
          variables,
        });
      const subscription = observableQuery.subscribe({});

      try {
        await updateAffectedRecordListRows({
          client,
          observableQuery,
          objectMetadataItem,
          objectMetadataItems,
          idsByColumn: new Map([[column, new Set([id])]]),
        });

        expect(requests).toEqual([
          expect.objectContaining({
            filter: { and: [filter, { or: [{ [column]: { in: [id] } }] }] },
            limit,
          }),
        ]);
        const rows = client.readQuery<RecordGqlOperationFindManyResult>({
          query,
          variables,
        })?.people;

        expect(rows?.edges.map(({ node }) => node.id)).toEqual(expected);
        expect(rows?.pageInfo).toMatchObject({
          startCursor: expected[0],
          endCursor: '6',
          hasNextPage: true,
        });
      } finally {
        subscription.unsubscribe();
        client.stop();
      }
    },
  );
});

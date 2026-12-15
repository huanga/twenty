import { collectAffectedRecordIds } from '@/object-record/record-list/utils/collectAffectedRecordIds';
import { DatabaseEventAction } from '~/generated-metadata/graphql';

const subscription = {
  queryId: 'filtered-people',
  objectNameSingular: 'person',
  fields: new Set(['city', 'companyId']),
  targetJoinColumns: new Set(['companyId']),
  sourceJoinColumns: new Set<string>(),
};

const personUpdate = {
  recordId: 'person',
  objectNameSingular: 'person',
  action: DatabaseEventAction.UPDATED,
  properties: { updatedFields: ['city'], after: { companyId: 'first' } },
};

describe('collectAffectedRecordIds', () => {
  it('batches both sides of a move, a deletion and a source field change once each', () => {
    const idsByColumn = new Map<string, Set<string>>();
    const options = {
      idsByColumn,
      sourceQueryId: 'companies',
      sourceFields: new Set(['updatedAt']),
      subscriptions: [subscription],
    };
    const queryIds = [subscription.queryId];

    collectAffectedRecordIds({
      ...options,
      events: [
        { queryIds, objectRecordEvent: personUpdate },
        {
          queryIds,
          objectRecordEvent: {
            ...personUpdate,
            properties: {
              updatedFields: ['companyId'],
              before: { companyId: 'first' },
              after: { companyId: 'second' },
            },
          },
        },
        {
          queryIds,
          objectRecordEvent: {
            ...personUpdate,
            action: DatabaseEventAction.DELETED,
            properties: { before: { companyId: 'third' } },
          },
        },
      ],
    });

    collectAffectedRecordIds({
      ...options,
      events: [
        {
          queryIds: ['companies'],
          objectRecordEvent: {
            objectNameSingular: 'company',
            recordId: 'fourth',
            action: DatabaseEventAction.UPDATED,
            properties: { updatedFields: ['updatedAt'] },
          },
        },
      ],
    });

    expect(idsByColumn.get('id')).toEqual(
      new Set(['first', 'second', 'third', 'fourth']),
    );
  });

  it('ignores unrelated subscriptions and updates to unfiltered fields', () => {
    const idsByColumn = new Map<string, Set<string>>();

    collectAffectedRecordIds({
      idsByColumn,
      sourceQueryId: 'companies',
      sourceFields: new Set(),
      subscriptions: [subscription],
      events: [
        { queryIds: ['other'], objectRecordEvent: personUpdate },
        {
          queryIds: [subscription.queryId],
          objectRecordEvent: {
            ...personUpdate,
            properties: {
              updatedFields: ['name'],
              after: { companyId: 'first' },
            },
          },
        },
      ],
    });

    expect(idsByColumn.size).toBe(0);
  });
});

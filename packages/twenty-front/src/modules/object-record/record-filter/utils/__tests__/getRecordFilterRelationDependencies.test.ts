import { type RecordGqlOperationFilter } from 'twenty-shared/types';

import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');
const person = getMockObjectMetadataItemOrThrow('person');
const objectMetadataItemsByIdMap = new Map([
  [company.id, company],
  [person.id, person],
]);

const getDependencies = (filter: RecordGqlOperationFilter) =>
  getRecordFilterRelationDependencies({
    filter,
    objectMetadataItem: company,
    objectMetadataItemsByIdMap,
  });

const dependencies = getDependencies({
  or: [
    {
      people: {
        companyId: { is: 'NOT_NULL' },
        city: { eq: 'Paris' },
        or: [
          { updatedAt: { is: 'NULL' } },
          { updatedAt: { ltField: 'company.updatedAt' } },
        ],
      },
    },
    { people: { city: { eq: 'Lyon' }, createdAt: { gteField: 'deletedAt' } } },
  ],
});

describe('getRecordFilterRelationDependencies', () => {
  it('combines direct conditions from all branches into one subscription per object', () => {
    expect(dependencies.subscriptions).toMatchObject([
      {
        objectNameSingular: 'person',
        filter: {
          or: [
            { companyId: { is: 'NOT_NULL' }, city: { eq: 'Paris' } },
            { city: { eq: 'Lyon' } },
          ],
        },
      },
    ]);
  });

  it('tracks both sides of field comparisons and the inverse relation', () => {
    expect(dependencies.subscriptions[0].targetJoinColumns).toEqual(
      new Set(['companyId']),
    );
    expect(dependencies.sourceFields).toEqual(new Set(['updatedAt']));
    expect(dependencies.subscriptions[0].fields).toEqual(
      new Set([
        'company',
        'companyId',
        'city',
        'updatedAt',
        'createdAt',
        'deletedAt',
      ]),
    );
  });

  it('keeps the subscription unrestricted when one branch only compares fields', () => {
    expect(
      getDependencies({
        or: [
          { people: { city: { eq: 'Paris' } } },
          { people: { updatedAt: { ltField: 'company.updatedAt' } } },
        ],
      }).subscriptions,
    ).toMatchObject([{ objectNameSingular: 'person', filter: {} }]);
  });

  it('skips direct fields and relation IDs', () => {
    expect(
      getDependencies({
        name: { like: '%Acme%' },
        people: { is: 'NULL' },
        accountOwnerId: { in: ['20202020-0000-4000-8000-000000000001'] },
      }).subscriptions,
    ).toEqual([]);
  });

  it('tracks the join column on the source of a many-to-one relation', () => {
    const { sourceFields, subscriptions } = getRecordFilterRelationDependencies(
      {
        filter: { company: { name: { eq: 'Acme' } } },
        objectMetadataItem: person,
        objectMetadataItemsByIdMap,
      },
    );

    expect(subscriptions[0].sourceJoinColumns).toEqual(new Set(['companyId']));
    expect(sourceFields).toEqual(new Set(['company', 'companyId']));
  });
});

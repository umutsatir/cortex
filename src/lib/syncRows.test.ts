import { describe, expect, it } from 'vitest';
import { fromPulledRows, toPushRows } from './syncRows';

const H1 = '001765000001000-00000-aaaaaaaaaaaaaaaa';
const H2 = '001765000002000-00000-bbbbbbbbbbbbbbbb';

describe('toPushRows', () => {
  it('groups field changes into one row each', () => {
    expect(
      toPushRows([
        { entity: 'task', rowId: 't1', field: 'title', value: 'A', hlc: H1 },
        { entity: 'task', rowId: 't1', field: 'notes', value: null, hlc: H2 },
        { entity: 'setting', rowId: 'language', field: 'value', value: 'tr', hlc: H1 },
      ]),
    ).toEqual([
      { entity: 'task', id: 't1', fields: { title: 'A', notes: null }, clocks: { title: H1, notes: H2 } },
      { entity: 'setting', id: 'language', fields: { value: 'tr' }, clocks: { value: H1 } },
    ]);
  });
});

describe('fromPulledRows', () => {
  it('gives each field its own clock, the base unless listed', () => {
    const changes = fromPulledRows('task', [
      {
        id: 't1',
        title: 'B',
        notes: 'n',
        created_at: '2026-12-10T08:00:00+00:00',
        deleted_at: null,
        base_hlc: H1,
        clocks: { title: H2 },
      },
    ]);
    expect(changes).toEqual([
      { entity: 'task', rowId: 't1', field: 'title', value: 'B', hlc: H2 },
      { entity: 'task', rowId: 't1', field: 'notes', value: 'n', hlc: H1 },
      { entity: 'task', rowId: 't1', field: 'created_at', value: '2026-12-10T08:00:00.000Z', hlc: H1 },
      { entity: 'task', rowId: 't1', field: 'deleted_at', value: null, hlc: H1 },
    ]);
  });

  it('reads only the delete from a deleted row, whose values were cleared', () => {
    const changes = fromPulledRows('task', [
      {
        id: 't1',
        title: null,
        created_at: null,
        deleted_at: '2026-12-10T09:00:00+00:00',
        base_hlc: H1,
        clocks: { deleted_at: H2 },
      },
    ]);
    expect(changes).toEqual([
      { entity: 'task', rowId: 't1', field: 'deleted_at', value: '2026-12-10T09:00:00.000Z', hlc: H2 },
    ]);
  });
});

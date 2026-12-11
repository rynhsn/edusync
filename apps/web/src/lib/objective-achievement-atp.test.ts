import { describe, expect, it } from 'vitest';
import { atpFlowsFor, atpObjectiveIds } from './objective-achievement';

const f = (id: string, levelCode: string | null, supersedesId: string | null = null) => ({
  id,
  levelCode,
  supersedesId,
});

describe('atpFlowsFor', () => {
  it('memilih ATP tingkat yang sama dan membuang versi lama', () => {
    const flows = [f('a1', 'IX'), f('a2', 'IX', 'a1'), f('b', 'VII'), f('c', null)];
    expect(atpFlowsFor(flows, 'IX').map((x) => x.id)).toEqual(['a2']);
  });
  it('memakai ATP tanpa tingkat bila tidak ada yang cocok', () => {
    expect(atpFlowsFor([f('b', 'VII'), f('c', null)], 'IX').map((x) => x.id)).toEqual(['c']);
    expect(atpFlowsFor([f('b', 'VII')], 'IX')).toEqual([]);
  });
});

describe('atpObjectiveIds', () => {
  it('mengambil TP semester ini dan TP tanpa semester', () => {
    const items = [
      { objectiveId: 'o1', semesterId: 's1' },
      { objectiveId: 'o2', semesterId: 's2' },
      { objectiveId: 'o3', semesterId: null },
    ];
    expect([...(atpObjectiveIds(items, 's1') ?? [])]).toEqual(['o1', 'o3']);
  });
  it('null bila tidak ada TP untuk semester itu', () => {
    expect(atpObjectiveIds([{ objectiveId: 'o2', semesterId: 's2' }], 's1')).toBeNull();
  });
});

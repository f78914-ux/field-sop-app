import { describe, expect, it } from 'vitest';
import { DISASTER_TYPE_LIST, SOP_TEMPLATES } from '../sopTemplates';

describe('SOP_TEMPLATES', () => {
  it('includes all 5 disaster types', () => {
    expect(DISASTER_TYPE_LIST).toEqual(['ems', 'hazmat', 'fire', 'trc', 'usar']);
    for (const key of DISASTER_TYPE_LIST) {
      expect(SOP_TEMPLATES[key]).toBeDefined();
      expect(SOP_TEMPLATES[key].phases.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('matches all 8 phases of the EMS PDF checklist', () => {
    const ems = SOP_TEMPLATES.ems;
    expect(ems.phases).toHaveLength(8);
    expect(ems.phases.map((p) => p.title)).toEqual([
      '抵達現場／資訊搜集',
      '請求支援',
      '區域建立與安全管制',
      '檢傷分類',
      '緊急醫療處置',
      '後送與分流',
      '資訊整合與通報',
      '現場復原',
    ]);
    // Phase 5 must include Red, Yellow, Green, Black triage zones
    const p5Titles = ems.phases[4].tasks.map((t) => t.title);
    expect(p5Titles).toEqual([
      '紅區（危急）',
      '黃區（延遲）',
      '綠區（輕傷）',
      '黑區（明顯死亡）',
    ]);
  });

  it('matches all 8 phases of the HazMat PDF checklist', () => {
    const hm = SOP_TEMPLATES.hazmat;
    expect(hm.phases).toHaveLength(8);
    expect(hm.phases.map((p) => p.title)).toEqual([
      '抵達現場／資訊搜集',
      '請求支援',
      '區域建立',
      '穩定現場',
      '現場處置',
      '保護性行動',
      '除污作業',
      '現場復原',
    ]);
  });

  it('has globally unique task IDs across all templates', () => {
    const ids = new Set<string>();
    for (const key of DISASTER_TYPE_LIST) {
      for (const phase of SOP_TEMPLATES[key].phases) {
        for (const task of phase.tasks) {
          expect(ids.has(task.id)).toBe(false);
          ids.add(task.id);
        }
      }
    }
  });
});

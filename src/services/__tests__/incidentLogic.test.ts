import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { deleteIncident, getAllIncidents, saveIncident } from '../db';
import {
  buildRadioScript,
  buildTextReport,
  createIncident,
  getChecklistProgress,
  getCompletedTimeline,
  getTriageSummary,
} from '../incidentLogic';

describe('incidentLogic & offline IndexedDB', () => {
  it('creates compound HazMat + EMS incident and tracks progress & timeline', () => {
    const inc = createIncident({
      primaryType: 'hazmat',
      attachEms: true,
      location: '工業區三路 88 號',
      title: '槽車洩漏複合案',
      dispatchUnit: '第二分隊',
    });

    expect(inc.attachedTypes).toEqual(['ems']);
    const initial = getChecklistProgress(inc);
    expect(initial.completed).toBe(0);
    expect(initial.total).toBeGreaterThan(35);

    inc.checklist['hm-1-1'] = {
      checked: true,
      checkedAt: '2026-12-30T01:00:10.000Z',
      note: '發現白色煙霧',
    };
    inc.checklist['ems-1-1'] = {
      checked: true,
      checkedAt: '2026-12-30T01:02:00.000Z',
    };

    const updated = getChecklistProgress(inc);
    expect(updated.completed).toBe(2);

    const timeline = getCompletedTimeline(inc);
    expect(timeline).toHaveLength(2);
    expect(timeline[0].taskId).toBe('hm-1-1');
    expect(timeline[1].taskId).toBe('ems-1-1');
  });

  it('calculates triage totals and builds unmasked text & radio reports', () => {
    const inc = createIncident({
      primaryType: 'ems',
      location: '忠孝東路四段 1 號',
    });
    inc.manualTriageOffset.green = 3;
    inc.patients.push({
      id: 'pt-1',
      triageLevel: 'red',
      triageTag: 'R-01',
      name: '林大明',
      phone: '0912345678',
      idNumber: 'A123456789',
      hospital: '台大醫院',
      ambulanceUnit: '第一 91',
      statusNote: '意識不清，已建立呼吸道',
      photos: [],
      createdAt: '2026-12-30T01:05:00.000Z',
      updatedAt: '2026-12-30T01:05:00.000Z',
    });

    const summary = getTriageSummary(inc);
    expect(summary).toEqual({ red: 1, yellow: 0, green: 3, black: 0, total: 4 });

    const radio = buildRadioScript(inc);
    expect(radio).toContain('忠孝東路四段 1 號');
    expect(radio).toContain('共 4 名');

    const text = buildTextReport(inc);
    expect(text).toContain('林大明');
    expect(text).toContain('0912345678');
    expect(text).toContain('A123456789');
    expect(text).toContain('台大醫院');
  });

  it('persists and deletes incidents offline in IndexedDB', async () => {
    const inc = createIncident({
      primaryType: 'trc',
      location: '國道一號南下 32K',
    });
    await saveIncident(inc);

    const all = await getAllIncidents();
    expect(all.some((i) => i.id === inc.id)).toBe(true);

    await deleteIncident(inc.id);
    const afterDelete = await getAllIncidents();
    expect(afterDelete.some((i) => i.id === inc.id)).toBe(false);
  });
});

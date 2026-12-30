import { SOP_TEMPLATES, TRIAGE_META } from '../data/sopTemplates';
import {
  CURRENT_SCHEMA_VERSION,
  type DisasterType,
  type IncidentRecord,
  type PatientRecord,
  type SopPhase,
  type TriageSummary,
} from '../types/incident';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatTimeShort(iso?: string): string {
  if (!iso) return '--:--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--:--';
  return d.toLocaleTimeString('zh-TW', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createIncident(params: {
  primaryType: DisasterType;
  attachEms?: boolean;
  location: string;
  title?: string;
  dispatchUnit?: string;
}): IncidentRecord {
  const now = new Date().toISOString();
  const tpl = SOP_TEMPLATES[params.primaryType];
  const attachedTypes: DisasterType[] =
    params.attachEms && params.primaryType !== 'ems' ? ['ems'] : [];

  return {
    id: generateId('inc'),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title: params.title?.trim() || `${tpl.shortName}出勤`,
    location: params.location.trim() || '未填寫地點',
    primaryType: params.primaryType,
    attachedTypes,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    checklist: {},
    patients: [],
    manualTriageOffset: { red: 0, yellow: 0, green: 0, black: 0 },
    timers: [
      {
        id: 'timer-yellow-15',
        label: '黃區 15 分鐘再評估',
        durationSec: 15 * 60,
        endAt: null,
        remainingSec: 15 * 60,
        isRunning: false,
      },
      {
        id: 'timer-scba-20',
        label: 'SCBA 氣量 20 分鐘警示',
        durationSec: 20 * 60,
        endAt: null,
        remainingSec: 20 * 60,
        isRunning: false,
      },
    ],
    hotWashNotes: '',
    dispatchUnit: params.dispatchUnit?.trim() || '',
  };
}

export function getActiveModules(incident: IncidentRecord): DisasterType[] {
  const set = new Set<DisasterType>([incident.primaryType, ...incident.attachedTypes]);
  return Array.from(set);
}

export function getIncidentPhases(
  incident: IncidentRecord,
  moduleFilter?: DisasterType
): Array<SopPhase & { moduleType: DisasterType; moduleShortName: string }> {
  const modules = moduleFilter ? [moduleFilter] : getActiveModules(incident);
  const result: Array<SopPhase & { moduleType: DisasterType; moduleShortName: string }> = [];
  for (const mod of modules) {
    const tpl = SOP_TEMPLATES[mod];
    if (!tpl) continue;
    for (const phase of tpl.phases) {
      result.push({
        ...phase,
        moduleType: mod,
        moduleShortName: tpl.shortName,
      });
    }
  }
  return result;
}

export function getChecklistProgress(incident: IncidentRecord): {
  completed: number;
  total: number;
  percent: number;
  criticalRemaining: number;
} {
  const phases = getIncidentPhases(incident);
  let total = 0;
  let completed = 0;
  let criticalRemaining = 0;

  for (const phase of phases) {
    for (const task of phase.tasks) {
      total += 1;
      const isDone = Boolean(incident.checklist[task.id]?.checked);
      if (isDone) {
        completed += 1;
      } else if (task.critical) {
        criticalRemaining += 1;
      }
    }
  }

  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent, criticalRemaining };
}

export function getTriageSummary(incident: IncidentRecord): TriageSummary {
  const counts = {
    red: Math.max(0, incident.manualTriageOffset.red),
    yellow: Math.max(0, incident.manualTriageOffset.yellow),
    green: Math.max(0, incident.manualTriageOffset.green),
    black: Math.max(0, incident.manualTriageOffset.black),
  };

  for (const p of incident.patients) {
    counts[p.triageLevel] += 1;
  }

  return {
    ...counts,
    total: counts.red + counts.yellow + counts.green + counts.black,
  };
}

export interface TimelineItem {
  taskId: string;
  phaseTitle: string;
  taskTitle: string;
  checkedAt: string;
  note?: string;
}

export function getCompletedTimeline(incident: IncidentRecord): TimelineItem[] {
  const phases = getIncidentPhases(incident);
  const items: TimelineItem[] = [];

  for (const phase of phases) {
    for (const task of phase.tasks) {
      const entry = incident.checklist[task.id];
      if (entry?.checked && entry.checkedAt) {
        items.push({
          taskId: task.id,
          phaseTitle: `${phase.orderLabel}、${phase.title}`,
          taskTitle: task.title,
          checkedAt: entry.checkedAt,
          note: entry.note,
        });
      }
    }
  }

  return items.sort((a, b) => a.checkedAt.localeCompare(b.checkedAt));
}

export function getUncheckedTasks(incident: IncidentRecord): Array<{
  taskId: string;
  phaseTitle: string;
  taskTitle: string;
  critical?: boolean;
}> {
  const phases = getIncidentPhases(incident);
  const list: Array<{
    taskId: string;
    phaseTitle: string;
    taskTitle: string;
    critical?: boolean;
  }> = [];

  for (const phase of phases) {
    for (const task of phase.tasks) {
      if (!incident.checklist[task.id]?.checked) {
        list.push({
          taskId: task.id,
          phaseTitle: `${phase.orderLabel}、${phase.title}`,
          taskTitle: task.title,
          critical: task.critical,
        });
      }
    }
  }
  return list;
}

export function buildRadioScript(incident: IncidentRecord): string {
  const tpl = SOP_TEMPLATES[incident.primaryType];
  const triage = getTriageSummary(incident);
  const progress = getChecklistProgress(incident);
  const unit = incident.dispatchUnit || '本車組';

  return [
    `【無線電現場回報】`,
    `指揮中心，${unit}回報：`,
    `1. 地點：${incident.location}`,
    `2. 災害型態：${tpl.name}${incident.attachedTypes.includes('ems') ? '（含 EMS 救護）' : ''}`,
    `3. 現場傷患統計：共 ${triage.total} 名（紅 ${triage.red}／黃 ${triage.yellow}／綠 ${triage.green}／黑 ${triage.black}）`,
    `4. 目前處置進度：已完成 ${progress.completed}/${progress.total} 項檢核（${progress.percent}%）`,
    `5. 後續需求：視現場狀況請求支援／分流收治，回報完畢。`,
  ].join('\n');
}

export function buildTextReport(incident: IncidentRecord): string {
  const tpl = SOP_TEMPLATES[incident.primaryType];
  const triage = getTriageSummary(incident);
  const progress = getChecklistProgress(incident);
  const timeline = getCompletedTimeline(incident);

  const lines: string[] = [
    `🚨 【出勤處置彙整報告】`,
    `案件：${incident.title}`,
    `類型：${tpl.name}${incident.attachedTypes.includes('ems') ? ' + EMS 救護' : ''}`,
    `地點：${incident.location}`,
    `開始時間：${formatDateTime(incident.createdAt)}`,
    incident.closedAt ? `結案時間：${formatDateTime(incident.closedAt)}` : `更新時間：${formatDateTime(incident.updatedAt)}`,
    `流程完成度：${progress.completed}/${progress.total}（${progress.percent}%）`,
    ``,
    `📊 【檢傷人數統計】總計 ${triage.total} 名`,
    `紅(危急): ${triage.red} | 黃(延遲): ${triage.yellow} | 綠(輕傷): ${triage.green} | 黑(死亡): ${triage.black}`,
  ];

  if (incident.patients.length > 0) {
    lines.push(``, `🩺 【傷患清冊（共 ${incident.patients.length} 筆）】`);
    incident.patients.forEach((p: PatientRecord, idx: number) => {
      const level = TRIAGE_META[p.triageLevel].shortLabel;
      lines.push(
        `${idx + 1}. [${level}] ${p.name || '未詳姓名'}${p.triageTag ? ` (卡號:${p.triageTag})` : ''}`,
        `   電話：${p.phone || '—'}｜身分證：${p.idNumber || '—'}`,
        `   送往醫院：${p.hospital || '待確認'}${p.ambulanceUnit ? `（${p.ambulanceUnit}）` : ''}`,
        ...(p.statusNote ? [`   狀況：${p.statusNote}`] : [])
      );
    });
  }

  if (timeline.length > 0) {
    lines.push(``, `⏱️ 【處置時間軸】`);
    timeline.forEach((t) => {
      lines.push(
        `• ${formatTimeShort(t.checkedAt)} ${t.taskTitle}${t.note ? `（${t.note}）` : ''}`
      );
    });
  }

  if (incident.hotWashNotes.trim()) {
    lines.push(``, `📝 【災後重點回顧 / Hot Wash】`, incident.hotWashNotes.trim());
  }

  return lines.join('\n');
}

import { memo, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Filter } from 'lucide-react';
import { SOP_TEMPLATES } from '../data/sopTemplates';
import {
  formatTimeShort,
  getActiveModules,
  getChecklistProgress,
  getIncidentPhases,
} from '../services/incidentLogic';
import type {
  ChecklistEntry,
  DisasterType,
  IncidentRecord,
  SopTask,
} from '../types/incident';

interface ChecklistTabProps {
  incident: IncidentRecord;
  onToggleTask: (taskId: string) => void;
  onUpdateTaskNote: (taskId: string, note: string) => void;
}

const TaskRow = memo(function TaskRow({
  task,
  entry,
  onToggle,
  onNoteChange,
}: {
  task: SopTask;
  entry?: ChecklistEntry;
  onToggle: (taskId: string) => void;
  onNoteChange: (taskId: string, note: string) => void;
}) {
  const checked = Boolean(entry?.checked);
  const [showNote, setShowNote] = useState(Boolean(entry?.note));

  return (
    <div className={`task-row ${checked ? 'is-checked' : ''}`}>
      <button
        id={`task-toggle-${task.id}`}
        type="button"
        className="task-main-hit"
        onClick={() => onToggle(task.id)}
      >
        <span className={`check-box ${checked ? 'checked' : ''}`}>
          {checked && <Check size={20} strokeWidth={3} />}
        </span>
        <span className="task-body">
          <span className="task-title-line">
            <span className="task-title">{task.title}</span>
            {task.critical && !checked && <span className="critical-tag">關鍵</span>}
          </span>
          {checked && entry?.checkedAt && (
            <div className="time-tag">已完成 {formatTimeShort(entry.checkedAt)}</div>
          )}
          <ul className="task-details">
            {task.details.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </span>
      </button>

      <div className="task-note-row">
        {!showNote ? (
          <button
            type="button"
            className="chip"
            style={{ minHeight: 34, fontSize: 12 }}
            onClick={() => setShowNote(true)}
          >
            + 補充現場備註
          </button>
        ) : (
          <input
            type="text"
            className="input task-note-input"
            placeholder="輸入備註（例如支援單位、氣壓、回報內容）"
            value={entry?.note ?? ''}
            onChange={(e) => onNoteChange(task.id, e.target.value)}
          />
        )}
      </div>
    </div>
  );
});

export function ChecklistTab({
  incident,
  onToggleTask,
  onUpdateTaskNote,
}: ChecklistTabProps) {
  const modules = useMemo(() => getActiveModules(incident), [incident]);
  const [selectedModule, setSelectedModule] = useState<DisasterType | 'all'>('all');
  const [onlyUnchecked, setOnlyUnchecked] = useState(false);
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});

  const progress = useMemo(() => getChecklistProgress(incident), [incident]);
  const phases = useMemo(
    () =>
      getIncidentPhases(
        incident,
        selectedModule === 'all' ? undefined : selectedModule
      ),
    [incident, selectedModule]
  );

  const togglePhase = (phaseId: string) => {
    setCollapsedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  return (
    <div className="main-content">
      {/* Progress Overview */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: 8,
            gap: 8,
          }}
        >
          <strong style={{ fontSize: 16 }}>
            總處置進度：{progress.completed}/{progress.total}（{progress.percent}%）
          </strong>
          {progress.criticalRemaining > 0 && (
            <span className="critical-tag">
              尚有 {progress.criticalRemaining} 項關鍵未完成
            </span>
          )}
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress.percent}%` }} />
        </div>

        {/* Module & Filter Controls */}
        <div className="chip-row" style={{ marginTop: 12 }}>
          {modules.length > 1 && (
            <>
              <button
                type="button"
                className={`chip ${selectedModule === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedModule('all')}
              >
                全部模組
              </button>
              {modules.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  className={`chip ${selectedModule === mod ? 'active' : ''}`}
                  onClick={() => setSelectedModule(mod)}
                >
                  {SOP_TEMPLATES[mod].shortName}
                </button>
              ))}
            </>
          )}
          <button
            type="button"
            className={`chip ${onlyUnchecked ? 'active' : ''}`}
            onClick={() => setOnlyUnchecked((v) => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Filter size={14} />
            {onlyUnchecked ? '顯示全部' : '僅看未完成'}
          </button>
        </div>
      </div>

      {/* SOP Phases */}
      {phases.map((phase) => {
        const doneCount = phase.tasks.filter(
          (t) => incident.checklist[t.id]?.checked
        ).length;
        const visibleTasks = onlyUnchecked
          ? phase.tasks.filter((t) => !incident.checklist[t.id]?.checked)
          : phase.tasks;

        if (onlyUnchecked && visibleTasks.length === 0) {
          return null;
        }

        const isCollapsed = Boolean(collapsedPhases[phase.id]);
        const isAllDone = doneCount === phase.tasks.length;

        return (
          <section key={phase.id} className="phase-card">
            <button
              type="button"
              className="phase-header"
              onClick={() => togglePhase(phase.id)}
            >
              <span className="phase-title-text">
                {modules.length > 1 ? `[${phase.moduleShortName}] ` : ''}
                {phase.orderLabel}、{phase.title}
              </span>
              <span className={`phase-badge ${isAllDone ? 'complete' : ''}`}>
                {doneCount}/{phase.tasks.length}
              </span>
              {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>

            {!isCollapsed && (
              <div className="task-list">
                {visibleTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    entry={incident.checklist[task.id]}
                    onToggle={onToggleTask}
                    onNoteChange={onUpdateTaskNote}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

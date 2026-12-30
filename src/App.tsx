import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  FileImage,
  Timer,
  Users,
} from 'lucide-react';
import { ChecklistTab } from './components/ChecklistTab';
import { LobbyView } from './components/LobbyView';
import { PatientsTab } from './components/PatientsTab';
import { ReportTab } from './components/ReportTab';
import { ToolsTab } from './components/ToolsTab';
import { SOP_TEMPLATES } from './data/sopTemplates';
import {
  deleteIncident,
  getAllIncidents,
  saveIncident,
} from './services/db';
import { createIncident } from './services/incidentLogic';
import type {
  DisasterType,
  FieldTimer,
  IncidentRecord,
  PatientRecord,
  TriageLevel,
} from './types/incident';

type ActiveTab = 'checklist' | 'patients' | 'tools' | 'report';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('checklist');
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const saveDebounceRef = useRef<number | null>(null);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Load saved incidents from IndexedDB on startup
  useEffect(() => {
    getAllIncidents()
      .then((list) => setIncidents(list))
      .catch(() => notify('無法讀取本機資料庫'));
  }, [notify]);

  // Monitor online/offline state & PWA install prompt
  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    const onInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
    };
  }, []);

  const persistIncident = useCallback(
    (updated: IncidentRecord, debounce = false) => {
      setIncidents((prev) => {
        const exists = prev.some((i) => i.id === updated.id);
        const next = exists
          ? prev.map((i) => (i.id === updated.id ? updated : i))
          : [updated, ...prev];
        return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      });

      if (debounce) {
        if (saveDebounceRef.current) window.clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = window.setTimeout(() => {
          void saveIncident(updated);
        }, 180);
      } else {
        void saveIncident(updated);
      }
    },
    []
  );

  const activeIncident =
    incidents.find((i) => i.id === activeIncidentId) ?? null;

  const handleCreateIncident = (params: {
    primaryType: DisasterType;
    attachEms: boolean;
    location: string;
    title: string;
    dispatchUnit: string;
  }) => {
    const created = createIncident(params);
    persistIncident(created);
    setActiveIncidentId(created.id);
    setActiveTab('checklist');
    notify('已建立出勤案件（本機離線自動存檔中）');
  };

  const handleDeleteIncident = async (id: string) => {
    await deleteIncident(id);
    setIncidents((prev) => prev.filter((i) => i.id !== id));
    if (activeIncidentId === id) setActiveIncidentId(null);
    notify('已刪除本機紀錄');
  };

  const handleToggleTask = useCallback(
    (taskId: string) => {
      if (!activeIncident) return;
      const prev = activeIncident.checklist[taskId];
      const nextChecked = !prev?.checked;
      const now = new Date().toISOString();
      const updated: IncidentRecord = {
        ...activeIncident,
        updatedAt: now,
        checklist: {
          ...activeIncident.checklist,
          [taskId]: {
            ...prev,
            checked: nextChecked,
            checkedAt: nextChecked ? now : undefined,
          },
        },
      };
      persistIncident(updated);
    },
    [activeIncident, persistIncident]
  );

  const handleUpdateTaskNote = useCallback(
    (taskId: string, note: string) => {
      if (!activeIncident) return;
      const prev = activeIncident.checklist[taskId] ?? { checked: false };
      const updated: IncidentRecord = {
        ...activeIncident,
        updatedAt: new Date().toISOString(),
        checklist: {
          ...activeIncident.checklist,
          [taskId]: { ...prev, note },
        },
      };
      persistIncident(updated, true);
    },
    [activeIncident, persistIncident]
  );

  const handleSavePatient = (patient: PatientRecord) => {
    if (!activeIncident) return;
    const exists = activeIncident.patients.some((p) => p.id === patient.id);
    const patients = exists
      ? activeIncident.patients.map((p) => (p.id === patient.id ? patient : p))
      : [patient, ...activeIncident.patients];
    persistIncident({
      ...activeIncident,
      patients,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeletePatient = (patientId: string) => {
    if (!activeIncident) return;
    persistIncident({
      ...activeIncident,
      patients: activeIncident.patients.filter((p) => p.id !== patientId),
      updatedAt: new Date().toISOString(),
    });
    notify('已移除傷患資料');
  };

  const handleAdjustManualTriage = (level: TriageLevel, delta: number) => {
    if (!activeIncident) return;
    const current = activeIncident.manualTriageOffset[level];
    const nextVal = Math.max(0, current + delta);
    if (nextVal === current) return;
    persistIncident({
      ...activeIncident,
      manualTriageOffset: {
        ...activeIncident.manualTriageOffset,
        [level]: nextVal,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateTimers = (timers: FieldTimer[]) => {
    if (!activeIncident) return;
    persistIncident({
      ...activeIncident,
      timers,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateHotWash = (hotWashNotes: string) => {
    if (!activeIncident) return;
    persistIncident(
      {
        ...activeIncident,
        hotWashNotes,
        updatedAt: new Date().toISOString(),
      },
      true
    );
  };

  const handleToggleArchive = () => {
    if (!activeIncident) return;
    const now = new Date().toISOString();
    const nextStatus = activeIncident.status === 'active' ? 'archived' : 'active';
    persistIncident({
      ...activeIncident,
      status: nextStatus,
      closedAt: nextStatus === 'archived' ? now : undefined,
      updatedAt: now,
    });
    notify(
      nextStatus === 'archived'
        ? '案件已結案歸檔至歷史紀錄'
        : '已重新開啟案件'
    );
    if (nextStatus === 'archived') {
      setActiveIncidentId(null);
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      notify('已開始安裝至手機桌面');
    }
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="top-bar">
        {activeIncident && (
          <button
            id="btn-back-lobby"
            type="button"
            className="btn btn-icon"
            aria-label="返回勤務大廳"
            onClick={() => setActiveIncidentId(null)}
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <div className="top-bar-title-group">
          <h1 className="top-bar-title">
            {activeIncident ? activeIncident.title : 'FieldSOP 出勤輔助'}
          </h1>
          <div className="top-bar-sub">
            {activeIncident
              ? `${SOP_TEMPLATES[activeIncident.primaryType].shortName}｜${activeIncident.location}`
              : '救護・化災・火災・車禍・特搜離線系統'}
          </div>
        </div>

        <span className={`offline-pill ${isOffline ? 'is-offline' : ''}`}>
          {isOffline ? '離線運作中' : '離線就緒'}
        </span>
      </header>

      {/* Body */}
      {!activeIncident ? (
        <LobbyView
          incidents={incidents}
          onCreateIncident={handleCreateIncident}
          onOpenIncident={(id) => {
            setActiveIncidentId(id);
            setActiveTab('checklist');
          }}
          onDeleteIncident={(id) => void handleDeleteIncident(id)}
          canInstallPwa={Boolean(installPrompt)}
          isStandalone={isStandalone}
          onInstallPwa={() => void handleInstallPwa()}
        />
      ) : (
        <>
          {activeTab === 'checklist' && (
            <ChecklistTab
              incident={activeIncident}
              onToggleTask={handleToggleTask}
              onUpdateTaskNote={handleUpdateTaskNote}
            />
          )}
          {activeTab === 'patients' && (
            <PatientsTab
              incident={activeIncident}
              onSavePatient={handleSavePatient}
              onDeletePatient={handleDeletePatient}
              onAdjustManualTriage={handleAdjustManualTriage}
              onNotify={notify}
            />
          )}
          {activeTab === 'tools' && (
            <ToolsTab
              incident={activeIncident}
              onUpdateTimers={handleUpdateTimers}
              onNotify={notify}
            />
          )}
          {activeTab === 'report' && (
            <ReportTab
              incident={activeIncident}
              onUpdateHotWash={handleUpdateHotWash}
              onToggleArchive={handleToggleArchive}
              onNotify={notify}
            />
          )}

          {/* Fixed Bottom Navigation */}
          <nav className="bottom-nav" aria-label="出勤功能切換">
            <button
              id="nav-checklist"
              type="button"
              className={`nav-btn ${activeTab === 'checklist' ? 'active' : ''}`}
              onClick={() => setActiveTab('checklist')}
            >
              <ClipboardCheck size={22} />
              <span>流程檢核</span>
            </button>
            <button
              id="nav-patients"
              type="button"
              className={`nav-btn ${activeTab === 'patients' ? 'active' : ''}`}
              onClick={() => setActiveTab('patients')}
            >
              <Users size={22} />
              <span>傷患 ({activeIncident.patients.length})</span>
            </button>
            <button
              id="nav-tools"
              type="button"
              className={`nav-btn ${activeTab === 'tools' ? 'active' : ''}`}
              onClick={() => setActiveTab('tools')}
            >
              <Timer size={22} />
              <span>現場工具</span>
            </button>
            <button
              id="nav-report"
              type="button"
              className={`nav-btn ${activeTab === 'report' ? 'active' : ''}`}
              onClick={() => setActiveTab('report')}
            >
              <FileImage size={22} />
              <span>彙整分享</span>
            </button>
          </nav>
        </>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

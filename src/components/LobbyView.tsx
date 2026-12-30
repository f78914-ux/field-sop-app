import { useState } from 'react';
import {
  Archive,
  ChevronRight,
  Download,
  PlusCircle,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { DISASTER_TYPE_LIST, SOP_TEMPLATES } from '../data/sopTemplates';
import {
  formatDateTime,
  getChecklistProgress,
  getTriageSummary,
} from '../services/incidentLogic';
import type { DisasterType, IncidentRecord } from '../types/incident';

interface LobbyViewProps {
  incidents: IncidentRecord[];
  onCreateIncident: (params: {
    primaryType: DisasterType;
    attachEms: boolean;
    location: string;
    title: string;
    dispatchUnit: string;
  }) => void;
  onOpenIncident: (id: string) => void;
  onDeleteIncident: (id: string) => void;
  canInstallPwa: boolean;
  isStandalone: boolean;
  onInstallPwa: () => void;
}

export function LobbyView({
  incidents,
  onCreateIncident,
  onOpenIncident,
  onDeleteIncident,
  canInstallPwa,
  isStandalone,
  onInstallPwa,
}: LobbyViewProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [primaryType, setPrimaryType] = useState<DisasterType>('ems');
  const [attachEms, setAttachEms] = useState(true);
  const [location, setLocation] = useState('');
  const [title, setTitle] = useState('');
  const [dispatchUnit, setDispatchUnit] = useState('');
  const [showIosTip, setShowIosTip] = useState(false);

  const activeIncidents = incidents.filter((i) => i.status === 'active');
  const archivedIncidents = incidents.filter((i) => i.status === 'archived');

  const isIos =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateIncident({
      primaryType,
      attachEms: primaryType !== 'ems' && attachEms,
      location,
      title,
      dispatchUnit,
    });
    setShowCreateForm(false);
    setLocation('');
    setTitle('');
  };

  return (
    <div className="main-content no-bottom-nav">
      {/* Offline PWA Install Banner */}
      {!isStandalone && (canInstallPwa || isIos) && (
        <div className="card" style={{ borderColor: '#3b82f6' }}>
          <div className="card-title" style={{ marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Download size={18} color="#60a5fa" />
              安裝到手機桌面（斷網也能用）
            </span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text-secondary)' }}>
            加入主畫面後即像原生 App 全螢幕啟動，災區斷網仍可完整檢核、拍照與產圖。
          </p>
          {canInstallPwa ? (
            <button
              type="button"
              className="btn btn-primary btn-full"
              onClick={onInstallPwa}
            >
              <Download size={18} />
              一鍵安裝 FieldSOP App
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-sm btn-full"
                onClick={() => setShowIosTip((v) => !v)}
              >
                {showIosTip ? '隱藏 iPhone 安裝步驟' : '查看 iPhone 加入主畫面步驟'}
              </button>
              {showIosTip && (
                <p
                  style={{
                    margin: '10px 0 0',
                    fontSize: 14,
                    color: '#93c5fd',
                    lineHeight: 1.6,
                  }}
                >
                  1. 點擊 Safari 下方「分享（方框向上箭頭）」圖示
                  <br />
                  2. 往下滑點選「加入主畫面」→ 右上角「新增」即可完成離線安裝。
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Primary Action: New Dispatch */}
      {!showCreateForm ? (
        <button
          id="btn-new-dispatch"
          type="button"
          className="btn btn-danger btn-full"
          style={{ minHeight: 60, fontSize: 18 }}
          onClick={() => setShowCreateForm(true)}
        >
          <PlusCircle size={22} />
          新增出勤案件
        </button>
      ) : (
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-title">
            <span>建立新出勤案件</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowCreateForm(false)}
            >
              取消
            </button>
          </div>

          <div className="field-group">
            <label className="field-label">1. 選擇災害類型（可左右完整閱讀）</label>
            <div className="disaster-grid">
              {DISASTER_TYPE_LIST.map((typeKey) => {
                const tpl = SOP_TEMPLATES[typeKey];
                const isSelected = primaryType === typeKey;
                return (
                  <button
                    key={typeKey}
                    id={`select-disaster-${typeKey}`}
                    type="button"
                    className={`disaster-option ${isSelected ? 'selected' : ''}`}
                    onClick={() => setPrimaryType(typeKey)}
                  >
                    <span className="disaster-option-title">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: tpl.accentColor }}
                      />
                      {tpl.name}
                    </span>
                    <span className="disaster-option-sub">{tpl.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {primaryType !== 'ems' && (
            <div className="field-group">
              <button
                type="button"
                className="btn btn-full"
                style={{
                  justifyContent: 'flex-start',
                  backgroundColor: attachEms ? 'var(--accent-red-bg)' : 'var(--bg-input)',
                  borderColor: attachEms ? 'var(--accent-red)' : 'var(--border-strong)',
                }}
                onClick={() => setAttachEms((v) => !v)}
              >
                <ShieldAlert size={20} color={attachEms ? '#f87171' : '#94a3b8'} />
                <span>
                  {attachEms ? '已附加 EMS 救護檢核模組' : '點此同時附加 EMS 救護模組'}
                </span>
              </button>
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="input-location">
              2. 案發地點／地址
            </label>
            <input
              id="input-location"
              className="input"
              type="text"
              placeholder="例如：中正路 100 號工廠／國道一號南下 45K"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="input-title">
                案件名稱（選填）
              </label>
              <input
                id="input-title"
                className="input"
                type="text"
                placeholder={`預設：${SOP_TEMPLATES[primaryType].shortName}出勤`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="input-unit">
                出勤車組（選填）
              </label>
              <input
                id="input-unit"
                className="input"
                type="text"
                placeholder="例如：第一分隊 91"
                value={dispatchUnit}
                onChange={(e) => setDispatchUnit(e.target.value)}
              />
            </div>
          </div>

          <button
            id="btn-start-incident"
            type="submit"
            className="btn btn-danger btn-full"
            style={{ marginTop: 14, minHeight: 56, fontSize: 17 }}
          >
            立即啟動 SOP 處置流程
          </button>
        </form>
      )}

      {/* Active Incidents */}
      <section>
        <h2
          style={{
            margin: '4px 0 10px',
            fontSize: 15,
            fontWeight: 800,
            color: 'var(--text-secondary)',
          }}
        >
          進行中勤務（{activeIncidents.length}）
        </h2>
        {activeIncidents.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
            目前沒有進行中的出勤案件，請點上方「新增出勤案件」開始。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {activeIncidents.map((inc) => {
              const tpl = SOP_TEMPLATES[inc.primaryType];
              const prog = getChecklistProgress(inc);
              const triage = getTriageSummary(inc);
              return (
                <div
                  key={inc.id}
                  className="card"
                  style={{ borderLeft: `5px solid ${tpl.accentColor}` }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenIncident(inc.id)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <strong style={{ fontSize: 17 }}>{inc.title}</strong>
                      <ChevronRight size={20} color="#94a3b8" />
                    </div>
                    <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {inc.location}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {tpl.shortName}
                      {inc.attachedTypes.includes('ems') ? ' + EMS' : ''}｜
                      {formatDateTime(inc.createdAt)}
                    </div>
                    <div className="progress-track" style={{ marginTop: 10 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        color: 'var(--text-secondary)',
                        marginTop: 6,
                      }}
                    >
                      <span>
                        SOP：{prog.completed}/{prog.total}（{prog.percent}%）
                      </span>
                      <span>
                        傷患：{triage.total} 名（紅{triage.red} 黃{triage.yellow} 綠
                        {triage.green} 黑{triage.black}）
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Archived History */}
      <section>
        <h2
          style={{
            margin: '6px 0 10px',
            fontSize: 15,
            fontWeight: 800,
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Archive size={16} />
          歷史出勤紀錄／Hot Wash 回顧（{archivedIncidents.length}）
        </h2>
        {archivedIncidents.length === 0 ? (
          <div className="card" style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            尚無歷史結案紀錄。勤務結束後可在「彙整分享」頁結案歸檔，方便事後回顧與再次分享圖卡。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {archivedIncidents.map((inc) => {
              const tpl = SOP_TEMPLATES[inc.primaryType];
              const triage = getTriageSummary(inc);
              const prog = getChecklistProgress(inc);
              return (
                <div key={inc.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenIncident(inc.id)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        color: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      <strong style={{ fontSize: 16 }}>{inc.title}</strong>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {inc.location}｜{tpl.shortName}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                        {formatDateTime(inc.createdAt)}｜進度 {prog.percent}%｜傷患 {triage.total} 名
                      </div>
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon btn-danger-outline"
                      aria-label="刪除此歷史紀錄"
                      onClick={() => {
                        if (window.confirm(`確定要刪除「${inc.title}」的本機紀錄？`)) {
                          onDeleteIncident(inc.id);
                        }
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

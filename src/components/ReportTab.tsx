import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Copy,
  RefreshCw,
  RotateCcw,
  Share2,
} from 'lucide-react';
import {
  buildTextReport,
  formatTimeShort,
  getChecklistProgress,
  getCompletedTimeline,
  getUncheckedTasks,
} from '../services/incidentLogic';
import {
  generateIncidentReportBlob,
  shareReportImage,
} from '../services/reportCanvas';
import type { IncidentRecord } from '../types/incident';

interface ReportTabProps {
  incident: IncidentRecord;
  onUpdateHotWash: (notes: string) => void;
  onToggleArchive: () => void;
  onNotify: (msg: string) => void;
}

export function ReportTab({
  incident,
  onUpdateHotWash,
  onToggleArchive,
  onNotify,
}: ReportTabProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [reportBlob, setReportBlob] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const progress = useMemo(() => getChecklistProgress(incident), [incident]);
  const timeline = useMemo(() => getCompletedTimeline(incident), [incident]);
  const unchecked = useMemo(() => getUncheckedTasks(incident), [incident]);
  const textReport = useMemo(() => buildTextReport(incident), [incident]);

  const regeneratePreview = async () => {
    setIsGenerating(true);
    try {
      const { blob, dataUrl } = await generateIncidentReportBlob(incident);
      setReportBlob(blob);
      setPreviewUrl(dataUrl);
    } catch {
      onNotify('彙整圖卡生成失敗，請重試');
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate on demand when user enters the Report tab
  useEffect(() => {
    let active = true;
    setIsGenerating(true);
    generateIncidentReportBlob(incident)
      .then(({ blob, dataUrl }) => {
        if (!active) return;
        setReportBlob(blob);
        setPreviewUrl(dataUrl);
      })
      .catch(() => {
        if (active) onNotify('圖卡預覽生成失敗');
      })
      .finally(() => {
        if (active) setIsGenerating(false);
      });
    return () => {
      active = false;
    };
  }, [
    incident.id,
    incident.updatedAt,
    incident.patients.length,
    incident.hotWashNotes,
    progress.completed,
  ]);

  const handleOneTapLineShare = async () => {
    setIsSharing(true);
    try {
      const blob =
        reportBlob ?? (await generateIncidentReportBlob(incident)).blob;
      const safeTitle = incident.title.replace(/[^\w\u4e00-\u9fff-]/g, '');
      const outcome = await shareReportImage({
        blob,
        fileName: `出勤彙整_${safeTitle || 'FieldSOP'}.png`,
        title: `出勤彙整：${incident.title}`,
        text: `${incident.title}（${incident.location}）｜SOP ${progress.percent}%｜傷患 ${incident.patients.length} 筆`,
      });
      onNotify(outcome.message);
    } catch {
      onNotify('分享失敗，請稍後重試');
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textReport);
      onNotify('已複製完整文字戰報，可直接貼到 LINE 群組');
    } catch {
      onNotify('無法自動複製，請手動複製下方報告');
    }
  };

  return (
    <div className="main-content">
      {/* Primary One-Tap LINE Image Share CTA */}
      <button
        id="btn-share-line-image"
        type="button"
        className="btn btn-line btn-full"
        disabled={isSharing}
        onClick={() => void handleOneTapLineShare()}
      >
        <Share2 size={22} />
        {isSharing ? '正在產圖並開啟分享…' : '一鍵產圖並開啟 LINE 分享'}
      </button>

      <div className="grid-2">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => void handleCopyText()}
        >
          <Copy size={17} />
          複製文字戰報
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={isGenerating}
          onClick={() => void regeneratePreview()}
        >
          <RefreshCw size={17} />
          {isGenerating ? '更新中…' : '重新整理圖卡'}
        </button>
      </div>

      {/* Hot Wash Input */}
      <section className="card">
        <div className="card-title">災後重點整理／事後檢討（Hot Wash）</div>
        <textarea
          id="input-hotwash"
          className="textarea"
          placeholder="記錄本案關鍵處置、跨單位協調狀況、耗材補充或未來可改善事項（會自動繪製在彙整圖卡中）"
          value={incident.hotWashNotes}
          onChange={(e) => onUpdateHotWash(e.target.value)}
        />
      </section>

      {/* High-Res PNG Card Preview */}
      <section className="card">
        <div className="card-title">
          <span>LINE 彙整圖卡預覽（完整欄位輸出）</span>
        </div>
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="出勤彙整與傷患清冊圖卡預覽"
            className="report-preview-img"
          />
        ) : (
          <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
            {isGenerating ? '正在繪製高解析度圖卡…' : '尚未產生圖卡'}
          </div>
        )}
      </section>

      {/* Unchecked Critical Warning */}
      {unchecked.length > 0 && (
        <section className="card" style={{ borderColor: 'rgba(245, 158, 11, 0.5)' }}>
          <div className="card-title" style={{ color: '#fbbf24' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={18} />
              尚未勾選項目（{unchecked.length}）
            </span>
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: 14,
              color: 'var(--text-secondary)',
            }}
          >
            {unchecked.slice(0, 8).map((u) => (
              <li key={u.taskId}>
                {u.critical && <span className="critical-tag" style={{ marginRight: 6 }}>關鍵</span>}
                {u.taskTitle}（{u.phaseTitle}）
              </li>
            ))}
            {unchecked.length > 8 && (
              <li style={{ color: 'var(--text-muted)' }}>
                …另有 {unchecked.length - 8} 項未勾選
              </li>
            )}
          </ul>
        </section>
      )}

      {/* Completed Timeline */}
      <section className="card">
        <div className="card-title">處置完成時間軸（{timeline.length}）</div>
        {timeline.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>
            尚未勾選任何處置項目。
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {timeline.map((t) => (
              <div
                key={t.taskId}
                style={{
                  display: 'flex',
                  gap: 10,
                  fontSize: 14,
                  borderBottom: '1px solid var(--border-subtle)',
                  paddingBottom: 6,
                }}
              >
                <span className="time-tag" style={{ marginTop: 0, flexShrink: 0 }}>
                  {formatTimeShort(t.checkedAt)}
                </span>
                <div style={{ minWidth: 0 }}>
                  <strong>{t.taskTitle}</strong>
                  {t.note && (
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                      備註：{t.note}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Archive / Reopen Incident */}
      <button
        id="btn-archive-incident"
        type="button"
        className={`btn btn-full ${incident.status === 'active' ? 'btn-amber' : 'btn-primary'}`}
        onClick={onToggleArchive}
      >
        {incident.status === 'active' ? (
          <>
            <Archive size={20} />
            標記本案結案並歸檔至歷史紀錄
          </>
        ) : (
          <>
            <RotateCcw size={20} />
            重新開啟此案件為進行中
          </>
        )}
      </button>
    </div>
  );
}

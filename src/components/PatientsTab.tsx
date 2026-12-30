import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Edit3,
  ImagePlus,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { COMMON_HOSPITALS, TRIAGE_META } from '../data/sopTemplates';
import { compressImageFile } from '../services/imageUtils';
import {
  formatTimeShort,
  generateId,
  getTriageSummary,
} from '../services/incidentLogic';
import {
  generateSinglePatientCardBlob,
  shareReportImage,
} from '../services/reportCanvas';
import type {
  IncidentRecord,
  PatientRecord,
  TriageLevel,
} from '../types/incident';

interface PatientsTabProps {
  incident: IncidentRecord;
  onSavePatient: (patient: PatientRecord) => void;
  onDeletePatient: (patientId: string) => void;
  onAdjustManualTriage: (level: TriageLevel, delta: number) => void;
  onNotify: (msg: string) => void;
}

const LEVELS: TriageLevel[] = ['red', 'yellow', 'green', 'black'];

function emptyForm(): Omit<PatientRecord, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    triageLevel: 'red',
    triageTag: '',
    name: '',
    phone: '',
    idNumber: '',
    hospital: '',
    ambulanceUnit: '',
    statusNote: '',
    photos: [],
  };
}

export function PatientsTab({
  incident,
  onSavePatient,
  onDeletePatient,
  onAdjustManualTriage,
  onNotify,
}: PatientsTabProps) {
  const triage = useMemo(() => getTriageSummary(incident), [incident]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [sharingPatientId, setSharingPatientId] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const startNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
  };

  const startEdit = (p: PatientRecord) => {
    setEditingId(p.id);
    setForm({
      triageLevel: p.triageLevel,
      triageTag: p.triageTag,
      name: p.name,
      phone: p.phone,
      idNumber: p.idNumber,
      hospital: p.hospital,
      ambulanceUnit: p.ambulanceUnit,
      statusNote: p.statusNote,
      photos: [...p.photos],
    });
    setShowForm(true);
  };

  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingPhoto(true);
    try {
      const nextPhotos: string[] = [];
      for (const file of Array.from(files).slice(0, 4)) {
        const compressed = await compressImageFile(file, 1080, 0.78);
        nextPhotos.push(compressed);
      }
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, ...nextPhotos].slice(0, 6),
      }));
      onNotify(`已加入 ${nextPhotos.length} 張壓縮現場照片（離線儲存）`);
    } catch {
      onNotify('照片處理失敗，請重試');
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const existing = editingId
      ? incident.patients.find((p) => p.id === editingId)
      : undefined;

    const record: PatientRecord = {
      id: editingId ?? generateId('pt'),
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim(),
      idNumber: form.idNumber.trim().toUpperCase(),
      triageTag: form.triageTag.trim(),
      hospital: form.hospital.trim(),
      ambulanceUnit: form.ambulanceUnit.trim(),
      statusNote: form.statusNote.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    onSavePatient(record);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
    onNotify(editingId ? '已更新傷患資料' : '已新增傷患紀錄');
  };

  const handleShareSinglePatient = async (p: PatientRecord) => {
    setSharingPatientId(p.id);
    try {
      const { blob } = await generateSinglePatientCardBlob(incident, p);
      const safeName = (p.name || p.triageTag || 'patient').replace(/[^\w\u4e00-\u9fff-]/g, '');
      const outcome = await shareReportImage({
        blob,
        fileName: `傷患通報_${safeName}.png`,
        title: `傷患通報：${p.name || '未詳姓名'}`,
        text: `[${TRIAGE_META[p.triageLevel].shortLabel}] ${p.name || '未詳姓名'}｜送往：${p.hospital || '待確認'}`,
      });
      onNotify(outcome.message);
    } catch {
      onNotify('單筆傷患圖卡產出失敗，請重試');
    } finally {
      setSharingPatientId(null);
    }
  };

  return (
    <div className="main-content">
      {/* Live Triage Counter Strip */}
      <div className="card">
        <div className="card-title">
          <span>START 檢傷人數看板</span>
          <span style={{ fontSize: 15, color: '#60a5fa' }}>
            總計 {triage.total} 名
          </span>
        </div>

        <div className="triage-strip">
          {LEVELS.map((lvl) => {
            const meta = TRIAGE_META[lvl];
            return (
              <div
                key={lvl}
                className="triage-box"
                style={{
                  backgroundColor: meta.bg,
                  borderColor: meta.color,
                }}
              >
                <span className="triage-box-label" style={{ color: meta.color }}>
                  {meta.shortLabel}
                </span>
                <span className="triage-box-count">{triage[lvl]}</span>
                <div className="triage-steppers">
                  <button
                    type="button"
                    className="triage-mini-btn"
                    aria-label={`${meta.shortLabel}減一`}
                    onClick={() => onAdjustManualTriage(lvl, -1)}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="triage-mini-btn"
                    aria-label={`${meta.shortLabel}加一`}
                    onClick={() => onAdjustManualTriage(lvl, 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Patient Button or Form */}
      {!showForm ? (
        <button
          id="btn-add-patient"
          type="button"
          className="btn btn-primary btn-full"
          style={{ minHeight: 56, fontSize: 17 }}
          onClick={startNew}
        >
          <Plus size={22} />
          新增傷患（姓名／電話／身分證／醫院／拍照）
        </button>
      ) : (
        <form className="card" onSubmit={handleSubmit}>
          <div className="card-title">
            <span>{editingId ? '編輯傷患資料' : '登錄新傷患'}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowForm(false)}
            >
              取消
            </button>
          </div>

          {/* Triage Level Picker */}
          <div className="field-group">
            <label className="field-label">檢傷等級</label>
            <div className="grid-4">
              {LEVELS.map((lvl) => {
                const meta = TRIAGE_META[lvl];
                const active = form.triageLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    className="btn btn-sm"
                    style={{
                      minHeight: 48,
                      padding: '6px 4px',
                      backgroundColor: active ? meta.bg : 'var(--bg-input)',
                      borderColor: active ? meta.color : 'var(--border-strong)',
                      borderWidth: active ? 2 : 1,
                      color: active ? meta.color : 'var(--text-secondary)',
                      fontSize: 13,
                    }}
                    onClick={() => setForm((f) => ({ ...f, triageLevel: lvl }))}
                  >
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="pt-name">
                姓名
              </label>
              <input
                id="pt-name"
                className="input"
                type="text"
                placeholder="王小明（或特徵）"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pt-tag">
                檢傷卡號
              </label>
              <input
                id="pt-tag"
                className="input"
                type="text"
                placeholder="如 A-01"
                value={form.triageTag}
                onChange={(e) => setForm((f) => ({ ...f, triageTag: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="pt-phone">
                聯絡電話
              </label>
              <input
                id="pt-phone"
                className="input"
                type="tel"
                inputMode="tel"
                placeholder="0912-345-678"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pt-id">
                身分證字號
              </label>
              <input
                id="pt-id"
                className="input"
                type="text"
                placeholder="A123456789"
                value={form.idNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, idNumber: e.target.value.toUpperCase() }))
                }
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="pt-hospital">
                送往醫院
              </label>
              <input
                id="pt-hospital"
                className="input"
                type="text"
                placeholder="點下方快選或手填"
                value={form.hospital}
                onChange={(e) => setForm((f) => ({ ...f, hospital: e.target.value }))}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pt-amb">
                後送救護車號
              </label>
              <input
                id="pt-amb"
                className="input"
                type="text"
                placeholder="如 第一 91"
                value={form.ambulanceUnit}
                onChange={(e) =>
                  setForm((f) => ({ ...f, ambulanceUnit: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">常用急救責任醫院快選</span>
            <div className="chip-row">
              {COMMON_HOSPITALS.slice(0, 10).map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`chip ${form.hospital === h ? 'active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, hospital: h }))}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="pt-status">
              即時傷情與處置備註
            </label>
            <textarea
              id="pt-status"
              className="textarea"
              placeholder="例如：GCS 14、右小腿開放性骨折已加壓止血、給氧 10L/min"
              value={form.statusNote}
              onChange={(e) => setForm((f) => ({ ...f, statusNote: e.target.value }))}
            />
          </div>

          {/* Camera & Gallery Upload */}
          <div className="field-group">
            <label className="field-label">
              現場照片（最多 6 張，自動壓縮離線保存）
            </label>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                void handlePhotoFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                void handlePhotoFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="grid-2">
              <button
                type="button"
                className="btn"
                disabled={isProcessingPhoto}
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera size={20} />
                {isProcessingPhoto ? '壓縮中…' : '立即拍照'}
              </button>
              <button
                type="button"
                className="btn"
                disabled={isProcessingPhoto}
                onClick={() => galleryInputRef.current?.click()}
              >
                <ImagePlus size={20} />
                從相簿選取
              </button>
            </div>

            {form.photos.length > 0 && (
              <div className="photo-strip" style={{ marginTop: 10 }}>
                {form.photos.map((src, idx) => (
                  <div key={idx} className="photo-thumb-wrap">
                    <img
                      src={src}
                      alt={`傷患照片 ${idx + 1}`}
                      className="photo-thumb"
                    />
                    <button
                      type="button"
                      className="photo-remove-btn"
                      aria-label="移除照片"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          photos: f.photos.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            id="btn-save-patient"
            type="submit"
            className="btn btn-primary btn-full"
            style={{ minHeight: 56, fontSize: 17 }}
          >
            儲存傷患紀錄
          </button>
        </form>
      )}

      {/* Patient List */}
      {incident.patients.length === 0 ? (
        <div className="card" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
          尚未建檔個別傷患，可點擊上方按鈕快速記錄或使用檢傷看板先統計人數。
        </div>
      ) : (
        incident.patients.map((p, idx) => {
          const meta = TRIAGE_META[p.triageLevel];
          return (
            <article
              key={p.id}
              className="patient-card"
              style={{ borderLeft: `5px solid ${meta.color}` }}
            >
              <div className="patient-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    className="triage-pill"
                    style={{ backgroundColor: meta.bg, color: meta.color }}
                  >
                    {meta.shortLabel}
                  </span>
                  <strong style={{ fontSize: 17 }}>
                    #{idx + 1} {p.name || '未詳姓名'}
                  </strong>
                  {p.triageTag && (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      卡號 {p.triageTag}
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {formatTimeShort(p.updatedAt)}
                </span>
              </div>

              <div className="patient-meta-grid">
                <div>
                  電話：<strong>{p.phone || '未填寫'}</strong>
                </div>
                <div>
                  身分證號：<strong>{p.idNumber || '未填寫'}</strong>
                </div>
                <div>
                  送往醫院：
                  <strong style={{ color: '#93c5fd' }}>
                    {p.hospital || '待確認'}
                    {p.ambulanceUnit ? `（${p.ambulanceUnit}）` : ''}
                  </strong>
                </div>
                {p.statusNote && (
                  <div>
                    狀況：<strong>{p.statusNote}</strong>
                  </div>
                )}
              </div>

              {p.photos.length > 0 && (
                <div className="photo-strip">
                  {p.photos.map((src, pi) => (
                    <div key={pi} className="photo-thumb-wrap">
                      <img
                        src={src}
                        alt={`傷患 ${p.name || idx + 1} 現場照`}
                        className="photo-thumb"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid-2">
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  style={{ minHeight: 48, fontSize: 14 }}
                  disabled={sharingPatientId === p.id}
                  onClick={() => void handleShareSinglePatient(p)}
                >
                  <Share2 size={17} />
                  {sharingPatientId === p.id ? '產圖中…' : '單筆分享 LINE'}
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ flex: 1, minHeight: 48 }}
                    onClick={() => startEdit(p)}
                  >
                    <Edit3 size={16} />
                    編輯
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon btn-danger-outline"
                    aria-label="刪除傷患"
                    onClick={() => {
                      if (window.confirm(`確定刪除傷患「${p.name || '未詳姓名'}」？`)) {
                        onDeletePatient(p.id);
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Copy, Pause, Play, Plus, Radio, RotateCcw, Timer } from 'lucide-react';
import { buildRadioScript, generateId } from '../services/incidentLogic';
import type { FieldTimer, IncidentRecord } from '../types/incident';

interface ToolsTabProps {
  incident: IncidentRecord;
  onUpdateTimers: (timers: FieldTimer[]) => void;
  onNotify: (msg: string) => void;
}

function formatCountdown(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ToolsTab({ incident, onUpdateTimers, onNotify }: ToolsTabProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Battery-friendly 1Hz tick: ONLY runs when at least one timer is actively running
  const hasRunning = incident.timers.some((t) => t.isRunning);
  useEffect(() => {
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasRunning]);

  const radioScript = useMemo(() => buildRadioScript(incident), [incident]);

  const getRemaining = (t: FieldTimer): number => {
    if (!t.isRunning || !t.endAt) return t.remainingSec;
    return Math.max(0, (t.endAt - nowMs) / 1000);
  };

  const toggleTimer = (timerId: string) => {
    const now = Date.now();
    const next = incident.timers.map((t) => {
      if (t.id !== timerId) return t;
      if (t.isRunning && t.endAt) {
        const rem = Math.max(0, Math.ceil((t.endAt - now) / 1000));
        return { ...t, isRunning: false, endAt: null, remainingSec: rem };
      }
      const startFrom = t.remainingSec > 0 ? t.remainingSec : t.durationSec;
      return {
        ...t,
        isRunning: true,
        endAt: now + startFrom * 1000,
        remainingSec: startFrom,
      };
    });
    setNowMs(now);
    onUpdateTimers(next);
  };

  const resetTimer = (timerId: string) => {
    const next = incident.timers.map((t) =>
      t.id === timerId
        ? { ...t, isRunning: false, endAt: null, remainingSec: t.durationSec }
        : t
    );
    onUpdateTimers(next);
  };

  const addQuickTimer = (minutes: number, label: string) => {
    const now = Date.now();
    const sec = minutes * 60;
    const newTimer: FieldTimer = {
      id: generateId('tmr'),
      label,
      durationSec: sec,
      remainingSec: sec,
      endAt: now + sec * 1000,
      isRunning: true,
    };
    setNowMs(now);
    onUpdateTimers([...incident.timers, newTimer]);
    onNotify(`已啟動「${label}」倒數計時`);
  };

  const handleCopyRadio = async () => {
    try {
      await navigator.clipboard.writeText(radioScript);
      onNotify('已複製無線電回報話術');
    } catch {
      onNotify('無法自動複製，請長按文字複製');
    }
  };

  return (
    <div className="main-content">
      {/* Field Timers */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 800,
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Timer size={17} />
          現場倒數計時器（省電時間戳校時）
        </h2>

        {incident.timers.map((t) => {
          const rem = getRemaining(t);
          const isExpired = t.isRunning && rem <= 0;
          return (
            <div
              key={t.id}
              className={`timer-card ${isExpired ? 'is-expired' : ''}`}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <strong style={{ fontSize: 16 }}>{t.label}</strong>
                {isExpired && (
                  <span className="critical-tag" style={{ fontSize: 13 }}>
                    時間到！請立即處置
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <span
                  className="timer-digits"
                  style={{ color: isExpired ? '#fca5a5' : '#f8fafc' }}
                >
                  {formatCountdown(rem)}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn ${t.isRunning ? 'btn-amber' : 'btn-primary'}`}
                    style={{ minWidth: 96 }}
                    onClick={() => toggleTimer(t.id)}
                  >
                    {t.isRunning ? <Pause size={18} /> : <Play size={18} />}
                    {t.isRunning ? '暫停' : '啟動'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-icon"
                    aria-label="重設計時器"
                    onClick={() => resetTimer(t.id)}
                  >
                    <RotateCcw size={18} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        <div className="grid-2">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => addQuickTimer(10, '10 分鐘人員回報 (PAR)')}
          >
            <Plus size={16} />
            新增 10 分 PAR 計時
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => addQuickTimer(15, '15 分鐘生命徵象再評估')}
          >
            <Plus size={16} />
            新增 15 分再評估
          </button>
        </div>
      </section>

      {/* Radio Report Template */}
      <section className="card">
        <div className="card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Radio size={18} color="#38bdf8" />
            無線電回報話術（自動帶入現場數據）
          </span>
        </div>
        <div className="radio-box">{radioScript}</div>
        <button
          type="button"
          className="btn btn-primary btn-full"
          style={{ marginTop: 10 }}
          onClick={() => void handleCopyRadio()}
        >
          <Copy size={18} />
          複製無線電回報文字
        </button>
      </section>

      {/* START / JumpSTART Quick Reference */}
      <section className="card">
        <div className="card-title">START 檢傷分類快速口訣</div>
        <ol
          style={{
            margin: 0,
            paddingLeft: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: 14,
            color: 'var(--text-secondary)',
          }}
        >
          <li>
            <strong style={{ color: '#22c55e' }}>能自行步行？</strong> → 是：歸類{' '}
            <strong style={{ color: '#22c55e' }}>綠區（輕傷）</strong>
          </li>
          <li>
            <strong style={{ color: '#f8fafc' }}>呼吸評估（R）</strong>：無呼吸先暢通呼吸道；仍無呼吸 →{' '}
            <strong style={{ color: '#9ca3af' }}>黑區</strong>；暢通後恢復呼吸或速率 &gt; 30 次/分 →{' '}
            <strong style={{ color: '#ef4444' }}>紅區</strong>
          </li>
          <li>
            <strong style={{ color: '#f8fafc' }}>灌流評估（P）</strong>：撓動脈摸不到或微血管再充填 &gt; 2 秒 →{' '}
            <strong style={{ color: '#ef4444' }}>紅區</strong>（先控制大出血）
          </li>
          <li>
            <strong style={{ color: '#f8fafc' }}>意識評估（M）</strong>：無法聽從簡單指令 →{' '}
            <strong style={{ color: '#ef4444' }}>紅區</strong>；可聽從指令 →{' '}
            <strong style={{ color: '#f59e0b' }}>黃區（延遲）</strong>
          </li>
        </ol>
      </section>
    </div>
  );
}

import { SOP_TEMPLATES, TRIAGE_META } from '../data/sopTemplates';
import type { IncidentRecord, PatientRecord } from '../types/incident';
import { loadImage } from './imageUtils';
import {
  formatDateTime,
  formatTimeShort,
  getChecklistProgress,
  getCompletedTimeline,
  getTriageSummary,
} from './incidentLogic';

const FONT_STACK =
  '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", -apple-system, BlinkMacSystemFont, sans-serif';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const result: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (!para) {
      result.push('');
      continue;
    }
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        result.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 12
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

export async function generateIncidentReportBlob(
  incident: IncidentRecord
): Promise<{ blob: Blob; dataUrl: string }> {
  const W = 1080;
  const PAD = 48;
  const INNER_W = W - PAD * 2;

  const tpl = SOP_TEMPLATES[incident.primaryType];
  const progress = getChecklistProgress(incident);
  const triage = getTriageSummary(incident);
  const timeline = getCompletedTimeline(incident);

  // Preload up to 3 photos per patient so layout height can be calculated accurately
  const loadedPatientPhotos: Record<string, HTMLImageElement[]> = {};
  for (const p of incident.patients) {
    const imgs: HTMLImageElement[] = [];
    for (const src of p.photos.slice(0, 3)) {
      try {
        imgs.push(await loadImage(src));
      } catch {
        // Ignore corrupted image gracefully
      }
    }
    loadedPatientPhotos[p.id] = imgs;
  }

  // Measurement canvas
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = 100;
  const mctx = measureCanvas.getContext('2d')!;

  // Calculate total dynamic height
  let totalH = 0;
  totalH += 250; // Header banner
  totalH += 170; // Triage summary strip

  // Patients section
  if (incident.patients.length > 0) {
    totalH += 72; // Section title
    mctx.font = `500 24px ${FONT_STACK}`;
    for (const p of incident.patients) {
      let cardH = 210; // Base fields (name, phone, id, hospital)
      if (p.statusNote.trim()) {
        const lines = wrapText(mctx, `狀況：${p.statusNote.trim()}`, INNER_W - 48);
        cardH += lines.length * 34 + 16;
      }
      const photos = loadedPatientPhotos[p.id] ?? [];
      if (photos.length > 0) {
        cardH += 210;
      }
      totalH += cardH + 22;
    }
  } else {
    totalH += 120;
  }

  // Timeline section (show up to 16 recent/key checkpoints)
  const displayTimeline = timeline.slice(0, 16);
  if (displayTimeline.length > 0) {
    totalH += 72;
    totalH += displayTimeline.length * 46 + 40;
    if (timeline.length > 16) totalH += 36;
  }

  // Hot Wash section
  let hotWashLines: string[] = [];
  if (incident.hotWashNotes.trim()) {
    mctx.font = `500 25px ${FONT_STACK}`;
    hotWashLines = wrapText(mctx, incident.hotWashNotes.trim(), INNER_W - 48);
    totalH += 72 + hotWashLines.length * 36 + 52;
  }

  totalH += 110; // Footer

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = Math.max(totalH, 800);
  const ctx = canvas.getContext('2d')!;

  // Background
  ctx.fillStyle = '#090C10';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  let y = 36;

  // === Header Card ===
  drawRoundedRect(ctx, PAD, y, INNER_W, 196, 20);
  ctx.fillStyle = '#141921';
  ctx.fill();
  ctx.fillStyle = tpl.accentColor;
  drawRoundedRect(ctx, PAD, y, 12, 196, 6);
  ctx.fill();

  ctx.fillStyle = tpl.accentColor;
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText(
    `FieldSOP 出勤彙整報告｜${tpl.shortName}${incident.attachedTypes.includes('ems') ? ' + EMS' : ''}`,
    PAD + 32,
    y + 44
  );

  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 38px ${FONT_STACK}`;
  ctx.fillText(incident.title.slice(0, 22), PAD + 32, y + 96);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `500 24px ${FONT_STACK}`;
  ctx.fillText(`地點：${incident.location}`, PAD + 32, y + 138);
  ctx.fillText(
    `時間：${formatDateTime(incident.createdAt)}　｜　SOP 完成：${progress.completed}/${progress.total} (${progress.percent}%)`,
    PAD + 32,
    y + 174
  );

  y += 224;

  // === Triage Summary Strip ===
  const boxes: Array<{ label: string; count: number; color: string; bg: string }> = [
    { label: '紅・危急', count: triage.red, color: '#EF4444', bg: '#2A1215' },
    { label: '黃・延遲', count: triage.yellow, color: '#F59E0B', bg: '#2B1F0B' },
    { label: '綠・輕傷', count: triage.green, color: '#22C55E', bg: '#0E2618' },
    { label: '黑・死亡', count: triage.black, color: '#9CA3AF', bg: '#1D222B' },
  ];
  const gap = 16;
  const boxW = (INNER_W - gap * 3) / 4;

  boxes.forEach((b, i) => {
    const bx = PAD + i * (boxW + gap);
    drawRoundedRect(ctx, bx, y, boxW, 134, 16);
    ctx.fillStyle = b.bg;
    ctx.fill();
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = b.color;
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, bx + boxW / 2, y + 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 52px ${FONT_STACK}`;
    ctx.fillText(String(b.count), bx + boxW / 2, y + 106);
  });
  ctx.textAlign = 'left';

  y += 164;

  // === Patients Section ===
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 30px ${FONT_STACK}`;
  ctx.fillText(`傷患即時清冊（共 ${incident.patients.length} 筆登錄／總計 ${triage.total} 名）`, PAD, y + 32);
  y += 56;

  if (incident.patients.length === 0) {
    drawRoundedRect(ctx, PAD, y, INNER_W, 82, 14);
    ctx.fillStyle = '#141921';
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 24px ${FONT_STACK}`;
    ctx.fillText('目前尚未登錄個別傷患資料', PAD + 28, y + 50);
    y += 108;
  } else {
    for (let idx = 0; idx < incident.patients.length; idx++) {
      const p = incident.patients[idx];
      const meta = TRIAGE_META[p.triageLevel];
      const photos = loadedPatientPhotos[p.id] ?? [];

      ctx.font = `500 24px ${FONT_STACK}`;
      const noteLines = p.statusNote.trim()
        ? wrapText(ctx, `狀況：${p.statusNote.trim()}`, INNER_W - 48)
        : [];
      const cardH =
        204 +
        (noteLines.length > 0 ? noteLines.length * 34 + 14 : 0) +
        (photos.length > 0 ? 206 : 0);

      drawRoundedRect(ctx, PAD, y, INNER_W, cardH, 16);
      ctx.fillStyle = '#141921';
      ctx.fill();

      // Left triage strip
      drawRoundedRect(ctx, PAD, y, 10, cardH, 5);
      ctx.fillStyle = meta.color;
      ctx.fill();

      // Header row: Badge + Name + Triage tag
      drawRoundedRect(ctx, PAD + 28, y + 20, 126, 40, 8);
      ctx.fillStyle = meta.bg;
      ctx.fill();
      ctx.fillStyle = meta.color;
      ctx.font = `700 22px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillText(meta.shortLabel, PAD + 28 + 63, y + 48);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 30px ${FONT_STACK}`;
      ctx.fillText(
        `#${idx + 1} ${p.name || '未詳姓名'}${p.triageTag ? `（卡號 ${p.triageTag}）` : ''}`,
        PAD + 170,
        y + 50
      );

      // Detail rows (full PII, unmasked per user spec)
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `500 24px ${FONT_STACK}`;
      ctx.fillText(`電話：${p.phone || '未填寫'}`, PAD + 28, y + 100);
      ctx.fillText(`身分證字號：${p.idNumber || '未填寫'}`, PAD + 480, y + 100);

      ctx.fillStyle = '#93C5FD';
      ctx.font = `700 25px ${FONT_STACK}`;
      ctx.fillText(
        `送往醫院：${p.hospital || '待分配'}${p.ambulanceUnit ? `　｜　車號：${p.ambulanceUnit}` : ''}`,
        PAD + 28,
        y + 142
      );

      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 20px ${FONT_STACK}`;
      ctx.fillText(`紀錄時間：${formatTimeShort(p.updatedAt)}`, PAD + 28, y + 178);

      let innerY = y + 200;

      if (noteLines.length > 0) {
        ctx.fillStyle = '#CBD5E1';
        ctx.font = `500 24px ${FONT_STACK}`;
        for (const line of noteLines) {
          ctx.fillText(line, PAD + 28, innerY + 24);
          innerY += 34;
        }
        innerY += 12;
      }

      if (photos.length > 0) {
        const photoGap = 14;
        const photoW = Math.min(290, (INNER_W - 56 - photoGap * (photos.length - 1)) / photos.length);
        const photoH = 184;
        photos.forEach((img, pi) => {
          drawCoverImage(ctx, img, PAD + 28 + pi * (photoW + photoGap), innerY, photoW, photoH, 12);
        });
      }

      y += cardH + 22;
    }
  }

  // === Timeline Section ===
  if (displayTimeline.length > 0) {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(`處置時間軸（已完成 ${timeline.length} 項）`, PAD, y + 32);
    y += 52;

    const tlH = displayTimeline.length * 46 + (timeline.length > 16 ? 56 : 28);
    drawRoundedRect(ctx, PAD, y, INNER_W, tlH, 16);
    ctx.fillStyle = '#141921';
    ctx.fill();

    let ty = y + 38;
    for (const item of displayTimeline) {
      ctx.fillStyle = '#38BDF8';
      ctx.font = `700 22px monospace`;
      ctx.fillText(formatTimeShort(item.checkedAt), PAD + 24, ty);

      ctx.fillStyle = '#F1F5F9';
      ctx.font = `600 23px ${FONT_STACK}`;
      const label = `${item.taskTitle}${item.note ? ` — ${item.note}` : ''}`;
      ctx.fillText(label.slice(0, 34), PAD + 160, ty);
      ty += 46;
    }
    if (timeline.length > 16) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 21px ${FONT_STACK}`;
      ctx.fillText(`…另有 ${timeline.length - 16} 項紀錄請見文字報告`, PAD + 24, ty);
    }
    y += tlH + 26;
  }

  // === Hot Wash Section ===
  if (hotWashLines.length > 0) {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText('災後重點回顧（Hot Wash）', PAD, y + 32);
    y += 52;

    const hwH = hotWashLines.length * 36 + 44;
    drawRoundedRect(ctx, PAD, y, INNER_W, hwH, 16);
    ctx.fillStyle = '#141921';
    ctx.fill();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 25px ${FONT_STACK}`;
    let hy = y + 40;
    for (const line of hotWashLines) {
      ctx.fillText(line, PAD + 24, hy);
      hy += 36;
    }
    y += hwH + 26;
  }

  // === Footer ===
  ctx.fillStyle = '#64748B';
  ctx.font = `500 20px ${FONT_STACK}`;
  ctx.fillText(
    `FieldSOP 離線出勤輔助系統產出｜產圖時間：${formatDateTime(new Date().toISOString())}`,
    PAD,
    canvas.height - 36
  );

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG 產出失敗'))),
      'image/png'
    );
  });

  return { blob, dataUrl };
}

export async function generateSinglePatientCardBlob(
  incident: IncidentRecord,
  patient: PatientRecord
): Promise<{ blob: Blob; dataUrl: string }> {
  const W = 1080;
  const PAD = 48;
  const INNER_W = W - PAD * 2;
  const meta = TRIAGE_META[patient.triageLevel];

  const photos: HTMLImageElement[] = [];
  for (const src of patient.photos.slice(0, 2)) {
    try {
      photos.push(await loadImage(src));
    } catch {
      // skip invalid image
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = photos.length > 0 ? 1160 : 720;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090C10';
  ctx.fillRect(0, 0, W, canvas.height);

  // Header
  drawRoundedRect(ctx, PAD, 40, INNER_W, 130, 18);
  ctx.fillStyle = meta.bg;
  ctx.fill();
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = meta.color;
  ctx.font = `800 32px ${FONT_STACK}`;
  ctx.fillText(`即時傷患通報｜${meta.label}`, PAD + 32, 92);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `500 24px ${FONT_STACK}`;
  ctx.fillText(`案件：${incident.title}（${incident.location}）`, PAD + 32, 140);

  // Info Card
  let y = 198;
  drawRoundedRect(ctx, PAD, y, INNER_W, 400, 18);
  ctx.fillStyle = '#141921';
  ctx.fill();

  const rows: Array<[string, string, string?]> = [
    ['傷患姓名', `${patient.name || '未詳姓名'}${patient.triageTag ? `（檢傷卡號：${patient.triageTag}）` : ''}`, '#FFFFFF'],
    ['聯絡電話', patient.phone || '未填寫', '#F1F5F9'],
    ['身分證號', patient.idNumber || '未填寫', '#F1F5F9'],
    ['送往醫院', `${patient.hospital || '待確認'}${patient.ambulanceUnit ? `（${patient.ambulanceUnit}）` : ''}`, '#60A5FA'],
    ['傷情處置', patient.statusNote || '無備註', '#E2E8F0'],
  ];

  let ry = y + 58;
  for (const [k, v, color] of rows) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(`${k}：`, PAD + 32, ry);

    ctx.fillStyle = color ?? '#FFFFFF';
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillText(v.slice(0, 28), PAD + 180, ry);
    ry += 72;
  }

  // Photos
  if (photos.length > 0) {
    y += 426;
    const gap = 20;
    const pw = (INNER_W - gap * (photos.length - 1)) / photos.length;
    const ph = 420;
    photos.forEach((img, i) => {
      drawCoverImage(ctx, img, PAD + i * (pw + gap), y, pw, ph, 16);
    });
  }

  ctx.fillStyle = '#64748B';
  ctx.font = `500 20px ${FONT_STACK}`;
  ctx.fillText(
    `FieldSOP 傷患即時回報｜${formatDateTime(new Date().toISOString())}`,
    PAD,
    canvas.height - 34
  );

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG 產出失敗'))),
      'image/png'
    );
  });
  return { blob, dataUrl };
}

export interface ShareOutcome {
  method: 'native-share' | 'download' | 'cancelled';
  message: string;
}

/**
 * Triggers one-tap OS native share sheet (LINE, etc.) with the generated PNG file.
 * Falls back cleanly to direct PNG download on desktop browsers without file share support.
 */
export async function shareReportImage(params: {
  blob: Blob;
  fileName: string;
  title: string;
  text: string;
}): Promise<ShareOutcome> {
  const file = new File([params.blob], params.fileName, { type: 'image/png' });

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const canShareFiles =
    Boolean(nav && typeof nav.share === 'function') &&
    (typeof nav?.canShare !== 'function' || nav.canShare({ files: [file] }));

  if (canShareFiles && nav) {
    try {
      await nav.share({
        files: [file],
        title: params.title,
        text: params.text,
      });
      return {
        method: 'native-share',
        message: '已開啟系統分享畫面，請選擇 LINE 群組傳送。',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { method: 'cancelled', message: '已取消分享' };
      }
      // Fall through to download if OS rejected file share
    }
  }

  // Fallback: direct PNG download
  const url = URL.createObjectURL(params.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    method: 'download',
    message: '已下載彙整圖片 PNG（手機 PWA 開啟時可直接喚起 LINE 分享畫面）。',
  };
}

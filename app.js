'use strict';
/* App IELTS 8.0 (Đợt 1). Chạy hoàn toàn trong máy:
   dữ liệu ở localStorage, bản ghi âm ở IndexedDB, không gửi gì lên mạng. */

const APP_VERSION = '1.4 (23/12/2026)';

/* ---------- tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const nz = (v, d) => (v === null || v === undefined) ? d : v; /* thay cho ?? để iPhone đời cũ chạy được */
const esc = s => String(nz(s, '')).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dmy = s => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const fmtB = b => (b === null || b === undefined || b === '' || isNaN(b)) ? '?' : Number(b).toFixed(1);
const mmss = sec => { const s = Math.abs(Math.round(sec)); return `${sec < -0.5 ? '+' : ''}${Math.floor(s / 60)}:${pad(s % 60)}`; };
const countWords = t => (String(t).trim().match(/\S+/g) || []).length;
const opts = (list, sel) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(nz(sel, '')) ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const BAND_OPTS = [9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5, 4.5, 4];
const bandOpts = (sel, blank) => opts([['', blank], ...BAND_OPTS.map(b => [b, fmtB(b)])], sel);
const elapsed = st => (st.acc || 0) + (st.start ? Date.now() - st.start : 0);

let toastT;
function toast(msg, ms = 2400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* thử cách cũ */ }
  const ta = document.createElement('textarea');
  ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove(); return ok;
}

/* ---------- lưu trữ ---------- */
const KEY = 'ielts8';
const blank = () => ({ v: 1, settings: { examDate: '2027-02-11', startDate: ymd(), voice: '', rate: 1, lastBackup: 0 }, tests: [], writings: [], speakings: [], drills: [], lparts: [], errors: [], drafts: {} });
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v) { const b = blank(); return Object.assign(b, d, { settings: Object.assign(b.settings, d.settings || {}), drafts: d.drafts || {} }); }
  } catch (e) { /* dữ liệu hỏng thì làm mới */ }
  return blank();
}
let DB = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { toast('Không lưu được, bộ nhớ có thể đã đầy'); } }
let saveT; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 400); }
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

const AudioDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('ielts8-audio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('clips');
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('clips', mode); const st = t.objectStore('clips');
      const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
    });
  },
  async put(id, blob) { const buf = await blob.arrayBuffer(); return this.tx('readwrite', st => st.put({ buf, type: blob.type }, id)); },
  async get(id) { const v = await this.tx('readonly', st => st.get(id)); return v ? new Blob([v.buf], { type: v.type }) : null; },
  del(id) { return this.tx('readwrite', st => st.delete(id)); }
};

/* ---------- điểm ---------- */
function rawToBand(type, raw) { for (const [min, b] of (type === 'R' ? BAND_R : BAND_L)) if (raw >= min) return b; return 0; }
function overall(a) { return Math.floor(avg(a) * 2 + 0.5) / 2; }
const safeOf = b => Math.max(0, b - 0.5);
const byTs = (a, b) => a.ts - b.ts;

function skillNow() {
  const last3 = arr => arr.slice().sort(byTs).slice(-3);
  const L = last3(DB.tests.filter(t => t.type === 'L'));
  const R = last3(DB.tests.filter(t => t.type === 'R'));
  const w1 = last3(DB.writings.filter(w => w.task === 1 && w.ai != null));
  const w2 = last3(DB.writings.filter(w => w.task === 2 && w.ai != null));
  const S = last3(DB.speakings.filter(s => s.ai != null));
  const a1 = w1.length ? avg(w1.map(x => safeOf(x.ai))) : null;
  const a2 = w2.length ? avg(w2.map(x => safeOf(x.ai))) : null;
  let w = null;
  if (a1 !== null && a2 !== null) w = (a1 + 2 * a2) / 3; else w = a2 !== null ? a2 : a1;
  return {
    L: L.length ? Math.round(avg(L.map(x => x.band)) * 2) / 2 : null,
    R: R.length ? Math.round(avg(R.map(x => x.band)) * 2) / 2 : null,
    W: w === null ? null : Math.floor(w * 2 + 1e-9) / 2,
    S: S.length ? Math.floor(avg(S.map(x => safeOf(x.ai))) * 2 + 1e-9) / 2 : null,
    n: { L: L.length, R: R.length, W: w1.length + w2.length, S: S.length }
  };
}

/* ---------- biểu đồ Task 1 ---------- */
const COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2'];
function niceMax(v) { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
const num = v => String(Math.round(v * 100) / 100);
const legend = names => `<div class="legend">${names.map((n, i) => `<span><i style="background:${COLORS[i % COLORS.length]}"></i>${esc(n)}</span>`).join('')}</div>`;
function axes(L, T, iw, ih, max) {
  let s = '';
  for (let k = 0; k <= 5; k++) {
    const y = T + ih - ih * k / 5;
    s += `<line class="ax" x1="${L}" x2="${L + iw}" y1="${y}" y2="${y}"/><text class="tx" x="${L - 4}" y="${y + 3}" text-anchor="end">${num(max * k / 5)}</text>`;
  }
  return s;
}
function xLabel(x, y, text) {
  const w = String(text).split(' ');
  if (text.length <= 11 || w.length < 2) return `<text class="tx" x="${x}" y="${y}" text-anchor="middle">${esc(text)}</text>`;
  const h = Math.ceil(w.length / 2);
  return `<text class="tx" x="${x}" y="${y - 5}" text-anchor="middle"><tspan x="${x}">${esc(w.slice(0, h).join(' '))}</tspan><tspan x="${x}" dy="11">${esc(w.slice(h).join(' '))}</tspan></text>`;
}
function chartLine(c) {
  const W = 340, H = 220, L = 34, R = 10, T = 10, B = 26, iw = W - L - R, ih = H - T - B;
  const max = niceMax(Math.max(...c.series.flatMap(s => s.values)));
  const n = c.x.length, X = i => L + 10 + i * (iw - 20) / (n - 1), Y = v => T + ih - v / max * ih;
  let s = axes(L, T, iw, ih, max);
  c.x.forEach((x, i) => { s += `<text class="tx" x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(x)}</text>`; });
  c.series.forEach((se, k) => {
    s += `<polyline fill="none" stroke="${COLORS[k]}" stroke-width="2.2" points="${se.values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
    se.values.forEach((v, i) => { s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="2.8" fill="${COLORS[k]}"/>`; });
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${s}</svg><div class="tiny muted">Đơn vị: ${esc(c.unit)}</div>${legend(c.series.map(x => x.name))}`;
}
function chartBar(c) {
  const W = 340, H = 226, L = 34, R = 6, T = 10, B = 32, iw = W - L - R, ih = H - T - B;
  const max = niceMax(Math.max(...c.series.flatMap(s => s.values)));
  const n = c.x.length, ns = c.series.length, gw = iw / n, bw = gw * 0.78 / ns;
  let s = axes(L, T, iw, ih, max);
  c.x.forEach((x, i) => {
    const gx = L + i * gw + gw * 0.11;
    c.series.forEach((se, k) => { const h = se.values[i] / max * ih; s += `<rect x="${(gx + k * bw).toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${(bw - 1.5).toFixed(1)}" height="${h.toFixed(1)}" fill="${COLORS[k]}" rx="1.5"/>`; });
    s += xLabel((L + i * gw + gw / 2).toFixed(1), H - 12, x);
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${s}</svg><div class="tiny muted">Đơn vị: ${esc(c.unit)}</div>${legend(c.series.map(x => x.name))}`;
}
function chartPie(c) {
  const pies = c.pies.map(p => {
    const tot = p.values.reduce((a, b) => a + b, 0), r = 70, cx = 80, cy = 80; let a0 = -Math.PI / 2, s = '';
    p.values.forEach((v, i) => {
      const a1 = a0 + v / tot * 2 * Math.PI, large = a1 - a0 > Math.PI ? 1 : 0;
      s += `<path d="M${cx},${cy} L${(cx + r * Math.cos(a0)).toFixed(2)},${(cy + r * Math.sin(a0)).toFixed(2)} A${r},${r} 0 ${large} 1 ${(cx + r * Math.cos(a1)).toFixed(2)},${(cy + r * Math.sin(a1)).toFixed(2)} Z" fill="${COLORS[i]}" style="stroke:var(--card);stroke-width:1.5"/>`;
      if (v / tot >= 0.06) { const am = (a0 + a1) / 2; s += `<text x="${(cx + r * 0.62 * Math.cos(am)).toFixed(1)}" y="${(cy + r * 0.62 * Math.sin(am) + 4).toFixed(1)}" fill="#fff" font-size="11" font-weight="700" text-anchor="middle">${v}%</text>`; }
      a0 = a1;
    });
    return `<figure style="margin:0;text-align:center"><svg class="chart" viewBox="0 0 160 160" style="max-width:190px;margin:0 auto">${s}</svg><figcaption class="small"><b>${esc(p.name)}</b></figcaption></figure>`;
  });
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${pies.join('')}</div>${legend(c.labels)}`;
}
function renderChart(c) {
  if (!c) return '';
  if (c.type === 'line') return chartLine(c);
  if (c.type === 'bar') return chartBar(c);
  if (c.type === 'pie') return chartPie(c);
  if (c.type === 'table') return `<div style="overflow-x:auto"><table class="data"><tr>${c.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${c.rows.map(r => `<tr>${r.map(v => `<td>${esc(typeof v === 'number' ? v.toFixed(1) : v)}</td>`).join('')}</tr>`).join('')}</table></div><div class="tiny muted">Đơn vị: ${esc(c.unit)}</div>`;
  if (c.type === 'process') return `<div class="steps">${c.steps.map((s, i) => `<div>${esc(s)}</div>${i < c.steps.length - 1 ? '<div class="down">↓</div>' : ''}`).join('')}${c.cycle ? '<div class="down">↺ quay lại bước 1</div>' : ''}</div>`;
  if (c.type === 'map') return `<div class="mapwrap">${c.maps.map(m => `<figure>${m.svg.replace('<svg ', '<svg class="chart" ')}<figcaption>${esc(m.name)}</figcaption></figure>`).join('')}</div>`;
  return '';
}
function chartToText(c) {
  if (!c) return '';
  if (c.type === 'line' || c.type === 'bar') return `Unit: ${c.unit}\n` + [`Series | ${c.x.join(' | ')}`, ...c.series.map(s => `${s.name} | ${s.values.join(' | ')}`)].join('\n');
  if (c.type === 'pie') return `Unit: ${c.unit}\n` + c.pies.map(p => `${p.name}: ` + c.labels.map((l, i) => `${l} ${p.values[i]}%`).join(', ')).join('\n');
  if (c.type === 'table') return `Unit: ${c.unit}\n` + [c.head.join(' | '), ...c.rows.map(r => r.join(' | '))].join('\n');
  if (c.type === 'process') return c.steps.map((s, i) => `${i + 1}. ${s}`).join('\n') + (c.cycle ? '\n(The process is a cycle: after the last stage it starts again.)' : '');
  if (c.type === 'map') return c.facts;
  return '';
}

/* ---------- giọng đọc (máy tự đọc, không cần mạng) ---------- */
let VOICES = [];
function loadVoices() { VOICES = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter(v => /^en([-_]|$)/i.test(v.lang)); }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function pickVoice() {
  const want = DB.settings.voice;
  return VOICES.find(v => v.voiceURI === want) || VOICES.find(v => /en[-_]GB/i.test(v.lang) && v.localService) || VOICES.find(v => /en[-_]GB/i.test(v.lang)) || VOICES[0] || null;
}
/* iPhone: công tắc im lặng tắt luôn giọng đọc của app web. Xin chế độ "playback"
   (iOS mới cho phép phát tiếng dù đang im lặng) + phát 1 đoạn âm câm để mở loa. */
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let audioUnlocked = false, CUR_UTT = null;
/* 'playback' thì iPhone CHẶN micro, nên trước khi ghi âm phải đổi sang 'play-and-record',
   thả micro xong mới trả về 'playback'. Đừng đặt thẳng audioSession.type ở chỗ khác. */
function setAudioMode(mode) { try { if (navigator.audioSession) navigator.audioSession.type = mode; } catch (e) { /* máy cũ không có */ } }
function unlockAudio() {
  if (!Rec.busy && !(Rec.stream && Rec.stream.active)) setAudioMode('playback');
  if (audioUnlocked) return; audioUnlocked = true;
  try { const a = new Audio(SILENT_WAV); a.play().catch(() => {}); } catch (e) { /* bỏ qua */ }
}
/* Gọi speak() ngay trong lúc bấm nút (iPhone đòi vậy). onstatus nhận: 'start' | 'end' | 'silent' | 'error:...' */
function speak(text, onend, onstatus) {
  const st = s => { if (onstatus) onstatus(s); };
  if (!('speechSynthesis' in window)) { toast('Máy này không có giọng đọc'); st('error:none'); return; }
  unlockAudio();
  const ss = speechSynthesis;
  if (ss.speaking || ss.pending) ss.cancel(); /* hủy rồi đọc liền dễ bị iPhone nuốt câu, nên chỉ hủy khi đang đọc */
  if (!VOICES.length) loadVoices();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
  u.rate = Number(DB.settings.rate) || 1; u.volume = 1;
  let started = false;
  u.onstart = () => { started = true; st('start'); };
  u.onend = () => { st('end'); if (onend) onend(); };
  u.onerror = e => { started = true; st('error:' + (e && e.error || '')); };
  CUR_UTT = u; /* giữ tham chiếu, kẻo trình duyệt dọn mất giữa chừng */
  ss.resume(); ss.speak(u);
  setTimeout(() => { if (!started) st('silent'); }, 3000);
}
const SOUND_HINT = 'Không nghe tiếng thì: (1) tắt chế độ Im lặng: gạt công tắc bên hông iPhone cho hết thấy màu cam (máy đời mới không có công tắc thì vuốt mở Trung tâm điều khiển, tắt biểu tượng chuông gạch chéo), (2) bấm nút tăng âm lượng, (3) bấm lại ▶.';
function soundStatus(box, s) {
  if (!box) return;
  if (s === 'start') box.innerHTML = '<span class="ok">Đang đọc...</span> <span class="muted">' + SOUND_HINT + '</span>';
  else if (s === 'end') box.innerHTML = '<span class="muted">Đọc xong. ' + SOUND_HINT + '</span>';
  else if (s === 'silent') box.innerHTML = `<span class="bad">Máy chưa phát được tiếng.</span> ${SOUND_HINT} Vẫn không được thì vào Cài đặt (⚙︎), bấm Thử tiếng, chụp màn hình gửi anh.`;
  else if (s.startsWith('error')) box.innerHTML = `<span class="bad">Lỗi giọng đọc (${esc(s.slice(6) || 'không rõ')}).</span> ${SOUND_HINT}`;
}

/* ---------- định tuyến ---------- */
let cleanup = [];
const onLeave = f => cleanup.push(f);
const ROUTES = {
  home: { tab: 'home', title: 'IELTS 8.0', fn: vHome },
  listen: { tab: 'listen', title: 'Nghe', fn: vListen },
  read: { tab: 'read', title: 'Đọc', fn: vRead },
  write: { tab: 'write', title: 'Viết', fn: vWrite },
  speak: { tab: 'speak', title: 'Nói', fn: vSpeak },
  sheet: { tab: a => a === 'R' ? 'read' : 'listen', back: a => a === 'R' ? 'read' : 'listen', title: a => a === 'R' ? 'Nhập điểm đề Đọc' : 'Nhập điểm đề Nghe', fn: vSheet },
  drill: { tab: 'listen', back: 'listen', title: 'Bẫy chính tả Nghe', fn: vDrill },
  rtest: { tab: 'read', back: 'read', title: 'Làm đề Đọc', fn: vRTest },
  ltest: { tab: 'listen', back: 'listen', title: 'Làm đề Nghe', fn: vLTest },
  writer: { tab: 'write', back: 'write', title: 'Viết bài', fn: vWriter },
  essay: { tab: 'write', back: 'write', title: 'Bài đã viết', fn: vEssay },
  speaker: { tab: 'speak', back: 'speak', title: 'Luyện nói', fn: vSpeaker },
  talk: { tab: 'speak', back: 'speak', title: 'Buổi nói đã lưu', fn: vTalk },
  errors: { tab: 'home', back: 'home', title: 'Sổ lỗi', fn: vErrors },
  review: { tab: 'home', back: 'errors', title: 'Ôn lỗi', fn: vReview },
  settings: { tab: 'home', back: 'home', title: 'Cài đặt', fn: vSettings }
};
let BACK = 'home';
function route() {
  cleanup.forEach(f => { try { f(); } catch (e) { /* bỏ qua */ } }); cleanup = [];
  const [name, ...rest] = (location.hash.slice(1) || 'home').split('/');
  const arg = decodeURIComponent(rest.join('/'));
  const r = ROUTES[name] || ROUTES.home;
  const val = x => typeof x === 'function' ? x(arg) : x;
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === val(r.tab)));
  $('#title').textContent = val(r.title);
  BACK = val(r.back) || '';
  $('#back').hidden = !BACK;
  const app = $('#app'); app.innerHTML = ''; app.onclick = null; app.oninput = null; app.onchange = null;
  r.fn(app, arg);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
$('#back').onclick = () => { location.hash = '#' + BACK; };
$('#gear').onclick = () => { location.hash = '#settings'; };

/* ---------- TỔNG QUAN ---------- */
function weekPlan() {
  const start = DB.settings.startDate || ymd();
  const no = Math.floor(Math.max(0, daysBetween(start, ymd())) / 7) + 1;
  const ws = parseYmd(start); ws.setDate(ws.getDate() + (no - 1) * 7); const from = ymd(ws);
  const wk = arr => arr.filter(x => x.date >= from).length;
  const c = {
    L: wk(DB.tests.filter(t => t.type === 'L')), R: wk(DB.tests.filter(t => t.type === 'R')),
    W1: wk(DB.writings.filter(w => w.task === 1)), W2: wk(DB.writings.filter(w => w.task === 2)),
    S: wk(DB.speakings), SF: wk(DB.speakings.filter(x => x.mode === 'full')), D: wk(DB.drills)
  };
  const ever = {
    L: DB.tests.some(t => t.type === 'L'), R: DB.tests.some(t => t.type === 'R'),
    W1: DB.writings.some(w => w.task === 1), W2: DB.writings.some(w => w.task === 2),
    SF: DB.speakings.some(x => x.mode === 'full')
  };
  const entryDone = Object.values(ever).every(Boolean);
  /* có ngày thi thì chia giai đoạn theo ngày thi: 6 tuần cuối thi thử, 7 ngày cuối giữ sức */
  const ex = DB.settings.examDate, left = ex ? daysBetween(ymd(), ex) : null, hasEx = left !== null && left >= 0;
  let phase, items, tip = '';
  if (no === 1 || !entryDone) {
    phase = 'Bài đo đầu vào';
    items = [['Làm 1 đề Nghe 40 câu, rồi nhập điểm', +ever.L, 1, '#listen'], ['Làm 1 đề Đọc (60 phút)', +ever.R, 1, '#read'],
      ['Viết 1 bài Task 1 (20 phút)', +ever.W1, 1, '#write'], ['Viết 1 bài Task 2 (40 phút)', +ever.W2, 1, '#write'], ['Nói thử đủ 3 phần', +ever.SF, 1, '#speaker/full']];
  } else if (hasEx && left <= 7) {
    phase = 'Tuần thi: giữ sức';
    items = [['Đề Nghe hoặc Đọc (làm nhẹ tay)', c.L + c.R, 1, '#listen'], ['Bài Task 2', c.W2, 1, '#write'], ['Buổi luyện nói', c.S, 1, '#speak']];
    tip = 'Tuần cuối không học thêm cái mới. Ôn sổ lỗi, ngủ đủ, tập đúng giờ thi.';
  } else if (hasEx ? left > 42 : no <= 5) {
    phase = 'Sửa kỹ năng yếu nhất';
    items = [['Bài Task 2', c.W2, 3, '#write'], ['Bài Task 1', c.W1, 1, '#write'], ['Buổi luyện nói', c.S, 3, '#speak'],
      ['Lượt bẫy chính tả', c.D, 2, '#drill'], ['Đề Nghe hoặc Đọc', c.L + c.R, 2, '#listen']];
  } else {
    phase = 'Thi thử mỗi tuần';
    items = [['Đề Nghe', c.L, 1, '#listen'], ['Đề Đọc', c.R, 1, '#read'], ['Bài Task 1', c.W1, 1, '#write'], ['Bài Task 2', c.W2, 2, '#write'],
      ['Nói đủ 3 phần', c.SF, 1, '#speaker/full'], ['Lượt bẫy chính tả', c.D, 1, '#drill']];
  }
  return { no, phase, items, entryDone, tip };
}

const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const TET = ['2027-02-06', '2028-01-26']; /* mùng 1 Tết dương lịch */
function examMilestones(ex) {
  const today = ymd(), mock = addDays(ex, -42), last = addDays(ex, -7), li = [];
  if (mock > today) li.push(`Tới ${dmy(addDays(mock, -1))}: đo đầu vào xong thì dồn sức vào kỹ năng thấp nhất.`);
  if (last > today) li.push(`Từ ${dmy(mock > today ? mock : today)}: mỗi tuần thi thử đủ 4 kỹ năng.`);
  li.push(`Từ ${dmy(last > today ? last : today)}: tuần thi, ôn nhẹ, giữ sức.`);
  const tet = TET.find(t => Math.abs(daysBetween(t, ex)) <= 10);
  return { li, tet: tet ? `Ngày thi sát Tết (mùng 1 là ${dmy(tet)}). Tuần Tết gần như không luyện được, nên coi lần thi thử cuối là trước ${dmy(addDays(tet, -3))}.` : '' };
}

function topKinds() {
  const c = {};
  const add = (k, n = 1) => { c[k] = (c[k] || 0) + n; };
  DB.errors.forEach(e => add(`${SKILL_NAME[e.skill]}: ${e.kind}`));
  DB.tests.forEach(t => (t.wrongs || []).forEach(w => { if (w.kind) add(`${SKILL_NAME[t.type]}: ${w.kind}`); }));
  DB.drills.forEach(d => Object.entries(d.wrongKinds || {}).forEach(([k, n]) => add(`Nghe: ${k}`, n)));
  (DB.lparts || []).forEach(d => Object.entries(d.wrongKinds || {}).forEach(([k, n]) => add(`Nghe: ${k}`, n)));
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4);
}

function gapTip(now) {
  const low = ['L', 'R', 'W', 'S'].filter(k => now[k] !== null).sort((a, b) => now[a] - now[b])[0];
  return `Kỹ năng thấp nhất lúc này: <b>${SKILL_NAME[low]} ${fmtB(now[low])}</b>. Người giỏi tiếng Anh thường kéo Nghe, Đọc lên 8.5 đến 9.0 dễ hơn Viết, Nói, nên đó là chỗ bù điểm rẻ nhất.`;
}

function calcCard(now) {
  return `<div class="card"><h2>Máy tính 7.75</h2>
  <p class="small muted">Trung bình 4 kỹ năng từ 7.75 là được làm tròn lên 8.0. Chọn thử điểm từng kỹ năng:</p>
  <div class="grid4">${['L', 'R', 'W', 'S'].map(k => `<div><label>${SKILL_NAME[k]}</label><select data-calc="${k}">${opts(BAND_OPTS.map(b => [b, fmtB(b)]), nz(now[k], (k === 'L' || k === 'R' ? 8.5 : 7)))}</select></div>`).join('')}</div>
  <div id="calcOut" class="res"></div></div>`;
}
function bindCalc(root) {
  const run = () => {
    const a = ['L', 'R', 'W', 'S'].map(k => +$(`[data-calc="${k}"]`, root).value);
    const sum = a.reduce((x, y) => x + y, 0), ov = overall(a), out = $('#calcOut', root);
    out.className = 'res ' + (ov >= 8 ? 'ok' : 'bad');
    out.innerHTML = `Trung bình <b>${num(sum / 4)}</b> → làm tròn <b>${fmtB(ov)}</b>. ` + (ov >= 8 ? 'Đạt 8.0.' : `Tổng đang ${sum}, cần 31, còn thiếu ${sum < 31 ? num(31 - sum) : 0}.`);
  };
  $$('[data-calc]', root).forEach(s => { s.onchange = run; }); run();
}

function vHome(el) {
  const now = skillNow(), s = DB.settings, wp = weekPlan();
  const has = ['L', 'R', 'W', 'S'].every(k => now[k] !== null);
  const tiles = ['L', 'R', 'W', 'S'].map(k => `<div class="tile"><small>${SKILL_NAME[k]}</small><b>${now[k] === null ? '<span class="muted small">chưa</span>' : fmtB(now[k])}</b><small>${now.n[k]} lần</small></div>`).join('');
  let verdict;
  if (has) {
    const sum = now.L + now.R + now.W + now.S, ov = overall([now.L, now.R, now.W, now.S]);
    verdict = `<div class="row between" style="margin-top:10px"><span>Dự đoán điểm tổng</span><span class="big ${ov >= 8 ? 'ok' : ''}">${fmtB(ov)}</span></div>` +
      (sum >= 31 ? `<div class="note green">Đủ 8.0 theo điểm an toàn. Giữ được 2 đến 3 lần thi thử liên tiếp như vầy thì đăng ký thi.</div>`
        : `<div class="note">Tổng 4 kỹ năng đang <b>${sum}</b>, cần từ <b>31</b> (trung bình 7.75) mới làm tròn lên 8.0, còn thiếu <b>${num(31 - sum)}</b>. ${gapTip(now)}</div>`);
  } else verdict = `<div class="note blue" style="margin-top:10px">Chưa đủ điểm 4 kỹ năng. Làm xong bài đo đầu vào ở mục Tuần 1 bên dưới là app tự tính.</div>`;

  let exam;
  if (s.examDate) { const d = daysBetween(ymd(), s.examDate); exam = d >= 0 ? `Còn <b>${d}</b> ngày (khoảng ${Math.round(d / 7)} tuần) tới ngày thi ${dmy(s.examDate)}.` : `Ngày thi ${dmy(s.examDate)} đã qua. <a href="#settings">Đặt ngày mới</a>.`; }
  else exam = `Chưa đặt ngày thi. <a href="#settings">Đặt ngày</a> khi chị đăng ký xong.`;
  const ms = s.examDate && daysBetween(ymd(), s.examDate) >= 0 ? examMilestones(s.examDate) : null;

  const unlearned = DB.errors.filter(e => !e.learned).length, tk = topKinds();
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const hasData = DB.tests.length + DB.writings.length + DB.speakings.length + DB.errors.length > 0;
  const backupDays = s.lastBackup ? Math.floor((Date.now() - s.lastBackup) / 86400000) : null;
  const doneN = wp.items.filter(i => i[1] >= i[2]).length;

  el.innerHTML = `
  ${!standalone ? `<div class="note blue small" style="margin-bottom:14px">Để cài app lên iPhone: mở trang này bằng Safari, bấm nút Chia sẻ (ô vuông có mũi tên lên), chọn <b>Thêm vào MH chính</b>. Cài rồi thì chạy được cả khi không có mạng.</div>` : ''}
  <div class="card">
    <div class="row between"><h2 style="margin:0">Điểm hiện tại</h2><span class="chip">Mục tiêu 8.0</span></div>
    <p class="tiny muted">Trung bình 3 lần gần nhất. Viết và Nói đã trừ 0.5 (điểm an toàn).</p>
    <div class="grid4">${tiles}</div>${verdict}
    <p class="small" style="margin-top:10px">${exam}</p>
  </div>
  <div class="card">
    <div class="row between"><h2 style="margin:0">Tuần ${wp.no}: ${wp.phase}</h2><span class="chip ${doneN === wp.items.length ? 'ok' : ''}">${doneN}/${wp.items.length}</span></div>
    ${wp.no > 1 && !wp.entryDone ? '<p class="small warn">Bài đo đầu vào chưa xong, làm cho đủ trước rồi mới qua giai đoạn sau.</p>' : ''}
    ${wp.tip ? `<p class="small">${esc(wp.tip)}</p>` : ''}
    ${ms && ms.tet ? `<p class="small warn">${ms.tet}</p>` : ''}
    <div>${wp.items.map(([label, n, t, href]) => `<a class="item" href="${href}"><span>${n >= t ? '✅' : '⬜'}</span><div class="grow t">${esc(label)}</div><span class="small muted">${Math.min(n, t)}/${t}</span><span class="arrow">›</span></a>`).join('')}</div>
    <details style="margin-top:6px"><summary>Lộ trình cả đợt</summary><ul class="tips">
      <li>Điểm thi cũ có thể khác nhiều so với bây giờ. Bài đo tuần 1 sẽ cho biết chị đang đứng ở đâu.</li>
      <li>Đo ra từ 7.5 trở lên: ước chừng 6 đến 8 tuần. Đo ra quanh 7.0: ước chừng 10 đến 12 tuần, Viết thường là chỗ tốn công nhất.</li>
      ${ms ? ms.li.map(x => `<li>${x}</li>`).join('') + '<li>Tới mốc thi thử mà điểm an toàn còn xa 8.0 thì nên dời ngày thi, đừng đi thi cho có.</li>'
        : '<li>Tuần 2 đến 5: dồn sức vào kỹ năng thấp nhất. Từ tuần 6: mỗi tuần thi thử đủ 4 kỹ năng.</li><li>Đăng ký thi khi 2 đến 3 lần thi thử liên tiếp đạt 8.0 theo điểm an toàn.</li>'}
      <li>Thi trên máy có thể thi lại riêng 1 kỹ năng (One Skill Retake) nếu chỉ hụt đúng 1 kỹ năng.</li>
    </ul></details>
  </div>
  ${calcCard(now)}
  <div class="card">
    <div class="row between"><h2 style="margin:0">Sổ lỗi</h2><span class="chip ${unlearned ? 'warn' : ''}">${unlearned} lỗi chưa thuộc</span></div>
    ${tk.length ? `<p class="small muted" style="margin-top:8px">Hay mất điểm nhất:</p><ul class="tips">${tk.map(([k, n]) => `<li>${esc(k)} <span class="muted">(${n} lần)</span></li>`).join('')}</ul>` : '<p class="small muted">Chấm đề, luyện bẫy chính tả hay ghi lỗi tay, app sẽ gom lại xem chị hay sai dạng nào.</p>'}
    <div class="row"><a class="btn soft grow" href="#errors">Mở sổ lỗi</a>${unlearned ? '<a class="btn primary grow" href="#review">Ôn nhanh</a>' : ''}</div>
  </div>
  ${hasData && (backupDays === null || backupDays >= 7) ? `<div class="note small">Dữ liệu chỉ nằm trong máy này. ${backupDays === null ? 'Chưa sao lưu lần nào.' : `Đã ${backupDays} ngày chưa sao lưu.`} <a href="#settings">Sao lưu</a></div>` : ''}
  <div class="card"><h2>Lấy đề ở đâu</h2><ul class="tips">
    <li>Sách <b>Cambridge IELTS Academic</b> (các cuốn số lớn sát đề hiện nay hơn). Làm đề trong sách, chấm ở mục Nghe, Đọc.</li>
    <li>Bài <b>làm quen thi trên máy</b> miễn phí của British Council: giao diện giống hệt ngày thi.</li>
  </ul><a class="btn soft block" href="${LINKS.familiar}" target="_blank" rel="noopener">Mở bài làm quen (cần mạng)</a></div>`;
  bindCalc(el);
}

/* ---------- NGHE ---------- */
function testHistory(type) {
  const list = DB.tests.filter(t => t.type === type).sort((a, b) => b.ts - a.ts);
  if (!list.length) return '';
  return `<h3>Đã chấm</h3><div>${list.slice(0, 10).map(t => `<div class="item"><div class="grow"><div class="t">${esc(t.source || 'Đề không tên')}</div><div class="s">${dmy(t.date)} · đúng ${t.raw}/40${t.minutes ? ` · ${t.minutes} phút` : ''}${t.wrongs && t.wrongs.length ? ` · sai câu ${t.wrongs.map(w => w.q).join(', ')}` : ''}</div></div><span class="chip ${t.band >= 8 ? 'ok' : ''}">${fmtB(t.band)}</span><button class="btn sm danger" data-del-test="${t.id}" aria-label="Xóa">✕</button></div>`).join('')}</div>`;
}
function bindTestDelete(el) {
  el.onclick = e => {
    const b = e.target.closest('[data-del-test]');
    if (b && confirm('Xóa kết quả này?')) { DB.tests = DB.tests.filter(t => t.id !== b.dataset.delTest); save(); route(); }
  };
}

/* Đề Nghe, Đọc thật có bản quyền nên app không chép vào. Chỉ chỗ lấy đề miễn phí chính chủ. */
function testSources(type) {
  const L = type === 'L';
  const link = (href, text) => `<a class="btn soft block" style="margin-top:8px" href="${href}" target="_blank" rel="noopener">${text}</a>`;
  return `<div class="card" style="border:2px solid var(--brand)"><h2>Đề ${L ? 'Nghe' : 'Đọc'} để làm</h2>
    <p class="small">Đề thật có bản quyền nên app không chép vào được. Chị làm đề miễn phí của chính bên ra đề (cần mạng) hoặc trong sách Cambridge, xong quay lại đây bấm <b>Nhập điểm đề ${L ? 'Nghe' : 'Đọc'}</b> để lưu lại.</p>
    ${L ? link(LINKS.bcListening, '🎧 Đề Nghe miễn phí có tiếng (British Council)') : link(LINKS.bcReading, '📖 Bài Đọc mẫu miễn phí (British Council)')}
    ${link(LINKS.familiar, '💻 Bài thi thử trên máy, đủ 4 kỹ năng (British Council)')}
    ${link(LINKS.ieltsSample, '📝 Câu hỏi mẫu thi trên máy (ielts.org)')}
    <p class="tiny muted" style="margin-top:8px">Sách: Cambridge IELTS Academic (số càng lớn càng sát đề mới), có đĩa tiếng và đáp án.</p></div>`;
}

function vListen(el) {
  const last = DB.drills.slice().sort((a, b) => b.ts - a.ts)[0];
  el.innerHTML = `
  ${ownListenCard()}
  ${testSources('L')}
  <div class="card"><h2>Bẫy chính tả</h2>
    <p class="small">Máy đọc giọng Anh: tên đánh vần, số điện thoại, ngày tháng, giá tiền, mã bưu chính, giờ, và câu người nói đổi ý. Chị gõ lại, sai một chữ là mất câu như thi thật.</p>
    <a class="btn primary block" href="#drill">Luyện 10 câu</a>
    ${last ? `<p class="small muted">Lượt gần nhất: đúng ${last.correct}/${last.total} (${dmy(last.date)}). Đã luyện ${DB.drills.length} lượt.</p>` : ''}
  </div>
  <div class="card"><h2>Nhập điểm đề Nghe thật</h2>
    <p class="small">Làm đề trong sách Cambridge hoặc bài thi thử, xong bấm câu sai vào đây. App đổi ra band và ghi lại dạng câu hay sai.</p>
    <a class="btn primary block" href="#sheet/L">Nhập điểm đề Nghe</a>${testHistory('L')}
  </div>
  <div class="card"><h2>Thi trên máy: lưu ý phần Nghe</h2><ul class="tips">
    <li>Không có 10 phút chép đáp án như thi giấy. Gõ thẳng vào máy, hết bài chỉ còn <b>2 phút</b> để soát.</li>
    <li>Sai chính tả là mất câu: tên riêng, tên đường, tên tháng, thứ (February, Wednesday).</li>
    <li>Đọc kỹ giới hạn chữ, ví dụ ONE WORD AND/OR A NUMBER. Dư một chữ cũng sai.</li>
    <li>Người nói hay đổi ý ("sorry, I mean..."). Đáp án thường là cái nói sau.</li>
    <li>Danh từ số nhiều mà thiếu "s" là sai.</li>
    <li>Viết hoa hay viết thường đều được, chính tả phải đúng.</li>
  </ul></div>`;
  bindTestDelete(el);
}

/* ---------- ĐỌC ---------- */
function vRead(el) {
  el.innerHTML = `
  ${ownReadCard()}
  ${testSources('R')}
  <div class="card"><h2>Nhập điểm đề Đọc thật</h2>
    <p class="small">Có đồng hồ 60 phút và nhắc nhịp từng bài. Làm đề xong bấm câu sai vào, app đổi ra band Academic.</p>
    <a class="btn primary block" href="#sheet/R">Nhập điểm đề Đọc</a>${testHistory('R')}
  </div>
  <div class="card"><h2>True / False / Not Given</h2><ul class="tips">
    <li><b>TRUE</b>: bài nói đúng ý đó, thường bằng từ đồng nghĩa.</li>
    <li><b>FALSE</b>: bài nói <b>ngược</b> lại.</li>
    <li><b>NOT GIVEN</b>: bài không nói tới, hoặc chỉ nói một nửa. Người hiểu biết rộng hay mất điểm ở đây vì tự suy thêm. Chỉ tin chữ trong bài.</li>
    <li>Soi từ chốt: all / some / most, always / usually, only, first, increase / decrease, cause / linked to.</li>
    <li><b>Yes / No / Not Given</b> giống vậy, nhưng hỏi <b>quan điểm</b> tác giả chứ không hỏi dữ kiện.</li>
    <li>Câu hỏi TFNG đi theo thứ tự bài. Matching headings thì không.</li>
  </ul></div>
  <div class="card"><h2>Thi trên máy: lưu ý phần Đọc</h2><ul class="tips">
    <li>60 phút gồm cả gõ đáp án, không có thời gian cộng thêm.</li>
    <li>Nhịp gợi ý: bài 1 khoảng 17 đến 20 phút, bài 2 xong trước phút 40, bài 3 chừa 2 đến 3 phút cuối để soát.</li>
    <li>Màn hình thi cho tô sáng và ghi chú. Làm bài làm quen trên máy một lần cho quen tay.</li>
    <li>Kẹt một câu quá 90 giây thì đoán, đánh dấu, đi tiếp.</li>
  </ul></div>`;
  bindTestDelete(el);
}

/* ---------- CHẤM ĐỀ (40 câu) ---------- */
function vSheet(el, type) {
  type = type === 'R' ? 'R' : 'L';
  const key = 'sheet' + type;
  const st = DB.drafts[key] || (DB.drafts[key] = { wrong: [], kinds: {}, mode: 'grid', source: '', raw: '', acc: 0, start: 0 });
  const secs = type === 'L' ? [[1, 10, 'Part 1'], [11, 20, 'Part 2'], [21, 30, 'Part 3'], [31, 40, 'Part 4']] : [[1, 13, 'Passage 1'], [14, 26, 'Passage 2'], [27, 40, 'Passage 3']];
  const sources = [...new Set(DB.tests.map(t => t.source).filter(Boolean))];
  el.innerHTML = `
  <div class="note blue small" style="margin-bottom:14px"><b>Đây là chỗ nhập điểm, không phải đề.</b> Làm đề trong sách hoặc trên web trước, dò đáp án rồi vào đây bấm những câu sai. Chưa có đề thì <a href="${type === 'R' ? '#read' : '#listen'}">chọn đề ở mục ${type === 'R' ? 'Đọc' : 'Nghe'}</a>.</div>
  ${type === 'R' ? `<div class="card" id="tbox"><div class="row between"><div><div class="timer">60:00</div><div class="tiny muted" id="pace"></div></div><div class="row"><button class="btn sm primary" data-tm="toggle">Bắt đầu</button><button class="btn sm" data-tm="reset">Làm lại</button></div></div></div>` : ''}
  <div class="card">
    <label for="src">Đề nào</label>
    <input id="src" list="srcs" placeholder="VD: Cambridge 19, Test 2" value="${esc(st.source)}">
    <datalist id="srcs">${sources.map(s => `<option value="${esc(s)}"></option>`).join('')}</datalist>
    <div class="seg" id="mode"><button data-m="grid" class="${st.mode === 'grid' ? 'on' : ''}">Bấm từng câu sai</button><button data-m="quick" class="${st.mode === 'quick' ? 'on' : ''}">Chỉ nhập số câu đúng</button></div>
    <div id="body"></div>
  </div>
  <div class="card" id="result"></div>`;
  const body = $('#body', el), result = $('#result', el);
  const getRaw = () => {
    if (st.mode === 'grid') return 40 - st.wrong.length;
    const n = parseInt(st.raw, 10); return isNaN(n) || n < 0 || n > 40 ? null : n;
  };
  const paintResult = () => {
    const raw = getRaw();
    if (raw === null) { result.innerHTML = '<p class="muted">Nhập số câu đúng (0 đến 40) để xem band.</p>'; return; }
    if (st.mode === 'grid' && !st.wrong.length) {
      result.innerHTML = '<p class="muted">Chưa bấm câu sai nào nên chưa tính điểm. Bấm những câu sai ở trên để xem band.</p><button class="btn soft block" id="saveT">Đúng hết 40 câu, lưu band 9.0</button>';
      return;
    }
    const band = rawToBand(type, raw);
    const next = (type === 'L' ? BAND_L : BAND_R).slice().reverse().find(x => x[1] > band);
    result.innerHTML = `<div class="row between"><div>Đúng <b>${raw}</b>/40</div><div class="big ${band >= 8 ? 'ok' : ''}">${fmtB(band)}</div></div>
      <p class="small muted">${next ? `Thêm ${next[0] - raw} câu nữa là lên ${fmtB(next[1])}. ` : ''}Mốc: 35 câu là 8.0, 37 câu là 8.5.</p>
      <button class="btn primary block" id="saveT">Lưu kết quả</button>
      <button class="btn danger block" id="resetT" style="margin-top:8px">Xóa, chấm lại từ đầu</button>`;
  };
  const paintBody = () => {
    if (st.mode === 'grid') {
      const W = new Set(st.wrong);
      body.innerHTML = `<p class="small muted">Mặc định câu nào cũng đúng. Bấm vào câu sai cho nó đỏ lên, bấm lần nữa để bỏ.</p>` +
        secs.map(([a, b, n]) => `<h3>${n} <span class="small muted">(câu ${a} đến ${b})</span></h3><div class="qgrid">${range(a, b).map(q => `<button data-q="${q}" class="${W.has(q) ? 'x' : ''}">${q}</button>`).join('')}</div>`).join('') +
        (st.wrong.length ? `<h3>Câu sai thuộc dạng nào? <span class="small muted">(không bắt buộc)</span></h3>` + st.wrong.slice().sort((a, b) => a - b).map(q => `<div class="row" style="margin:6px 0;flex-wrap:nowrap"><b style="min-width:62px">Câu ${q}</b><select data-kind="${q}">${opts([['', 'Chọn dạng câu'], ...KINDS[type]], st.kinds[q] || '')}</select></div>`).join('') : '');
    } else {
      body.innerHTML = `<label for="raw">Số câu đúng (trên 40)</label><input id="raw" type="number" inputmode="numeric" min="0" max="40" value="${esc(st.raw)}">`;
    }
  };
  paintBody(); paintResult();

  $('#src', el).oninput = e => { st.source = e.target.value; saveSoon(); };
  $('#mode', el).onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    st.mode = b.dataset.m; $$('#mode button', el).forEach(x => x.classList.toggle('on', x === b)); save(); paintBody(); paintResult();
  };
  body.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const q = +b.dataset.q, i = st.wrong.indexOf(q);
    if (i >= 0) { st.wrong.splice(i, 1); delete st.kinds[q]; } else st.wrong.push(q);
    const y = window.scrollY; save(); paintBody(); paintResult(); window.scrollTo(0, y);
  };
  body.onchange = e => { const s = e.target.closest('[data-kind]'); if (s) { st.kinds[s.dataset.kind] = s.value; save(); } };
  body.oninput = e => { if (e.target.id === 'raw') { st.raw = e.target.value; saveSoon(); paintResult(); } };
  result.onclick = e => {
    if (e.target.id === 'saveT') {
      const raw = getRaw(); if (raw === null) return;
      const mins = type === 'R' && elapsed(st) > 60000 ? Math.round(elapsed(st) / 60000) : 0;
      const rec = { id: uid(), ts: Date.now(), date: ymd(), type, source: st.source.trim(), raw, band: rawToBand(type, raw), minutes: mins,
        wrongs: st.mode === 'grid' ? st.wrong.slice().sort((a, b) => a - b).map(q => ({ q, kind: st.kinds[q] || '' })) : [] };
      DB.tests.push(rec); delete DB.drafts[key]; save();
      toast(`Đã lưu: ${raw}/40, band ${fmtB(rec.band)}`);
      location.hash = type === 'R' ? '#read' : '#listen';
    }
    if (e.target.id === 'resetT' && confirm('Xóa hết câu đã bấm để chấm lại?')) { delete DB.drafts[key]; save(); route(); }
  };
  if (type === 'R') bindTimer($('#tbox', el), st, 3600, save, sec => {
    const m = sec / 60, p = $('#pace', el); if (!p) return;
    p.textContent = sec <= 0 ? 'Bấm Bắt đầu khi lật đề.' : m < 20 ? 'Passage 1: nên xong trước phút 17 đến 20.' : m < 40 ? 'Passage 2: nên xong trước phút 40.' : m < 60 ? 'Passage 3: chừa 2 đến 3 phút cuối soát lại.' : 'Hết giờ. Thi thật là bị thu bài.';
  });
}

function bindTimer(root, st, limitSec, persist, extra) {
  const disp = $('.timer', root), tog = $('[data-tm="toggle"]', root), rst = $('[data-tm="reset"]', root);
  const paint = () => {
    const e = elapsed(st) / 1000, left = limitSec - e;
    disp.textContent = mmss(left); disp.classList.toggle('over', left < 0);
    tog.textContent = st.start ? 'Tạm dừng' : (e > 0 ? 'Chạy tiếp' : 'Bắt đầu');
    if (extra) extra(e);
  };
  tog.onclick = () => { if (st.start) { st.acc = elapsed(st); st.start = 0; } else st.start = Date.now(); persist(); paint(); };
  rst.onclick = () => { if (!confirm('Đặt lại đồng hồ về đầu?')) return; st.acc = 0; st.start = 0; persist(); paint(); };
  paint(); const iv = setInterval(paint, 500); onLeave(() => clearInterval(iv));
}

/* ---------- BẪY CHÍNH TẢ (máy tự sinh câu) ---------- */
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const norm = s => String(s).trim().toLowerCase().replace(/[.,;:!]+$/, '').replace(/\s+/g, ' ');
const ordinal = d => d + ((d % 10 === 1 && d !== 11) ? 'st' : (d % 10 === 2 && d !== 12) ? 'nd' : (d % 10 === 3 && d !== 13) ? 'rd' : 'th');
function spellLetters(w) {
  const u = w.toUpperCase().replace(/[^A-Z]/g, ''), out = [];
  for (let i = 0; i < u.length; i++) { if (u[i] === u[i + 1]) { out.push('double ' + u[i]); i++; } else out.push(u[i]); }
  return out.join(', ');
}
function digitsSay(ds) {
  return [ds.slice(0, 5), ds.slice(5, 8), ds.slice(8)].map(g => {
    const parts = [];
    for (let i = 0; i < g.length; i++) {
      const d = g[i] === '0' ? 'oh' : g[i];
      if (g[i] === g[i + 1] && g[i] === g[i + 2]) { parts.push('triple ' + d); i += 2; }
      else if (g[i] === g[i + 1]) { parts.push('double ' + d); i++; }
      else parts.push(d);
    }
    return parts.join(' ');
  }).join(', ');
}
function dateOk(x, d, m) {
  const t = norm(x).replace(/[,.]/g, ' ').replace(/\b(the|of)\b/g, ' ').trim().split(/\s+/);
  if (t.length !== 2) return false;
  let day = null, mon = null;
  for (const w of t) { const mm = w.match(/^(\d{1,2})(st|nd|rd|th)?$/); if (mm) day = +mm[1]; else mon = SPELL.months.findIndex(n => n.toLowerCase() === w); }
  return day === d && mon === m;
}
function timeOk(x, H, M) {
  const m = norm(x).replace(/\s+/g, '').match(/^(\d{1,2})[:.](\d{2})(am|pm|a\.m|p\.m)?\.?$/);
  if (!m) return false; const h = +m[1], mi = +m[2];
  return mi === M && (h === H || h === H + 12);
}
const numOk = (x, n) => { const y = norm(x); return y === String(n) || (n <= 20 && y === NUMW[n]); };
const priceOk = (x, v) => /^\s*£?\s*\d+(\.\d{1,2})?\s*$/.test(x) && Math.abs(parseFloat(x.replace(/[£\s]/g, '')) - v) < 0.001;
const HOURW = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
function sayTime() {
  const h = 1 + rnd(11), k = rnd(5);
  if (k === 0) return { say: `half past ${HOURW[h]}`, H: h, M: 30 };
  if (k === 1) return { say: `quarter past ${HOURW[h]}`, H: h, M: 15 };
  if (k === 2) { const hh = h === 1 ? 2 : h; return { say: `quarter to ${HOURW[hh]}`, H: hh - 1, M: 45 }; }
  const mm = pick([10, 20, 35, 40, 50]); return { say: `${HOURW[h]} ${mm}`, H: h, M: mm };
}
const PRICE_POOL = [13, 14, 15, 16, 17, 18, 19, 30, 40, 50, 60, 70, 80, 90, 12, 24, 36, 45, 65, 85];

const GEN = {
  surname() {
    const n = pick(SPELL.surnames);
    return { kind: 'Chính tả tên, chữ', label: 'Surname:', im: 'text', say: `Could I have your surname, please? Yes, it's ${n}. That's spelt ${spellLetters(n)}.`, answer: n, ok: x => norm(x) === n.toLowerCase(), tip: 'Tên đánh vần: chú ý chữ "double" (2 chữ giống nhau liền nhau).' };
  },
  street() {
    const s = pick(SPELL.streets), t = pick(SPELL.streetTypes), no = 2 + rnd(180);
    return { kind: 'Chính tả tên, chữ', label: `Address: ______ ${t}`, im: 'text', say: `And what's your address? It's ${no} ${s} ${t}. ${s} is spelt ${spellLetters(s)}.`, answer: `${no} ${s}`,
      ok: x => norm(x).replace(new RegExp('\\s+' + t.toLowerCase() + '$'), '') === `${no} ${s}`.toLowerCase(), tip: `Ô trống có sẵn chữ "${t}" rồi, không cần viết lại. Nhớ ghi cả số nhà.` };
  },
  town() {
    const t = pick(SPELL.towns);
    return { kind: 'Chính tả tên, chữ', label: 'Hometown:', im: 'text', say: `I grew up in a small town called ${t}. That's ${spellLetters(t)}.`, answer: t, ok: x => norm(x) === t.toLowerCase(), tip: 'Tên địa danh đánh vần: nghe chậm từng chữ, gõ xong đọc lại một lượt.' };
  },
  phone() {
    const ds = '07' + Array.from({ length: 9 }, () => rnd(10)).join('');
    return { kind: 'Số, ngày, giờ, giá', label: 'Mobile number:', im: 'numeric', say: `Can I take a contact number? Sure, it's ${digitsSay(ds)}.`, answer: `${ds.slice(0, 5)} ${ds.slice(5)}`, ok: x => x.replace(/\D/g, '') === ds, tip: '"Oh" là số 0, "double 5" là 55, "triple 3" là 333.' };
  },
  date() {
    const m = rnd(12), d = 1 + rnd(28), M = SPELL.months[m];
    const say = Math.random() < 0.5 ? `The course starts on the ${ordinal(d)} of ${M}.` : `The course starts on ${M} the ${ordinal(d)}.`;
    return { kind: 'Số, ngày, giờ, giá', label: 'Start date:', im: 'text', say, answer: `${d} ${M}`, ok: x => dateOk(x, d, m), tip: 'Tên tháng phải đúng chính tả. Viết "3 March" hay "March 3rd" đều được.' };
  },
  price() {
    const p = pick(PRICE_POOL), pence = pick([0, 0, 25, 50, 75, 95, 99]);
    const v = p + pence / 100;
    return { kind: 'Số, ngày, giờ, giá', label: 'Price: £', im: 'decimal', say: `The ticket costs ${p} pounds${pence ? ' ' + pence : ''}.`, answer: pence ? `${p}.${pad(pence)}` : `${p}`, ok: x => priceOk(x, v), tip: 'Coi chừng teen và ty: fifteen (15) nhấn cuối, fifty (50) nhấn đầu.' };
  },
  postcode() {
    /* mã bưu chính Anh không dùng vài chữ ở vài vị trí */
    const a = `${pick('ABCDEFGHIJKLMNOPRSTUWYZ')}${pick('ABCDEFGHKLMNOPQRSTUVWXY')}${1 + rnd(9)}`, b = `${rnd(10)}${pick('ABDEFGHJLNPQRSTUWXYZ')}${pick('ABDEFGHJLNPQRSTUWXYZ')}`;
    return { kind: 'Chính tả tên, chữ', label: 'Postcode:', im: 'text', say: `And the postcode? It's ${a.split('').join(', ')}... ${b.split('').join(', ')}.`, answer: `${a} ${b}`, ok: x => x.replace(/\s/g, '').toUpperCase() === a + b, tip: 'Mã bưu chính Anh: phần đầu chữ + số, phần sau số + 2 chữ. Hay lẫn: B/P/D, M/N, F/S.' };
  },
  time() {
    const t = sayTime();
    return { kind: 'Số, ngày, giờ, giá', label: 'Time of departure:', im: 'text', say: `The coach leaves at ${t.say}.`, answer: `${t.H}:${pad(t.M)}`, ok: x => timeOk(x, t.H, t.M), tip: '"Quarter to eight" là 7:45 chứ không phải 8:15.' };
  },
  change() {
    const k = rnd(5), base = { kind: 'Người nói đổi ý', tip: 'Người nói sửa lại thì lấy con số sau. Đề hay cố tình đọc số sai trước.' };
    if (k === 0) { const a = 4 + rnd(8); return { ...base, label: 'Number of guests:', im: 'numeric', say: `I'd like to book a table for ${a} people, please. Oh, wait, my sister's coming too, so can you make that ${a + 1}?`, answer: String(a + 1), ok: x => numOk(x, a + 1) }; }
    if (k === 1) { const [d1, d2] = shuffle(SPELL.days.slice(0, 5)); return { ...base, label: 'Day of meeting:', im: 'text', say: `We were going to have the meeting on ${d1}, but the room's already booked, so let's say ${d2} instead.`, answer: d2, ok: x => norm(x) === d2.toLowerCase(), tip: 'Lấy ngày sau cùng. Thứ phải đúng chính tả (Wednesday, Thursday).' }; }
    if (k === 2) { const p1 = pick([30, 40, 50, 60, 70, 80]), p2 = p1 - pick([5, 10, 15]); return { ...base, label: 'Student price: £', im: 'decimal', say: `The full price is ${p1} pounds, but with a student card it comes down to ${p2}.`, answer: String(p2), ok: x => priceOk(x, p2) }; }
    if (k === 3) { const r1 = 100 * (1 + rnd(4)) + 10 * (1 + rnd(8)) + (1 + rnd(8)); const s = String(r1); const r2 = +(s[0] + s[2] + s[1]); return { ...base, label: 'Room number:', im: 'numeric', say: `You'll be in room ${s.split('').join(' ')}. Oh, sorry, my mistake, it's room ${String(r2).split('').join(' ')}.`, answer: String(r2), ok: x => norm(x) === String(r2) }; }
    const m = rnd(12), d1 = 2 + rnd(12), d2 = d1 + 7 + rnd(8), M = SPELL.months[m];
    return { ...base, label: 'Course start date:', im: 'text', say: `The course was supposed to start on the ${ordinal(d1)} of ${M}, but it's been put back to the ${ordinal(d2)}.`, answer: `${d2} ${M}`, ok: x => dateOk(x, d2, m) };
  }
};

let DR = null;
function newRound() {
  const keys = shuffle(['surname', 'street', 'town', 'phone', 'date', 'price', 'postcode', 'time', 'change', 'change']);
  DR = { items: keys.map(k => GEN[k]()), i: 0, res: [], plays: 0, checked: false, saved: false };
}
function voiceBox() {
  const vs = VOICES.map(v => [v.voiceURI, `${v.name} (${v.lang})`]);
  return `<div class="card"><details><summary>Giọng đọc và tốc độ</summary>
    <label for="vsel">Giọng</label><select id="vsel">${opts([['', 'Tự chọn giọng Anh (Anh quốc)'], ...vs], DB.settings.voice)}</select>
    <label for="vrate">Tốc độ</label><select id="vrate">${opts([[0.85, 'Chậm'], [1, 'Bình thường'], [1.1, 'Nhanh'], [1.2, 'Rất nhanh']], DB.settings.rate)}</select>
    <p class="tiny muted">Đề thật có cả giọng Anh, Úc, Mỹ. Đổi giọng qua lại cho quen tai. Giọng nằm sẵn trong iPhone nên không cần mạng.</p>
    <button class="btn soft block" id="vtest">🔊 Thử tiếng</button><p class="small" id="vstat"></p></details></div>`;
}
function bindVoiceBox(el) {
  const vs = $('#vsel', el), vr = $('#vrate', el), vt = $('#vtest', el);
  if (vt) vt.onclick = () => {
    const box = $('#vstat', el), v = pickVoice();
    const info = `Máy có ${VOICES.length} giọng tiếng Anh, đang dùng: ${v ? esc(v.name + ' (' + v.lang + ')') : 'giọng mặc định'}. iOS ${esc((navigator.userAgent.match(/OS (\d+[_\d]*)/) || [])[1] || '?').replace(/_/g, '.')}. Chế độ âm thanh: ${navigator.audioSession ? 'có' : 'không có'}.`;
    box.innerHTML = info;
    speak('Hello. If you can hear this, the sound is working.', null, s => { soundStatus(box, s); box.insertAdjacentHTML('beforeend', '<br><span class="tiny muted">' + info + '</span>'); });
  };
  if (vs) vs.onchange = () => { DB.settings.voice = vs.value; save(); speak('Hello. This is the voice you will hear.'); };
  if (vr) vr.onchange = () => { DB.settings.rate = +vr.value; save(); speak('This is the new speed.'); };
}

function vDrill(el) {
  if (!DR) newRound();
  if (DR.i >= DR.items.length) return drillSummary(el);
  const it = DR.items[DR.i];
  el.innerHTML = `
  <div class="card">
    <div class="row between"><b>Câu ${DR.i + 1}/${DR.items.length}</b><span class="chip">${esc(it.kind)}</span></div>
    <button class="btn primary block" id="play" style="margin-top:10px">▶ Nghe</button>
    <p class="tiny muted" id="plays">${DR.plays ? `Đã nghe ${DR.plays} lần. ` : ''}Thi thật chỉ được nghe 1 lần.</p>
    <p class="small" id="sstat">${DR.plays ? '' : `<span class="muted">${SOUND_HINT}</span>`}</p>
    <label for="ans">${esc(it.label)}</label>
    <input id="ans" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" inputmode="${it.im}" ${DR.checked ? 'disabled' : ''} value="${esc(DR.checked ? DR.res[DR.i].typed : '')}">
    <div id="fb"></div>
    <div style="margin-top:10px">${DR.checked ? `<button class="btn primary block" id="next">${DR.i + 1 < DR.items.length ? 'Câu tiếp' : 'Xem kết quả'}</button>` : '<button class="btn block" id="check">Kiểm</button>'}</div>
  </div>${voiceBox()}`;
  const paintFb = () => {
    if (!DR.checked) return;
    const r = DR.res[DR.i];
    $('#fb', el).innerHTML = `<div class="res ${r.ok ? 'ok' : 'bad'}"><b>${r.ok ? '✓ Đúng' : '✗ Sai'}</b>${r.ok ? '' : `. Đáp án: <b>${esc(it.answer)}</b>`}<div class="small" style="margin-top:6px">Máy đã đọc: "${esc(it.say)}"</div><div class="small" style="margin-top:4px">${esc(it.tip)}</div></div>`;
  };
  paintFb();
  $('#play', el).onclick = () => { DR.plays++; $('#plays', el).textContent = `Đã nghe ${DR.plays} lần. Thi thật chỉ được nghe 1 lần.`; speak(it.say, null, s => soundStatus($('#sstat', el), s)); };
  const check = () => {
    const typed = $('#ans', el).value;
    if (!typed.trim()) { toast('Gõ đáp án trước đã'); return; }
    DR.res[DR.i] = { typed, ok: !!it.ok(typed), plays: DR.plays }; DR.checked = true; route();
  };
  if ($('#check', el)) { $('#check', el).onclick = check; $('#ans', el).onkeydown = e => { if (e.key === 'Enter') check(); }; }
  if ($('#next', el)) $('#next', el).onclick = () => { DR.i++; DR.plays = 0; DR.checked = false; route(); };
  bindVoiceBox(el);
  onLeave(() => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });
}
function drillSummary(el) {
  const total = DR.items.length, correct = DR.res.filter(r => r.ok).length;
  const wrong = DR.items.map((it, i) => ({ it, r: DR.res[i] })).filter(x => !x.r.ok);
  if (!DR.saved) {
    const wk = {}; wrong.forEach(x => { wk[x.it.kind] = (wk[x.it.kind] || 0) + 1; });
    DB.drills.push({ id: uid(), ts: Date.now(), date: ymd(), total, correct, wrongKinds: wk, replays: DR.res.filter(r => r.plays > 1).length });
    save(); DR.saved = true;
  }
  el.innerHTML = `<div class="card"><h2>Kết quả: ${correct}/${total}</h2>
    ${correct === total ? '<p class="ok">Sạch bẻo. Lượt sau thử tốc độ Nhanh.</p>' : `<p class="small">Câu sai:</p>${wrong.map(x => `<div class="item"><div class="grow"><div class="t">${esc(x.it.label)} <span class="bad">${esc(x.r.typed)}</span></div><div class="s">Đúng: ${esc(x.it.answer)}</div></div></div>`).join('')}`}
    ${DR.res.some(r => r.plays > 1) ? '<p class="small warn">Có câu chị nghe lại hơn 1 lần. Thi thật không được nghe lại, tập nghe 1 lần là gõ.</p>' : ''}
    <div class="row" style="margin-top:10px">${wrong.length ? '<button class="btn soft grow" id="toLog">Ghi câu sai vào sổ lỗi</button>' : ''}<button class="btn primary grow" id="again">Lượt mới</button></div></div>`;
  $('#again', el).onclick = () => { newRound(); route(); };
  const tl = $('#toLog', el);
  if (tl) tl.onclick = () => {
    wrong.forEach(x => addError('L', x.it.kind, `${x.it.label.replace(/[\s:£_]+$/, '')}: chị gõ "${x.r.typed}"`, `Đáp án: ${x.it.answer}. ${x.it.tip}`, 'Bẫy chính tả'));
    save(); tl.disabled = true; tl.textContent = 'Đã ghi vào sổ lỗi';
  };
}

/* ---------- ĐỀ TỰ SOẠN TRONG APP (Đợt 2) ---------- */
const GROUP_KIND = { tfng: 'True / False / Not Given', ynng: 'Yes / No / Not Given', headings: 'Matching headings', mcq: 'Trắc nghiệm', gap: 'Hoàn thành câu', summary: 'Tóm tắt (summary)', endings: 'Nối vế câu', form: 'Điền form / ghi chú', notes: 'Điền form / ghi chú' };
const isTextQ = t => t === 'gap' || t === 'form' || t === 'notes';
const normAns = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,;!]+$/, '');
const countQ = groups => groups.reduce((s, g) => s + g.items.length, 0);
function itemOk(g, it, v) {
  if (v === undefined || v === null || String(v).trim() === '') return false;
  if (isTextQ(g.type)) return it.digits ? String(v).replace(/\D/g, '') === it.a[0] : it.a.map(normAns).includes(normAns(v));
  return String(v) === it.a;
}
function scoreGroups(groups, ans) {
  let raw = 0, total = 0; const wrongs = [];
  groups.forEach(g => g.items.forEach(it => { total++; if (itemOk(g, it, ans[it.n])) raw++; else wrongs.push({ q: it.n, kind: it.k || GROUP_KIND[g.type], g, it }); }));
  return { raw, total, wrongs };
}
function groupHTML(g, ans, done) {
  const first = g.items[0].n, last = g.items[g.items.length - 1].n;
  let h = `<div class="qgroup"><p class="small" style="margin-top:14px"><b>Questions ${first}${last !== first ? ' to ' + last : ''}</b></p><p class="small muted">${esc(g.instr)}</p>`;
  if (g.heading) h += `<p><b>${esc(g.heading)}</b></p>`;
  if (g.options) h += `<div class="opts">${g.options.map(([k, t]) => `<div><b>${esc(k)}</b>&nbsp; ${esc(t)}</div>`).join('')}</div>`;
  h += g.items.map(it => {
    const v = ans[it.n], ok = done ? itemOk(g, it, v) : null, dis = done ? 'disabled' : '';
    let ctl;
    if (g.type === 'tfng' || g.type === 'ynng') {
      const ch = g.type === 'tfng' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
      ctl = `<div class="seg">${ch.map(c => `<button data-n="${it.n}" data-v="${c}" class="${v === c ? 'on' : ''}" ${dis}>${c}</button>`).join('')}</div>`;
    } else if (g.type === 'mcq') {
      ctl = `<div class="mcq">${it.opts.map(([k, t]) => `<button data-n="${it.n}" data-v="${k}" class="${v === k ? 'on' : ''}" ${dis}><b>${k}</b>&nbsp; ${esc(t)}</button>`).join('')}</div>`;
    } else if (g.options) {
      ctl = `<select data-n="${it.n}" ${dis} style="margin-top:6px">${opts([['', 'Chọn'], ...g.options.map(([k, t]) => [k, k + '. ' + t])], v || '')}</select>`;
    } else {
      ctl = `<input data-n="${it.n}" value="${esc(v || '')}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${dis} style="margin-top:6px">`;
    }
    const qt = it.q.includes('___') ? esc(it.q).replace('___', `<b>(${it.n})</b> ______`) : `<b>${it.n}.</b> ${esc(it.q)}`;
    const right = isTextQ(g.type) ? it.a[0] : it.a;
    const fb = done ? `<div class="res ${ok ? 'ok' : 'bad'}" style="margin-top:6px"><b>${ok ? '✓ Đúng' : '✗ Sai'}</b>${ok ? '' : `. Đáp án: <b>${esc(right)}</b>${v ? `, chị trả lời: ${esc(v)}` : ', chị bỏ trống'}`}<div class="small" style="margin-top:4px">${esc(it.why)}</div></div>` : '';
    return `<div class="qitem">${qt}${ctl}${fb}</div>`;
  }).join('');
  return h + '</div>';
}
function bindAnswers(root, st, onChange) {
  root.addEventListener('click', e => {
    const b = e.target.closest('button[data-n][data-v]'); if (!b || st.done) return;
    st.ans[b.dataset.n] = b.dataset.v;
    $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    saveSoon(); if (onChange) onChange();
  });
  const put = e => { const t = e.target; if (t.dataset && t.dataset.n && !st.done) { st.ans[t.dataset.n] = t.value; saveSoon(); if (onChange) onChange(); } };
  root.addEventListener('input', put); root.addEventListener('change', put);
}
function wrongsToLog(skill, title, wrongs, ans) {
  wrongs.forEach(w => addError(skill, w.kind, `${title}, câu ${w.q}: ${w.it.q.replace('___', '______')}${ans[w.q] ? ` (chị trả lời: ${ans[w.q]})` : ' (bỏ trống)'}`,
    `Đáp án ${isTextQ(w.g.type) ? w.it.a[0] : w.it.a}. ${w.it.why}`, title));
  save();
}

function ownReadCard() {
  return `<div class="card" style="border:2px solid var(--brand)"><h2>Đề Đọc trong app</h2>
    <p class="small">Đề tự soạn đủ 3 bài, 40 câu, 60 phút như thi thật. Nộp bài là chấm ngay, câu nào cũng có giải thích vì sao đúng sai.</p>
    ${READ_TESTS.map(t => {
      const done = DB.tests.filter(x => x.ownId === t.id).sort(byTs).slice(-1)[0], dr = DB.drafts['rt:' + t.id];
      return `<a class="item" href="#rtest/${t.id}"><div class="grow"><div class="t">${esc(t.title)}</div><div class="s">${t.passages.map(p => esc(p.title)).join(' · ')}${dr && !dr.done ? ' · <span class="warn">đang làm dở</span>' : ''}</div></div>${done ? `<span class="chip ${done.band >= 8 ? 'ok' : ''}">${done.raw}/40</span>` : ''}<span class="arrow">›</span></a>`;
    }).join('')}
    <p class="tiny muted">Mỗi bài ở đây khoảng 600 chữ, ngắn hơn đề thật (750 đến 900 chữ), nên chị cố làm xong trong 50 phút. Điểm đề tự soạn có thể lệch đề thật khoảng 0.5. Đề mới sẽ thêm dần.</p></div>`;
}
function ownListenCard() {
  return `<div class="card" style="border:2px solid var(--brand)"><h2>Đề Nghe trong app</h2>
    <p class="small">iPhone đọc bằng 2 giọng, chị đọc câu hỏi trước rồi vừa nghe vừa điền, nộp là chấm ngay kèm giải thích. Giọng máy rõ và đều hơn băng thật, nên điểm ở đây để luyện, không tính vào điểm dự đoán.</p>
    ${LISTEN_TESTS.map(t => t.parts.map((p, i) => {
      const last = DB.lparts.filter(x => x.test === t.id && x.part === p.name).sort(byTs).slice(-1)[0];
      return `<a class="item" href="#ltest/${t.id}-${i}"><div class="grow"><div class="t">${esc(t.title)}: ${esc(p.name)}</div><div class="s">${esc(p.topic)} · ${countQ(p.groups)} câu</div></div>${last ? `<span class="chip ${last.raw === last.total ? 'ok' : ''}">${last.raw}/${last.total}</span>` : ''}<span class="arrow">›</span></a>`;
    }).join('')).join('')}
    <p class="tiny muted">Đề mới sẽ thêm dần.</p></div>`;
}

const readPace = sec => { const m = sec / 60; return sec <= 0 ? 'Bấm Bắt đầu khi lật đề.' : m < 20 ? 'Bài 1: nên xong trước phút 17 đến 20.' : m < 40 ? 'Bài 2: nên xong trước phút 40.' : m < 60 ? 'Bài 3: chừa 2 đến 3 phút cuối soát lại.' : 'Hết giờ. Thi thật là bị thu bài.'; };

function vRTest(el, id) {
  const t = READ_TESTS.find(x => x.id === id);
  if (!t) { el.innerHTML = '<div class="card">Không tìm thấy đề.</div>'; return; }
  const key = 'rt:' + id;
  const st = DB.drafts[key] || (DB.drafts[key] = { ans: {}, acc: 0, start: 0, p: 0, view: 'text', done: false });
  const allGroups = t.passages.flatMap(p => p.groups);
  const answered = () => Object.values(st.ans).filter(v => String(v).trim()).length;
  let result = '';
  if (st.done) {
    const sc = scoreGroups(allGroups, st.ans), band = rawToBand('R', sc.raw);
    const per = t.passages.map((p, i) => `Bài ${i + 1}: ${scoreGroups(p.groups, st.ans).raw}/${countQ(p.groups)}`).join(' · ');
    const kinds = {}; sc.wrongs.forEach(w => { kinds[w.kind] = (kinds[w.kind] || 0) + 1; });
    result = `<div class="card"><div class="row between"><div>Đúng <b>${sc.raw}</b>/40</div><div class="big ${band >= 8 ? 'ok' : ''}">${fmtB(band)}</div></div>
      <p class="small muted">${per}${st.mins ? ` · ${st.mins} phút` : ''}</p>
      ${sc.wrongs.length ? `<p class="small">Sai nhiều nhất: ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} (${n})`).join(', ')}</p>` : '<p class="ok">Không sai câu nào.</p>'}
      <p class="small muted">Kéo xuống xem từng câu kèm giải thích. Đổi Bài 1, 2, 3 ở trên.</p>
      ${sc.wrongs.length ? `<button class="btn soft block" id="toLog">Ghi ${sc.wrongs.length} câu sai vào sổ lỗi</button>` : ''}</div>`;
  }
  const P = t.passages[st.p];
  el.innerHTML = `
  <div class="sticky"><div class="card" id="tbox" style="margin:0;padding:10px 12px">
    <div class="row between"><div><div class="timer" style="font-size:24px">60:00</div><div class="tiny muted" id="pace"></div></div>
      ${st.done ? '<span class="chip ok">Đã nộp</span>' : '<div class="row"><button class="btn sm primary" data-tm="toggle">Bắt đầu</button><button class="btn sm" data-tm="reset">Làm lại</button></div>'}</div>
    <div class="seg" id="pseg">${t.passages.map((p, i) => `<button data-p="${i}" class="${i === st.p ? 'on' : ''}">Bài ${i + 1}</button>`).join('')}</div>
    <div class="seg" id="vseg" style="margin-bottom:0"><button data-view="text" class="${st.view === 'text' ? 'on' : ''}">📄 Bài đọc</button><button data-view="q" class="${st.view === 'q' ? 'on' : ''}">✏️ Câu hỏi</button></div>
  </div></div>
  ${result}
  <div class="card" id="pane">${st.view === 'text'
    ? `<h2>Reading Passage ${st.p + 1}</h2><h3 style="margin-top:4px">${esc(P.title)}</h3><div class="passage">${P.paras.map(([k, x]) => `<p><b>${k}</b>&nbsp; ${esc(x)}</p>`).join('')}</div>`
    : P.groups.map(g => groupHTML(g, st.ans, st.done)).join('')}</div>
  ${st.done ? '<button class="btn danger block" id="redo">Xóa bài làm, làm lại đề này</button>'
    : `<p class="small muted" id="cnt">Đã trả lời ${answered()}/40 câu.</p><button class="btn primary block" id="submit">Nộp bài, chấm điểm</button>`}`;

  const tbox = $('#tbox', el);
  if (st.done) { $('.timer', tbox).textContent = st.mins ? `${st.mins} phút` : 'Đã nộp'; }
  else bindTimer(tbox, st, 3600, saveSoon, sec => { const p = $('#pace', el); if (p) p.textContent = readPace(sec); });
  $('#pseg', el).onclick = e => { const b = e.target.closest('[data-p]'); if (b) { st.p = +b.dataset.p; save(); route(); } };
  $('#vseg', el).onclick = e => { const b = e.target.closest('[data-view]'); if (b) { st.view = b.dataset.view; save(); route(); } };
  bindAnswers($('#pane', el), st, () => { const c = $('#cnt', el); if (c) c.textContent = `Đã trả lời ${answered()}/40 câu.`; });
  const sb = $('#submit', el);
  if (sb) sb.onclick = () => {
    const left = 40 - answered();
    if (left > 0 && !confirm(`Còn ${left} câu bỏ trống. Thi thật thì cứ đoán, bỏ trống chắc chắn mất điểm. Nộp luôn?`)) return;
    st.mins = elapsed(st) > 60000 ? Math.round(elapsed(st) / 60000) : 0; st.acc = elapsed(st); st.start = 0;
    const sc = scoreGroups(allGroups, st.ans);
    DB.tests.push({ id: uid(), ts: Date.now(), date: ymd(), type: 'R', source: t.title + ' (trong app)', ownId: t.id, raw: sc.raw, band: rawToBand('R', sc.raw), minutes: st.mins,
      wrongs: sc.wrongs.map(w => ({ q: w.q, kind: w.kind })) });
    st.done = true; st.view = 'q'; save(); toast(`Đúng ${sc.raw}/40, band ${fmtB(rawToBand('R', sc.raw))}`); route();
  };
  const rd = $('#redo', el);
  if (rd) rd.onclick = () => { if (!confirm('Xóa bài làm để làm lại từ đầu? Điểm lần trước vẫn giữ.')) return; delete DB.drafts[key]; save(); route(); };
  const tl = $('#toLog', el);
  if (tl) tl.onclick = () => { wrongsToLog('R', t.title, scoreGroups(allGroups, st.ans).wrongs, st.ans); tl.disabled = true; tl.textContent = 'Đã ghi vào sổ lỗi'; };
}

/* Phát hội thoại: xếp hết câu vào hàng đợi ngay lúc bấm (iPhone đòi phải trong lúc bấm). */
let LQ = [];
function pickPair() {
  loadVoices();
  const gb = VOICES.filter(v => /en[-_]GB/i.test(v.lang)), pool = gb.length >= 2 ? gb : VOICES;
  const fem = /kate|serena|martha|stephanie|samantha|karen|moira|tessa|fiona|victoria|allison|ava|susan|zira|hazel|libby|sonia|female|woman/i;
  const mal = /daniel|arthur|oliver|fred|aaron|rishi|alex|tom|david|mark|george|ryan|male/i;
  const A = pool.find(v => fem.test(v.name)) || pool[0] || null;
  const B = pool.find(v => v !== A && mal.test(v.name)) || pool.find(v => v !== A) || A;
  return { A, B };
}
function playScript(script, onLine, onDone, onstatus) {
  const st = s => { if (onstatus) onstatus(s); };
  if (!('speechSynthesis' in window)) { toast('Máy này không có giọng đọc'); st('error:none'); return; }
  unlockAudio();
  const ss = speechSynthesis; if (ss.speaking || ss.pending) ss.cancel();
  const { A, B } = pickPair(), same = A === B, rate = Number(DB.settings.rate) || 1;
  let started = false; LQ = [];
  script.forEach(([sp, text], i) => {
    const u = new SpeechSynthesisUtterance(text), v = sp === 'A' ? A : B;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.rate = rate; u.volume = 1; u.pitch = same ? (sp === 'A' ? 1.25 : 0.85) : 1;
    u.onstart = () => { if (!started) { started = true; st('start'); } if (onLine) onLine(i); };
    u.onerror = e => { const er = e && e.error; if (er !== 'canceled' && er !== 'interrupted') { started = true; st('error:' + (er || '')); } };
    if (i === script.length - 1) u.onend = () => { st('end'); if (onDone) onDone(); };
    LQ.push(u); ss.speak(u);
  });
  ss.resume();
  setTimeout(() => { if (!started) st('silent'); }, 3000);
}

function vLTest(el, arg) {
  const m = String(arg).match(/^(.+)-(\d+)$/), t = m && LISTEN_TESTS.find(x => x.id === m[1]), P = t && t.parts[+m[2]];
  if (!P) { el.innerHTML = '<div class="card">Không tìm thấy đề.</div>'; return; }
  const key = 'lt:' + arg, total = countQ(P.groups);
  const st = DB.drafts[key] || (DB.drafts[key] = { ans: {}, plays: 0, done: false });
  let result = '';
  if (st.done) {
    const sc = scoreGroups(P.groups, st.ans);
    result = `<div class="card"><div class="row between"><div>Đúng <b>${sc.raw}</b>/${total}</div><span class="chip ${sc.raw === total ? 'ok' : ''}">${st.plays > 1 ? 'có nghe lại' : 'nghe 1 lần'}</span></div>
      <p class="small muted">Thi thật mỗi phần 10 câu. Mốc 8.0 cả bài là 35/40, tức mỗi phần chỉ được sai khoảng 1 câu.</p>
      ${sc.wrongs.length ? `<button class="btn soft block" id="toLog">Ghi ${sc.wrongs.length} câu sai vào sổ lỗi</button>` : '<p class="ok">Không sai câu nào.</p>'}</div>`;
  }
  el.innerHTML = `
  <div class="card"><div class="row between"><b>${esc(t.title)}: ${esc(P.name)}</b><span class="chip">${esc(P.topic)}</span></div>
    <p class="small muted" style="margin-top:6px">${esc(P.intro)}</p>
    ${st.done ? '' : '<p class="small">Như thi thật: đọc lướt câu hỏi bên dưới trước, rồi bấm Phát và vừa nghe vừa điền. Thi thật chỉ nghe 1 lần.</p>'}
    <button class="btn primary block" id="lplay">${st.plays ? '▶ Nghe lại' : '▶ Phát'}</button>
    <div class="row" style="margin-top:6px"><button class="btn sm" id="lpause">⏸ Tạm dừng</button><button class="btn sm" id="lstop">⏹ Dừng</button><span class="small muted grow" id="lprog"></span></div>
    <p class="small" id="sstat">${st.plays ? '' : `<span class="muted">${SOUND_HINT}</span>`}</p>
  </div>
  ${result}
  <div class="card" id="pane">${P.groups.map(g => groupHTML(g, st.ans, st.done)).join('')}</div>
  ${st.done ? `<div class="card"><details><summary>Xem lời thoại</summary>${P.script.map(([sp, x]) => `<p class="small"><b>${sp === 'A' ? 'Woman' : sp === 'B' ? 'Man' : 'Speaker'}:</b> ${esc(x)}</p>`).join('')}</details></div><button class="btn danger block" id="redo">Xóa bài làm, làm lại phần này</button>`
    : '<button class="btn primary block" id="submit">Nộp bài, chấm điểm</button>'}`;
  const prog = $('#lprog', el), sstat = $('#sstat', el);
  $('#lplay', el).onclick = () => {
    if (st.plays && !st.done && !confirm('Thi thật không được nghe lại. Vẫn nghe lại để luyện?')) return;
    st.plays++; save(); $('#lplay', el).textContent = '▶ Nghe lại'; $('#lpause', el).textContent = '⏸ Tạm dừng';
    playScript(P.script, i => { prog.textContent = `Đang phát ${i + 1}/${P.script.length}`; }, () => { prog.textContent = 'Hết bài nghe.'; }, s => soundStatus(sstat, s));
  };
  $('#lpause', el).onclick = () => {
    if (!('speechSynthesis' in window)) return;
    if (speechSynthesis.paused) { speechSynthesis.resume(); $('#lpause', el).textContent = '⏸ Tạm dừng'; }
    else { speechSynthesis.pause(); $('#lpause', el).textContent = '▶ Chạy tiếp'; }
  };
  $('#lstop', el).onclick = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); prog.textContent = 'Đã dừng.'; };
  onLeave(() => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });
  bindAnswers($('#pane', el), st);
  const sb = $('#submit', el);
  if (sb) sb.onclick = () => {
    const left = total - Object.values(st.ans).filter(v => String(v).trim()).length;
    if (left > 0 && !confirm(`Còn ${left} câu bỏ trống. Nộp luôn?`)) return;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const sc = scoreGroups(P.groups, st.ans), wk = {};
    sc.wrongs.forEach(w => { wk[w.kind] = (wk[w.kind] || 0) + 1; });
    DB.lparts.push({ id: uid(), ts: Date.now(), date: ymd(), test: t.id, part: P.name, raw: sc.raw, total, plays: st.plays, wrongKinds: wk });
    st.done = true; save(); toast(`Đúng ${sc.raw}/${total}`); route();
  };
  const rd = $('#redo', el);
  if (rd) rd.onclick = () => { if (!confirm('Xóa bài làm để làm lại phần này?')) return; delete DB.drafts[key]; save(); route(); };
  const tl = $('#toLog', el);
  if (tl) tl.onclick = () => { wrongsToLog('L', `${t.title} ${P.name}`, scoreGroups(P.groups, st.ans).wrongs, st.ans); tl.disabled = true; tl.textContent = 'Đã ghi vào sổ lỗi'; };
}

/* ---------- VIẾT ---------- */
const findPrompt = id => TASK1.find(t => t.id === id) || TASK2.find(t => t.id === id) || null;
const taskOf = id => (id.startsWith('t1') || id === 'own1') ? 1 : 2;
const aiLinks = () => `<a class="btn sm soft grow" href="${LINKS.chatgpt}" target="_blank" rel="noopener">ChatGPT</a><a class="btn sm soft grow" href="${LINKS.gemini}" target="_blank" rel="noopener">Gemini</a><a class="btn sm soft grow" href="${LINKS.claude}" target="_blank" rel="noopener">Claude</a>`;
let WTAB = 2;

function writingPrompt(task, ptext, essay, mins, chart) {
  const c1 = task === 1 ? 'Task Achievement' : 'Task Response';
  const data = chart ? chartToText(chart) : (task === 1 ? '(I will attach a picture of the chart or diagram.)' : '');
  return [
    `You are a strict, experienced IELTS examiner. Mark the IELTS Academic Writing Task ${task} response below using the official public band descriptors: ${c1}, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy.`,
    'The candidate is aiming for band 8.0 overall and wants honest, conservative marking. Do not inflate scores. If you are unsure between two bands, give the lower one.',
    '',
    'Return, in English and concisely:',
    '1. A band (whole or half) for each of the four criteria, each with a one-line reason quoting the response.',
    '2. The overall band for this task.',
    '3. The 3 to 5 most important reasons this response is not yet band 8 or higher, each with the exact sentence from the response and an improved version.',
    '4. Every grammar, vocabulary, spelling and punctuation error as a list: original → correction.',
    task === 1 ? '5. Whether there is a clear overview, and whether every figure quoted is accurate according to the data.' : '5. Whether every part of the question is fully answered and the position is clear throughout.',
    '6. One paragraph rewritten at band 8 to 9 level, keeping the candidate\'s ideas.',
    '',
    'TASK:', ptext,
    ...(data ? ['', 'DATA:', data] : []),
    '',
    `Word count: ${countWords(essay)} (minimum ${task === 1 ? 150 : 250}). Time used: ${mins} minutes (limit ${task === 1 ? 20 : 40}).`,
    '',
    'RESPONSE:', '"""', essay.trim(), '"""'
  ].join('\n');
}

function vWrite(el) {
  const hist = DB.writings.slice().sort((a, b) => b.ts - a.ts);
  const drafts = Object.keys(DB.drafts).filter(k => k.startsWith('w:') && (DB.drafts[k].text || '').trim());
  const done = new Set(DB.writings.map(w => w.pid));
  const list = () => {
    const src = WTAB === 1 ? TASK1 : TASK2;
    const fresh = src.filter(p => !done.has(p.id));
    return `<div class="row" style="margin:6px 0 4px"><a class="btn primary grow" href="#writer/${(fresh.length ? pick(fresh) : pick(src)).id}">Đề ngẫu nhiên</a><a class="btn soft grow" href="#writer/own${WTAB}">Đề ngoài (sách)</a></div>` +
      src.map(p => `<a class="item" href="#writer/${p.id}"><div class="grow"><div class="t">${esc(WTAB === 1 ? p.title : (p.text.length > 95 ? p.text.slice(0, 95) + '...' : p.text))}</div><div class="s">${esc(p.kind)}${done.has(p.id) ? ' · <span class="ok">đã viết</span>' : ''}</div></div><span class="arrow">›</span></a>`).join('');
  };
  el.innerHTML = `
  ${drafts.length ? `<div class="card"><h2>Bài đang viết dở</h2>${drafts.map(k => { const id = k.slice(2), p = findPrompt(id); return `<a class="item" href="#writer/${id}"><div class="grow"><div class="t">${esc(p ? (p.title || p.text.slice(0, 70) + '...') : 'Đề ngoài, Task ' + taskOf(id))}</div><div class="s">${countWords(DB.drafts[k].text)} chữ</div></div><span class="arrow">›</span></a>`; }).join('')}</div>` : ''}
  <div class="card"><div class="seg" id="wt"><button data-t="2" class="${WTAB === 2 ? 'on' : ''}">Task 2 (40 phút)</button><button data-t="1" class="${WTAB === 1 ? 'on' : ''}">Task 1 (20 phút)</button></div><div id="wlist">${list()}</div></div>
  <div class="card"><h2>Bài đã viết</h2>${hist.length ? hist.map(w => `<a class="item" href="#essay/${w.id}"><div class="grow"><div class="t">Task ${w.task}: ${esc(w.ptext.slice(0, 70))}...</div><div class="s">${dmy(w.date)} · ${w.words} chữ${w.minutes ? ` · ${w.minutes} phút` : ''}</div></div>${w.ai != null ? `<span class="chip ${safeOf(w.ai) >= 7.5 ? 'ok' : ''}">AI ${fmtB(w.ai)}</span>` : '<span class="chip warn">chưa chấm</span>'}</a>`).join('') : '<p class="small muted">Chưa có bài nào.</p>'}</div>
  <div class="card"><h2>Để lên band 8</h2><ul class="tips">
    <li>Task 2 tính điểm gấp đôi Task 1. Đừng để Task 1 ăn quá 20 phút.</li>
    <li>Task 1 phải có đoạn tổng quan (overview) nêu nét chính. Thiếu nó là Task Achievement khó qua 6.</li>
    <li>Task 2: trả lời đủ mọi vế của đề, quan điểm rõ từ mở bài tới kết. Mỗi đoạn một ý chính, giải thích sâu, có ví dụ cụ thể.</li>
    <li>Từ vựng band 8: từ ít gặp nhưng đúng kết hợp (collocation). Nhồi từ "kêu" cho có thì bị trừ.</li>
    <li>Phần lớn câu phải không lỗi. Lỗi nhỏ lặp lại (mạo từ, số ít số nhiều) kéo điểm xuống.</li>
    <li>Đừng học thuộc câu mẫu, giám khảo nhận ra và trừ điểm.</li>
    <li>Thi trên máy không có tự sửa chính tả, nên app đã tắt tự sửa khi chị viết. Màn hình thi có đếm chữ.</li>
    <li>Nên viết bằng laptop (mở cùng đường link) cho quen gõ phím như ngày thi. Xong chuyển dữ liệu qua iPhone bằng file sao lưu.</li>
  </ul></div>`;
  $('#wt', el).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; WTAB = +b.dataset.t; $$('#wt button', el).forEach(x => x.classList.toggle('on', x === b)); $('#wlist', el).innerHTML = list(); };
}

function promptText(p, task) { return `${p.text}\n${task === 1 ? T1_TAIL : T2_TAIL}`; }

function vWriter(el, id) {
  const own = id === 'own1' || id === 'own2', p = findPrompt(id), task = taskOf(id);
  if (!own && !p) { el.innerHTML = '<div class="card">Không tìm thấy đề này.</div>'; return; }
  const key = 'w:' + id;
  const d = DB.drafts[key] || (DB.drafts[key] = { text: '', acc: 0, start: 0, own: '', ai: '', crit: {}, fb: '' });
  const limit = task === 1 ? 1200 : 2400, minW = task === 1 ? 150 : 250;
  const crits = [task === 1 ? 'TA' : 'TR', 'CC', 'LR', 'GRA'];
  el.innerHTML = `
  <div class="sticky"><div class="card" id="tbox" style="margin:0"><div class="row between"><div><div class="timer">${mmss(limit)}</div><div class="small" id="wc"></div></div><div class="row"><button class="btn sm primary" data-tm="toggle">Bắt đầu</button><button class="btn sm" data-tm="reset">Làm lại</button></div></div></div></div>
  <div class="card">${own
    ? `<span class="chip">Task ${task} · đề ngoài</span><label for="own">Chép đề vào đây</label><textarea id="own" style="min-height:90px" placeholder="Gõ hoặc dán đề, ví dụ từ sách Cambridge">${esc(d.own)}</textarea>${task === 1 ? '<p class="note small" style="margin-top:8px">Đề có biểu đồ: khi dán lệnh chấm vào ChatGPT, bấm nút đính kèm và gửi kèm ảnh chụp biểu đồ.</p>' : ''}`
    : `<span class="chip">Task ${task} · ${esc(p.kind)}</span><p class="prompt">${esc(promptText(p, task))}</p>${task === 1 ? renderChart(p.chart) : ''}`}</div>
  <div class="card"><textarea class="essay" id="essay" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Viết bài ở đây. Bấm Bắt đầu ở trên để chạy đồng hồ.">${esc(d.text)}</textarea></div>
  <div class="card"><h2>Chấm bằng AI</h2>
    <p class="small">Bấm nút dưới: app chép sẵn lệnh chấm gồm đề, số liệu và bài của chị. Mở một trong ba trang, giữ ngón tay vào ô chat, chọn Dán rồi gửi.</p>
    <button class="btn primary block" id="copy">Chép lệnh chấm</button>
    <div class="row" style="margin-top:8px">${aiLinks()}</div>
    <details style="margin-top:8px"><summary>Xem lệnh chấm (chép tay nếu nút không chạy)</summary><textarea readonly id="ptxt" style="min-height:160px;font-size:13px"></textarea></details>
    <div class="hr"></div>
    <h3>Nhập điểm AI chấm</h3>
    <div class="grid4">${crits.map(c => `<div><label>${c}</label><select data-crit="${c}">${bandOpts(d.crit[c], '?')}</select></div>`).join('')}</div>
    <label for="ai">Band của bài</label><select id="ai">${bandOpts(d.ai, 'Chưa chấm')}</select>
    <p class="small" id="safe"></p>
    <label for="fb">Dán nhận xét của AI (không bắt buộc, để sau đọc lại)</label><textarea id="fb" style="min-height:90px">${esc(d.fb)}</textarea>
    <button class="btn primary block" id="save" style="margin-top:10px">Lưu bài</button>
    <button class="btn danger block" id="discard" style="margin-top:8px">Bỏ bài nháp này</button>
  </div>`;
  const paintWc = () => { const n = countWords(d.text); $('#wc', el).innerHTML = `${n} chữ ${n < minW ? `<span class="bad">(cần tối thiểu ${minW})</span>` : '<span class="ok">✓ đủ chữ</span>'}`; };
  const paintSafe = () => { const a = d.ai === '' ? null : +d.ai; $('#safe', el).innerHTML = a === null ? '' : `Điểm an toàn: <b>${fmtB(safeOf(a))}</b>. AI hay chấm dư khoảng 0.5 nên app trừ bớt khi tính điểm dự đoán.`; };
  const ptext = () => own ? d.own.trim() + (d.own.trim() ? '' : '') : promptText(p, task);
  const build = () => writingPrompt(task, ptext(), d.text, Math.round(elapsed(d) / 60000), own ? null : p.chart);
  paintWc(); paintSafe();
  bindTimer($('#tbox', el), d, limit, saveSoon);
  el.oninput = e => {
    const t = e.target;
    if (t.id === 'essay') { d.text = t.value; paintWc(); saveSoon(); }
    else if (t.id === 'own') { d.own = t.value; saveSoon(); }
    else if (t.id === 'fb') { d.fb = t.value; saveSoon(); }
  };
  el.onchange = e => {
    const t = e.target;
    if (t.dataset.crit) {
      d.crit[t.dataset.crit] = t.value;
      const vals = crits.map(c => d.crit[c]).filter(v => v !== '' && v !== undefined).map(Number);
      if (vals.length === 4) { d.ai = String(Math.floor(avg(vals) * 2 + 1e-9) / 2); $('#ai', el).value = d.ai; }
      paintSafe(); saveSoon();
    } else if (t.id === 'ai') { d.ai = t.value; paintSafe(); saveSoon(); }
  };
  $('#copy', el).onclick = async () => {
    if (!d.text.trim()) { toast('Chưa có bài để chấm'); return; }
    if (own && !d.own.trim()) { toast('Chép đề vào ô đề trước đã'); return; }
    const t = build(); $('#ptxt', el).value = t;
    toast(await copyText(t) ? 'Đã chép. Mở ChatGPT, Gemini hoặc Claude rồi dán vào.' : 'Không chép tự động được. Mở mục "Xem lệnh chấm" để chép tay.', 3200);
  };
  $('#save', el).onclick = () => {
    if (!d.text.trim()) { toast('Bài đang trống'); return; }
    if (own && !d.own.trim()) { toast('Chép đề vào ô đề trước đã'); return; }
    const rec = { id: uid(), ts: Date.now(), date: ymd(), task, pid: own ? null : id, ptext: ptext(), text: d.text, words: countWords(d.text),
      minutes: Math.round(elapsed(d) / 60000), ai: d.ai === '' ? null : +d.ai, crit: d.crit, fb: d.fb };
    DB.writings.push(rec); delete DB.drafts[key]; save(); toast('Đã lưu bài');
    location.hash = '#essay/' + rec.id;
  };
  $('#discard', el).onclick = () => { if (!confirm('Bỏ bài nháp này? Chữ đã viết sẽ mất.')) return; delete DB.drafts[key]; save(); location.hash = '#write'; };
}

function vEssay(el, id) {
  const w = DB.writings.find(x => x.id === id);
  if (!w) { el.innerHTML = '<div class="card">Không tìm thấy bài.</div>'; return; }
  const p = w.pid ? findPrompt(w.pid) : null;
  el.innerHTML = `
  <div class="card"><div class="row between"><span class="chip">Task ${w.task}</span><span class="small muted">${dmy(w.date)} · ${w.words} chữ${w.minutes ? ` · ${w.minutes} phút` : ''}</span></div><p class="prompt">${esc(w.ptext)}</p>${p && w.task === 1 ? renderChart(p.chart) : ''}</div>
  <div class="card"><h2>Bài của chị</h2><p class="prompt">${esc(w.text)}</p></div>
  <div class="card"><h2>Điểm</h2>
    <label for="ai">Band AI chấm</label><select id="ai">${bandOpts(nz(w.ai, ''), 'Chưa chấm')}</select>
    <p class="small" id="safe"></p>
    <label for="fb">Nhận xét của AI</label><textarea id="fb" style="min-height:140px">${esc(w.fb || '')}</textarea>
    <button class="btn soft block" id="copy" style="margin-top:10px">Chép lại lệnh chấm</button>
    <div class="row" style="margin-top:8px">${aiLinks()}</div>
    <div class="row" style="margin-top:10px"><button class="btn danger grow" id="del">Xóa bài</button><button class="btn primary grow" id="save">Lưu thay đổi</button></div>
  </div>`;
  const paintSafe = () => { const v = $('#ai', el).value; $('#safe', el).innerHTML = v === '' ? '' : `Điểm an toàn: <b>${fmtB(safeOf(+v))}</b>`; };
  paintSafe(); $('#ai', el).onchange = paintSafe;
  $('#copy', el).onclick = async () => { const t = writingPrompt(w.task, w.ptext, w.text, w.minutes, p ? p.chart : null); toast(await copyText(t) ? 'Đã chép lệnh chấm' : 'Không chép được'); };
  $('#save', el).onclick = () => { const v = $('#ai', el).value; w.ai = v === '' ? null : +v; w.fb = $('#fb', el).value; w.upd = Date.now(); save(); toast('Đã lưu'); };
  $('#del', el).onclick = () => { if (!confirm('Xóa hẳn bài này?')) return; DB.writings = DB.writings.filter(x => x.id !== id); save(); location.hash = '#write'; };
}

/* ---------- NÓI ---------- */
const SELF = [
  'Đủ âm cuối: -s, -ed, -t, -k (works, asked, light)',
  'Trọng âm từ đúng (eCOnomy, deVElopment, PHOtograph)',
  'Nhấn từ quan trọng trong câu, lướt từ phụ',
  'Nối âm tự nhiên (pick it up, an apple)',
  'Ngữ điệu có lên xuống, không đều đều',
  'Ngắt theo cụm ý, không ngắt giữa cụm',
  'Tốc độ vừa phải, không vội ở câu khó'
];

const Rec = { stream: null, mr: null, chunks: [], key: null, t0: 0, busy: false };
async function micEnsure() {
  if (Rec.stream && Rec.stream.active) return Rec.stream;
  if ('speechSynthesis' in window) speechSynthesis.cancel(); /* đang đọc câu hỏi thì ngưng, kẻo thu lẫn tiếng máy */
  Rec.busy = true; setAudioMode('play-and-record');
  try {
    try { Rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) {
      if (!e || e.name !== 'InvalidStateError') throw e;
      setAudioMode('auto'); Rec.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }
  } catch (e) { setAudioMode('playback'); throw e; } finally { Rec.busy = false; }
  return Rec.stream;
}
function micRelease() { if (Rec.stream) { Rec.stream.getTracks().forEach(t => t.stop()); Rec.stream = null; setAudioMode('playback'); } }
/* Nói đúng nguyên nhân, đừng đổ hết cho quyền micro */
function micError(e) {
  const n = (e && e.name) || '';
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Chưa cho phép dùng micro. Bấm lại và chọn Cho phép.';
  if (n === 'NotFoundError') return 'Không tìm thấy micro trên máy này.';
  return `Không mở được micro (${n || 'không rõ lỗi'}). Đóng hẳn app, mở lại rồi thử. Vẫn lỗi thì chụp màn hình này.`;
}
async function recStart(key) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Máy này chưa ghi âm được trong app'); return false; }
  try { await micEnsure(); } catch (e) { toast(micError(e), 5000); return false; }
  if (Rec.mr) await recStop();
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  const mr = type ? new MediaRecorder(Rec.stream, { mimeType: type }) : new MediaRecorder(Rec.stream);
  Rec.chunks = []; Rec.key = key; Rec.mr = mr; Rec.t0 = Date.now();
  mr.ondataavailable = e => { if (e.data && e.data.size) Rec.chunks.push(e.data); };
  mr.start(1000);
  return true;
}
function recStop() {
  return new Promise(res => {
    const mr = Rec.mr; if (!mr) { res(null); return; }
    const key = Rec.key, secs = Math.round((Date.now() - Rec.t0) / 1000), sp = SP;
    mr.onstop = async () => {
      const blob = new Blob(Rec.chunks, { type: mr.mimeType || 'audio/mp4' });
      Rec.mr = null; Rec.key = null;
      if (!sp || !blob.size) { res(null); return; }
      const id = 'a' + uid();
      try { await AudioDB.put(id, blob); } catch (e) { toast('Không lưu được bản ghi'); res(null); return; }
      const a = sp.answers[key] || (sp.answers[key] = { text: '' });
      if (a.audio) AudioDB.del(a.audio).catch(() => {});
      a.audio = id; a.secs = secs;
      if (SP === sp) saveSP();
      res(id);
    };
    mr.stop();
  });
}
const audioURLs = [];
async function loadAudios(root) {
  for (const au of $$('audio[data-audio]', root)) {
    if (au.src) continue;
    try { const b = await AudioDB.get(au.dataset.audio); if (b) { const u = URL.createObjectURL(b); audioURLs.push(u); au.src = u; } } catch (e) { /* bỏ qua */ }
  }
}
const freeAudios = () => audioURLs.splice(0).forEach(u => URL.revokeObjectURL(u));

let SP = null;
function newSP(mode) {
  const sp = { id: uid(), mode, answers: {}, notes: '', p2s: 'idle', prepAt: 0, talkAt: 0, p2secs: 0, ai: '', crit: {}, fb: '', self: {} };
  if (mode === 'p1' || mode === 'full') { const t = pick(PART1); sp.p1 = { topic: t.topic, q: t.q.slice() }; }
  if (mode === 'p23' || mode === 'full') { const c = pick(PART2); sp.p2 = { id: c.id, card: c.card, bullets: c.bullets.slice(), explain: c.explain }; sp.p3 = c.p3.slice(); }
  return sp;
}
function saveSP() { DB.drafts.sp = SP; saveSoon(); }
function discardSP() {
  if (!SP) return;
  Object.values(SP.answers).forEach(a => { if (a.audio) AudioDB.del(a.audio).catch(() => {}); });
  SP = null; delete DB.drafts.sp; save();
}
const ansOf = (sp, k) => ({ text: (sp.answers[k] && sp.answers[k].text) || '', audio: (sp.answers[k] && sp.answers[k].audio) || null, secs: (sp.answers[k] && sp.answers[k].secs) || 0 });
function spItems(sp) {
  const out = [];
  if (sp.p1) sp.p1.q.forEach((q, i) => out.push({ part: 'Part 1', q, ...ansOf(sp, 'p1-' + i) }));
  if (sp.p2) { const a = ansOf(sp, 'p2'); out.push({ part: 'Part 2', q: `${sp.p2.card} You should say: ${sp.p2.bullets.join('; ')}; ${sp.p2.explain}`, ...a, secs: sp.p2secs || a.secs }); }
  if (sp.p3) sp.p3.forEach((q, i) => out.push({ part: 'Part 3', q, ...ansOf(sp, 'p3-' + i) }));
  return out;
}
function speakingPrompt(items) {
  const ans = items.filter(x => x.text.trim());
  if (!ans.length) return '';
  return [
    'You are a strict, experienced IELTS Speaking examiner. Below are transcripts of a candidate\'s answers in an IELTS Speaking practice session. The transcripts come from phone dictation, so ignore punctuation, capital letters and obvious dictation errors.',
    'The candidate is aiming for band 8.0 and wants honest, conservative marking. If you are unsure between two bands, give the lower one.',
    'Assess only what a transcript can show: Fluency and Coherence (from organisation, linking, development and length; you cannot hear hesitation), Lexical Resource, and Grammatical Range and Accuracy. Do NOT give a Pronunciation band.',
    '',
    'Return, in English and concisely:',
    '1. A band for each of the three criteria, each with a one-line reason quoting the candidate.',
    '2. An estimated band based on these three criteria only.',
    '3. The 3 to 5 changes that would most move these answers towards band 8, each with the candidate\'s words and a natural upgraded version (spoken style, not written style).',
    '4. For Part 3 answers: is there enough depth (reason, example, comparison, speculation)? How should each one be extended?',
    '5. Grammar and word-choice errors as a list: original → correction.',
    '',
    'TRANSCRIPTS:',
    ''
  ].join('\n') + ans.map(x => `[${x.part}] Q: ${x.q}${x.secs ? ` (spoken for about ${x.secs} seconds)` : ''}\nA: ${x.text.trim()}`).join('\n\n');
}

function vSpeak(el) {
  const hist = DB.speakings.slice().sort((a, b) => b.ts - a.ts);
  const draft = DB.drafts.sp;
  el.innerHTML = `
  ${draft ? `<div class="card"><h2>Buổi nói đang dở</h2><a class="item" href="#speaker/${draft.mode}"><div class="grow"><div class="t">${esc(draft.p2 ? draft.p2.card : 'Part 1: ' + draft.p1.topic)}</div><div class="s">Bấm để làm tiếp</div></div><span class="arrow">›</span></a></div>` : ''}
  <div class="card"><h2>Luyện nói</h2>
    <p class="small">Thi Nói là gặp giám khảo thật, thi trên máy cũng vậy. App bấm giờ như ngày thi và ghi âm để chị nghe lại.</p>
    <a class="btn primary block" href="#speaker/full">Thi thử đủ 3 phần (11 đến 14 phút)</a>
    <div class="row" style="margin-top:8px"><a class="btn soft grow" href="#speaker/p1">Chỉ Part 1</a><a class="btn soft grow" href="#speaker/p23">Part 2 + 3</a></div>
  </div>
  <div class="card"><h2>Buổi nói đã lưu</h2>${hist.length ? hist.map(s => `<a class="item" href="#talk/${s.id}"><div class="grow"><div class="t">${esc(s.title)}</div><div class="s">${dmy(s.date)} · ${s.mode === 'full' ? 'đủ 3 phần' : s.mode === 'p1' ? 'Part 1' : 'Part 2 + 3'}</div></div>${s.ai != null ? `<span class="chip ${safeOf(s.ai) >= 7.5 ? 'ok' : ''}">AI ${fmtB(s.ai)}</span>` : '<span class="chip warn">chưa chấm</span>'}</a>`).join('') : '<p class="small muted">Chưa có buổi nào.</p>'}</div>
  <div class="card"><h2>Để lên band 8</h2><ul class="tips">
    <li>Part 1: trả lời 2 đến 3 câu, có lý do hoặc ví dụ. Đừng học thuộc.</li>
    <li>Part 2: nói gần đủ 2 phút. Ghi chú 1 phút bằng từ khóa, không viết câu.</li>
    <li>Part 3 là chỗ phân biệt 7 với 8: nêu ý, giải thích, ví dụ, so sánh, rồi dự đoán ("I suspect...", "it may well be that...").</li>
    <li>Ngập ngừng vì đang nghĩ ý thì không sao. Ngập ngừng vì kiếm từ thì bị trừ.</li>
    <li>Thành ngữ chỉ dùng khi tự nhiên. Dùng sai còn tệ hơn không dùng.</li>
  </ul></div>
  <div class="card"><h2>Tự soi phát âm</h2><p class="small muted">AI chỉ đọc chữ nên không chấm được phát âm. Nghe lại bản ghi, soi theo mấy điểm này (người Việt hay hụt nhất là âm cuối):</p><ul class="tips">${SELF.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
}

function recHTML(key) {
  const a = (SP && SP.answers[key]) || {}, on = Rec.key === key;
  return `<div class="rec" data-rec="${key}"><button class="btn sm ${on ? 'danger' : ''}" data-act="rec">${on ? '■ Dừng' : (a.audio ? '● Ghi lại' : '● Ghi âm')}</button><span class="tiny muted" data-recst>${on ? '<span class="dot"></span> đang ghi' : (a.secs ? a.secs + ' giây' : '')}</span>${a.audio && !on ? `<audio controls preload="metadata" data-audio="${a.audio}"></audio>` : ''}</div>`;
}
function qBlock(key, q) {
  return `<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="row" style="flex-wrap:nowrap;align-items:flex-start"><b class="grow">${esc(q)}</b><button class="btn sm soft" data-say="${esc(q)}" aria-label="Nghe câu hỏi">🔊</button></div>${recHTML(key)}<textarea data-txt="${key}" style="min-height:76px" placeholder="Chữ của câu trả lời: bấm 🎤 trên bàn phím rồi nói, hoặc gõ">${esc(ansOf(SP, key).text)}</textarea></div>`;
}

function vSpeaker(el, mode) {
  if (!['p1', 'p23', 'full'].includes(mode)) mode = 'full';
  if (!SP && DB.drafts.sp) SP = DB.drafts.sp;
  if (SP && SP.mode !== mode) {
    const busy = Object.values(SP.answers).some(a => a.text || a.audio);
    if (busy && !confirm('Đang có buổi nói dở. Bỏ buổi đó để bắt đầu buổi mới?')) { location.hash = '#speaker/' + SP.mode; return; }
    discardSP();
  }
  if (!SP) { SP = newSP(mode); saveSP(); }
  const sp = SP, crits = ['FC', 'LR', 'GRA'];
  const parts = [];
  if (sp.p1) parts.push(`<div class="card"><h2>Part 1 · ${esc(sp.p1.topic)}</h2><p class="small muted">Mỗi câu khoảng 20 đến 30 giây: trả lời thẳng, thêm lý do hoặc ví dụ.</p>${sp.p1.q.map((q, i) => qBlock('p1-' + i, q)).join('')}</div>`);
  if (sp.p2) parts.push(`<div class="card"><h2>Part 2 · thẻ đề</h2>
    <div class="cue"><b>${esc(sp.p2.card)}</b><div class="small" style="margin-top:4px">You should say:</div><ul>${sp.p2.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul><div>${esc(sp.p2.explain)}</div></div>
    <div id="p2ctl" style="margin-top:10px"></div>
    <label for="notes">Ghi chú 1 phút (từ khóa thôi, đừng viết câu)</label><textarea id="notes" style="min-height:70px">${esc(sp.notes)}</textarea>
    ${recHTML('p2')}
    <textarea data-txt="p2" style="min-height:120px" placeholder="Chữ của bài nói 2 phút: bấm 🎤 trên bàn phím rồi nói lại">${esc(ansOf(sp, 'p2').text)}</textarea></div>`);
  if (sp.p3) parts.push(`<div class="card"><h2>Part 3 · thảo luận</h2><p class="small muted">Mỗi câu khoảng 45 giây đến 1 phút: ý chính, giải thích, ví dụ, so sánh hoặc dự đoán.</p>${sp.p3.map((q, i) => qBlock('p3-' + i, q)).join('')}</div>`);
  el.innerHTML = `
  <div class="note blue small" style="margin-bottom:14px"><b>Cách luyện:</b> bấm Ghi âm rồi trả lời như đi thi, nghe lại để soi phát âm. Muốn AI chấm thì cần chữ: bấm vào ô chữ, bấm nút 🎤 trên bàn phím iPhone và nói lại câu trả lời.</div>
  <div class="row" style="margin-bottom:12px"><button class="btn sm" id="swap">Đổi đề khác</button></div>
  ${parts.join('')}
  <div class="card"><h2>Chấm bằng AI</h2>
    <p class="small">AI chỉ đọc được chữ nên <b>không chấm phát âm</b>. Điểm dưới đây là ước theo 3 tiêu chí còn lại.</p>
    <button class="btn primary block" id="copyS">Chép lệnh chấm</button>
    <div class="row" style="margin-top:8px">${aiLinks()}</div>
    <details style="margin-top:8px"><summary>Xem lệnh chấm</summary><textarea readonly id="ptxtS" style="min-height:160px;font-size:13px"></textarea></details>
    <div class="hr"></div><h3>Nhập điểm AI chấm</h3>
    <div class="grid4" style="grid-template-columns:repeat(3,1fr)">${crits.map(c => `<div><label>${c}</label><select data-crit="${c}">${bandOpts(sp.crit[c], '?')}</select></div>`).join('')}</div>
    <label for="aiS">Band ước (chưa tính phát âm)</label><select id="aiS">${bandOpts(sp.ai, 'Chưa chấm')}</select>
    <p class="small" id="safeS"></p>
    <label for="fbS">Dán nhận xét của AI (không bắt buộc)</label><textarea id="fbS" style="min-height:90px">${esc(sp.fb)}</textarea>
    <h3>Tự soi phát âm (nghe lại bản ghi)</h3>${SELF.map((s, i) => `<label class="check"><input type="checkbox" data-self="${i}" ${sp.self[i] ? 'checked' : ''}> ${esc(s)}</label>`).join('')}
    <button class="btn primary block" id="saveS" style="margin-top:10px">Lưu buổi nói</button>
    <button class="btn danger block" id="discardS" style="margin-top:8px">Bỏ buổi này</button>
  </div>`;
  loadAudios(el);
  const paintSafe = () => { $('#safeS', el).innerHTML = sp.ai === '' ? '' : `Điểm an toàn: <b>${fmtB(safeOf(+sp.ai))}</b>`; };
  paintSafe();
  const paintRec = key => { const box = $(`[data-rec="${key}"]`, el); if (box) { box.outerHTML = recHTML(key); loadAudios(el); } };

  let p2State = null;
  const paintP2 = () => {
    const box = $('#p2ctl', el); if (!box) return;
    if (sp.p2s === p2State) return; p2State = sp.p2s;
    if (sp.p2s === 'idle') box.innerHTML = `<button class="btn primary block" data-p2="start">Bắt đầu 1 phút chuẩn bị</button><p class="tiny muted">Hết 1 phút app tự ghi âm, tới 2:00 tự dừng như giám khảo cắt lời.</p>`;
    else if (sp.p2s === 'prep') box.innerHTML = `<div class="row between"><div><div class="small muted">Chuẩn bị</div><div class="timer" id="p2t">1:00</div></div><button class="btn primary" data-p2="talk">Nói luôn</button></div>`;
    else if (sp.p2s === 'talk') box.innerHTML = `<div class="row between"><div><div class="small muted"><span class="dot"></span> Đang nói, mục tiêu gần 2 phút</div><div class="timer" id="p2t">0:00</div></div><button class="btn" data-p2="stop">Dừng</button></div>`;
    else box.innerHTML = `<div class="row between"><span class="${sp.p2secs >= 100 ? 'ok' : 'warn'}">Xong Part 2: ${sp.p2secs} giây${sp.p2secs < 100 ? '. Band 8 nên nói gần đủ 2 phút.' : '.'}</span><button class="btn sm" data-p2="again">Làm lại</button></div>`;
  };
  const goTalk = async () => {
    sp.p2s = 'talk'; sp.talkAt = Date.now(); saveSP(); paintP2();
    if (await recStart('p2')) paintRec('p2');
  };
  const stopTalk = async () => {
    sp.p2secs = Math.min(120, Math.round((Date.now() - sp.talkAt) / 1000));
    sp.p2s = 'done'; saveSP(); paintP2();
    if (Rec.key === 'p2') { await recStop(); paintRec('p2'); }
  };
  const tick = () => {
    if (sp.p2s === 'prep') { const left = 60 - (Date.now() - sp.prepAt) / 1000; if (left <= 0) goTalk(); else { const t = $('#p2t', el); if (t) t.textContent = mmss(left); } }
    else if (sp.p2s === 'talk') { const e = (Date.now() - sp.talkAt) / 1000; if (e >= 120) { toast('Hết 2 phút'); stopTalk(); } else { const t = $('#p2t', el); if (t) t.textContent = `${mmss(e)} / 2:00`; } }
    if (Rec.key) { const s = $(`[data-rec="${Rec.key}"] [data-recst]`, el); if (s) s.innerHTML = `<span class="dot"></span> đang ghi ${Math.round((Date.now() - Rec.t0) / 1000)} giây`; }
  };
  paintP2();
  const iv = setInterval(tick, 250);
  onLeave(() => { clearInterval(iv); if (Rec.mr) recStop().then(micRelease); else micRelease(); freeAudios(); if ('speechSynthesis' in window) speechSynthesis.cancel(); });

  el.onclick = async e => {
    const t = e.target;
    const say = t.closest('[data-say]'); if (say) { speak(say.dataset.say); return; }
    const rb = t.closest('[data-act="rec"]');
    if (rb) {
      const key = rb.closest('[data-rec]').dataset.rec;
      if (Rec.key === key) { await recStop(); paintRec(key); return; }
      if (Rec.key) { const k = Rec.key; await recStop(); paintRec(k); }
      if (await recStart(key)) paintRec(key);
      return;
    }
    const p2 = t.closest('[data-p2]');
    if (p2) {
      const a = p2.dataset.p2;
      if (a === 'start') { try { await micEnsure(); } catch (err) { toast(micError(err) + ' Đồng hồ vẫn chạy nhưng không ghi âm.', 5000); } sp.p2s = 'prep'; sp.prepAt = Date.now(); saveSP(); paintP2(); }
      else if (a === 'talk') goTalk();
      else if (a === 'stop') stopTalk();
      else if (a === 'again') { sp.p2s = 'idle'; sp.p2secs = 0; saveSP(); paintP2(); }
      return;
    }
    if (t.id === 'swap') { if (!confirm('Đổi sang đề khác? Bài nói đang làm sẽ bỏ.')) return; discardSP(); SP = newSP(mode); saveSP(); route(); return; }
    if (t.id === 'copyS') {
      const txt = speakingPrompt(spItems(sp));
      if (!txt) { toast('Chưa có câu trả lời bằng chữ nào. Bấm 🎤 trên bàn phím để nói ra chữ.', 3200); return; }
      $('#ptxtS', el).value = txt;
      toast(await copyText(txt) ? 'Đã chép. Mở ChatGPT, Gemini hoặc Claude rồi dán vào.' : 'Không chép tự động được. Mở mục "Xem lệnh chấm" để chép tay.', 3200);
      return;
    }
    if (t.id === 'saveS') {
      if (Rec.key) { const k = Rec.key; await recStop(); paintRec(k); }
      const items = spItems(sp);
      if (!items.some(x => x.text.trim() || x.audio)) { toast('Chưa có câu trả lời nào'); return; }
      const rec = { id: sp.id, ts: Date.now(), date: ymd(), mode: sp.mode, title: sp.p2 ? sp.p2.card : 'Part 1: ' + sp.p1.topic, items,
        ai: sp.ai === '' ? null : +sp.ai, crit: sp.crit, fb: sp.fb, self: sp.self };
      DB.speakings.push(rec); SP = null; delete DB.drafts.sp; save(); toast('Đã lưu buổi nói');
      location.hash = '#talk/' + rec.id; return;
    }
    if (t.id === 'discardS') { if (!confirm('Bỏ buổi này? Bản ghi âm cũng xóa luôn.')) return; if (Rec.mr) await recStop(); discardSP(); location.hash = '#speak'; }
  };
  el.oninput = e => {
    const t = e.target;
    if (t.dataset.txt) { const a = sp.answers[t.dataset.txt] || (sp.answers[t.dataset.txt] = { text: '' }); a.text = t.value; saveSP(); }
    else if (t.id === 'notes') { sp.notes = t.value; saveSP(); }
    else if (t.id === 'fbS') { sp.fb = t.value; saveSP(); }
  };
  el.onchange = e => {
    const t = e.target;
    if (t.dataset.crit) {
      sp.crit[t.dataset.crit] = t.value;
      const vals = crits.map(c => sp.crit[c]).filter(v => v !== '' && v !== undefined).map(Number);
      if (vals.length === 3) { sp.ai = String(Math.floor(avg(vals) * 2 + 1e-9) / 2); $('#aiS', el).value = sp.ai; }
      paintSafe(); saveSP();
    } else if (t.id === 'aiS') { sp.ai = t.value; paintSafe(); saveSP(); }
    else if (t.dataset.self !== undefined) { sp.self[t.dataset.self] = t.checked; saveSP(); }
  };
}

function vTalk(el, id) {
  const s = DB.speakings.find(x => x.id === id);
  if (!s) { el.innerHTML = '<div class="card">Không tìm thấy buổi nói.</div>'; return; }
  const selfOk = Object.values(s.self || {}).filter(Boolean).length;
  el.innerHTML = `
  <div class="card"><div class="row between"><span class="chip">${s.mode === 'full' ? 'Đủ 3 phần' : s.mode === 'p1' ? 'Part 1' : 'Part 2 + 3'}</span><span class="small muted">${dmy(s.date)}</span></div>
    ${s.items.filter(x => x.text || x.audio).map(x => `<div style="padding:10px 0;border-top:1px solid var(--line);margin-top:8px"><div class="small muted">${x.part}</div><b>${esc(x.q)}</b>${x.audio ? `<div class="rec"><audio controls preload="metadata" data-audio="${x.audio}"></audio>${x.secs ? `<span class="tiny muted">${x.secs} giây</span>` : ''}</div>` : ''}${x.text ? `<p class="small">${esc(x.text)}</p>` : ''}</div>`).join('')}</div>
  <div class="card"><h2>Điểm</h2>
    <label for="ai">Band ước AI chấm (chưa tính phát âm)</label><select id="ai">${bandOpts(nz(s.ai, ''), 'Chưa chấm')}</select>
    <p class="small" id="safe"></p>
    <p class="small muted">Tự soi phát âm: đạt ${selfOk}/${SELF.length} điểm.</p>
    <label for="fb">Nhận xét của AI</label><textarea id="fb" style="min-height:140px">${esc(s.fb || '')}</textarea>
    <button class="btn soft block" id="copy" style="margin-top:10px">Chép lại lệnh chấm</button>
    <div class="row" style="margin-top:8px">${aiLinks()}</div>
    <div class="row" style="margin-top:10px"><button class="btn danger grow" id="del">Xóa buổi này</button><button class="btn primary grow" id="save">Lưu thay đổi</button></div>
  </div>`;
  loadAudios(el); onLeave(freeAudios);
  const paintSafe = () => { const v = $('#ai', el).value; $('#safe', el).innerHTML = v === '' ? '' : `Điểm an toàn: <b>${fmtB(safeOf(+v))}</b>`; };
  paintSafe(); $('#ai', el).onchange = paintSafe;
  $('#copy', el).onclick = async () => { const t = speakingPrompt(s.items); if (!t) { toast('Buổi này không có chữ để chấm'); return; } toast(await copyText(t) ? 'Đã chép lệnh chấm' : 'Không chép được'); };
  $('#save', el).onclick = () => { const v = $('#ai', el).value; s.ai = v === '' ? null : +v; s.fb = $('#fb', el).value; s.upd = Date.now(); save(); toast('Đã lưu'); };
  $('#del', el).onclick = () => {
    if (!confirm('Xóa hẳn buổi nói này và bản ghi âm?')) return;
    s.items.forEach(x => { if (x.audio) AudioDB.del(x.audio).catch(() => {}); });
    DB.speakings = DB.speakings.filter(x => x.id !== id); save(); location.hash = '#speak';
  };
}

/* ---------- SỔ LỖI ---------- */
function addError(skill, kind, what, fix, src) {
  DB.errors.push({ id: uid(), ts: Date.now(), date: ymd(), skill, kind, what, fix: fix || '', src: src || '', learned: false, reviews: 0 });
}
let EF = { skill: 'all', hide: true };
let RV = null;
function errItem(e) {
  return `<div class="item" style="align-items:flex-start"><div class="grow"><div class="row"><span class="chip">${SKILL_NAME[e.skill]}</span><span class="small muted">${esc(e.kind)}</span>${e.learned ? '<span class="chip ok">đã thuộc</span>' : ''}</div><div class="t" style="margin-top:4px">${esc(e.what)}</div>${e.fix ? `<div class="small">→ ${esc(e.fix)}</div>` : ''}<div class="tiny muted">${dmy(e.date)}${e.src ? ' · ' + esc(e.src) : ''}</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm" data-learn="${e.id}">${e.learned ? 'Chưa thuộc' : 'Thuộc rồi'}</button><button class="btn sm danger" data-del="${e.id}">Xóa</button></div></div>`;
}
function vErrors(el, arg) {
  RV = null;
  const list = DB.errors.filter(e => (EF.skill === 'all' || e.skill === EF.skill) && (!EF.hide || !e.learned)).sort((a, b) => b.ts - a.ts);
  el.innerHTML = `
  <div class="card"><details ${arg === 'new' || !DB.errors.length ? 'open' : ''}><summary>+ Ghi lỗi mới</summary>
    <label for="eSkill">Kỹ năng</label><select id="eSkill">${opts(['L', 'R', 'W', 'S'].map(k => [k, SKILL_NAME[k]]), 'R')}</select>
    <label for="eKind">Dạng lỗi</label><select id="eKind"></select>
    <label for="eWhat">Sai chỗ nào</label><textarea id="eWhat" style="min-height:70px" placeholder="VD: Câu 23 chọn Not Given, đáp án False vì bài viết 'rarely'"></textarea>
    <label for="eFix">Lần sau làm sao cho đúng</label><textarea id="eFix" style="min-height:70px" placeholder="VD: Gặp từ chỉ mức độ (rarely, always) thì so kỹ, ngược nghĩa là False"></textarea>
    <label for="eSrc">Nguồn (không bắt buộc)</label><input id="eSrc" placeholder="VD: Cambridge 18, Test 1">
    <button class="btn primary block" id="eAdd" style="margin-top:10px">Lưu lỗi</button></details></div>
  <div class="card">
    <div class="seg" id="ef">${[['all', 'Tất cả'], ['L', 'Nghe'], ['R', 'Đọc'], ['W', 'Viết'], ['S', 'Nói']].map(([k, l]) => `<button data-k="${k}" class="${EF.skill === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="eHide" ${EF.hide ? 'checked' : ''}> Ẩn lỗi đã thuộc</label>
    ${DB.errors.some(e => !e.learned) ? '<a class="btn soft block" href="#review" style="margin:6px 0">Ôn nhanh các lỗi chưa thuộc</a>' : ''}
    <div>${list.length ? list.map(errItem).join('') : '<p class="muted small">Chưa có lỗi nào ở đây.</p>'}</div>
  </div>`;
  const fillKinds = () => { $('#eKind', el).innerHTML = opts(KINDS[$('#eSkill', el).value]); };
  fillKinds(); $('#eSkill', el).onchange = fillKinds;
  $('#eAdd', el).onclick = () => {
    const what = $('#eWhat', el).value.trim(); if (!what) { toast('Ghi chỗ sai trước đã'); return; }
    addError($('#eSkill', el).value, $('#eKind', el).value, what, $('#eFix', el).value.trim(), $('#eSrc', el).value.trim());
    save(); toast('Đã ghi lỗi'); location.hash = '#errors'; route();
  };
  $('#ef', el).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { EF.skill = b.dataset.k; route(); } };
  $('#eHide', el).onchange = e => { EF.hide = e.target.checked; route(); };
  el.onclick = e => {
    const l = e.target.closest('[data-learn]'), d = e.target.closest('[data-del]');
    if (l) { const x = DB.errors.find(v => v.id === l.dataset.learn); if (x) { x.learned = !x.learned; x.upd = Date.now(); save(); route(); } }
    if (d && confirm('Xóa lỗi này?')) { DB.errors = DB.errors.filter(v => v.id !== d.dataset.del); save(); route(); }
  };
}
function vReview(el) {
  if (!RV) RV = { ids: shuffle(DB.errors.filter(e => !e.learned).map(e => e.id)), i: 0, show: false, got: 0 };
  const e = DB.errors.find(x => x.id === RV.ids[RV.i]);
  if (!e) {
    el.innerHTML = `<div class="card"><h2>Xong lượt ôn</h2><p>Nhớ ${RV.got}/${RV.ids.length} lỗi.</p><a class="btn primary block" href="#errors">Về sổ lỗi</a></div>`;
    RV = null; return;
  }
  el.innerHTML = `<div class="card"><div class="row between"><span class="chip">${SKILL_NAME[e.skill]} · ${esc(e.kind)}</span><span class="small muted">${RV.i + 1}/${RV.ids.length}</span></div>
    <div class="flash" style="margin-top:10px"><p><b>${esc(e.what)}</b></p>${RV.show ? `<div class="hr"></div><p>→ ${esc(e.fix || '(chưa ghi cách sửa)')}</p>` : '<p class="muted small">Nhớ lại thử: lần sau làm sao cho đúng?</p>'}</div>
    ${RV.show ? '<div class="row" style="margin-top:10px"><button class="btn grow" id="no">Chưa nhớ</button><button class="btn primary grow" id="yes">Nhớ rồi</button></div><p class="tiny muted">Nhớ 3 lần thì tự chuyển qua "đã thuộc".</p>' : '<button class="btn primary block" id="show" style="margin-top:10px">Xem cách sửa</button>'}</div>`;
  const next = () => { RV.i++; RV.show = false; route(); };
  if ($('#show', el)) $('#show', el).onclick = () => { RV.show = true; route(); };
  if ($('#yes', el)) $('#yes', el).onclick = () => { e.reviews = (e.reviews || 0) + 1; if (e.reviews >= 3) e.learned = true; e.upd = Date.now(); RV.got++; save(); next(); };
  if ($('#no', el)) $('#no', el).onclick = () => { e.reviews = 0; e.upd = Date.now(); save(); next(); };
}

/* ---------- CÀI ĐẶT + SAO LƯU ---------- */
async function exportBackup() {
  const data = JSON.stringify({ app: 'ielts8', exported: new Date().toISOString(), db: DB });
  const name = `ielts8-saoluu-${ymd()}.json`;
  const file = new File([data], name, { type: 'application/json' });
  const done = () => { DB.settings.lastBackup = Date.now(); save(); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); done(); toast('Đã lưu file sao lưu'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  done(); toast('Đã tải file sao lưu');
}
function mergeDB(inc) {
  ['tests', 'writings', 'speakings', 'drills', 'lparts', 'errors'].forEach(k => {
    const map = new Map(DB[k].map(x => [x.id, x]));
    (inc[k] || []).forEach(x => {
      if (!x || !x.id) return;
      const cur = map.get(x.id);
      if (!cur || (x.upd || x.ts || 0) >= (cur.upd || cur.ts || 0)) map.set(x.id, x);
    });
    DB[k] = [...map.values()];
  });
  const s = inc.settings || {};
  if (!DB.settings.examDate && s.examDate) DB.settings.examDate = s.examDate;
  if (s.startDate && (!DB.settings.startDate || s.startDate < DB.settings.startDate)) DB.settings.startDate = s.startDate;
}
function vSettings(el) {
  const s = DB.settings;
  el.innerHTML = `
  <div class="card"><h2>Ngày tháng</h2>
    <label for="exam">Ngày thi</label><input type="date" id="exam" value="${esc(s.examDate)}">
    <label for="start">Ngày bắt đầu lộ trình (tuần 1)</label><input type="date" id="start" value="${esc(s.startDate)}">
  </div>
  ${voiceBox().replace('<details>', '<details open>')}
  <div class="card"><h2>Sao lưu</h2>
    <p class="small">Dữ liệu chỉ nằm trong máy này, không ai xem được. Lỡ xóa app là mất, nên mỗi tuần lưu 1 file (gửi vào Zalo của mình hay lưu vào Tệp đều được).</p>
    <p class="small muted">${s.lastBackup ? `Lần cuối: ${dmy(ymd(new Date(s.lastBackup)))}` : 'Chưa sao lưu lần nào.'} Bản ghi âm không nằm trong file sao lưu.</p>
    <button class="btn primary block" id="exp">Lưu file sao lưu</button>
    <label for="imp" class="btn soft block" style="margin-top:8px;color:var(--brand)">Mở file sao lưu (gộp vào máy này)</label>
    <input type="file" id="imp" accept=".json,application/json" style="display:none">
    <p class="tiny muted">Viết bài trên laptop xong thì lưu file ở laptop, mở file đó trên iPhone là điểm gộp về một chỗ.</p>
  </div>
  <div class="card"><h2>App</h2>
    <p class="small">Phiên bản ${APP_VERSION}. Chạy offline sau khi cài. Không đăng nhập, không gửi dữ liệu đi đâu.</p>
    <button class="btn soft block" id="upd">Kiểm bản mới</button>
    <button class="btn danger block" id="wipe" style="margin-top:8px">Xóa toàn bộ dữ liệu</button>
  </div>`;
  $('#exam', el).onchange = e => { s.examDate = e.target.value; save(); toast('Đã lưu ngày thi'); };
  $('#start', el).onchange = e => { if (e.target.value) { s.startDate = e.target.value; save(); toast('Đã lưu ngày bắt đầu'); } };
  bindVoiceBox(el);
  $('#exp', el).onclick = exportBackup;
  $('#imp', el).onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result), inc = j.db || j;
        if (!inc || !inc.v) throw new Error('bad');
        if (!confirm('Gộp dữ liệu trong file vào máy này? Dữ liệu đang có vẫn giữ nguyên.')) return;
        mergeDB(inc); save(); toast('Đã gộp xong'); location.hash = '#home';
      } catch (err) { toast('File này không phải file sao lưu của app'); }
    };
    r.readAsText(f);
  };
  $('#upd', el).onclick = async () => {
    if (!('serviceWorker' in navigator)) { toast('Máy này không hỗ trợ'); return; }
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) { toast('App chưa cài chế độ offline'); return; }
    try { await reg.update(); toast(reg.waiting || reg.installing ? 'Có bản mới, đang tải' : 'Đang dùng bản mới nhất'); } catch (e) { toast('Không có mạng để kiểm'); }
  };
  $('#wipe', el).onclick = async () => {
    if (!confirm('Xóa TOÀN BỘ điểm, bài viết, sổ lỗi trong máy này?')) return;
    if (!confirm('Chắc chắn chưa? Xóa rồi không lấy lại được (trừ khi có file sao lưu).')) return;
    try { const db = await AudioDB.open(); db.close(); AudioDB.db = null; indexedDB.deleteDatabase('ielts8-audio'); } catch (e) { /* bỏ qua */ }
    DB = blank(); save(); SP = null; DR = null; toast('Đã xóa'); location.hash = '#home'; route();
  };
}

/* ---------- khởi động ---------- */
if (!DB.settings.startDate) DB.settings.startDate = ymd();
save();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
route();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let waitingSW = null;
  const showUpdate = w => { waitingSW = w; $('#update').hidden = false; };
  $('#doUpdate').onclick = () => { if (waitingSW) waitingSW.postMessage('skipWaiting'); };
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(w); });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}

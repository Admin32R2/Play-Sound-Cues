'use strict';

/* =========================================================
   Play Sound Cues: a small cue-list player
   ========================================================= */

const STORAGE_KEY = 'playSoundCues.v1';
const RESERVED_KEYS = new Set(['F', 'N']);           // used by Fade / Next
const HOTKEY_POOL = 'QWERTYUIOPASDGHJKLZXCVBM1234567890'.split('');
const WARN_SECONDS = 3;                               // bar turns red near the end
const END = null;                                     // selection id for "-- List End --"

const audioCue = (id, q, hot, desc, file, fadeOut, stopAt = null) => ({
  id, q, hot, desc, type: 'audio', src: 'sounds/' + file,
  enabled: true, fadeOut, stopAt, vol: 0,
});
const memoCue = (id, q, desc, notes) => ({ id, q, hot: '', desc, type: 'memo', enabled: true, notes });

// Default list, taken from the Multiplay cue list (Play Sound Cues.mpp)
const DEFAULT_CUES = [
  audioCue('d1', '1', 'Q', 'S1 News Report - MTRCB intro', '01-news-report-intro.mp3', 2000),
  audioCue('d2', '2', 'W', 'S1 - Censor BEEP (disclaimer)', '02-censor-beep.mp3', 300),
  audioCue('d3', '3', 'E', 'S1 - MTRCB intro (closing)', '03-mtrcb-intro.mp3', 2000),
  audioCue('d4', '4', 'R', 'S2 Introduction - School bell', '03-school-bell.wav', 1000),
  audioCue('d17', '4.1', 'J', 'S2 - Voice over', '10-vo-scene-2.m4a', 500),
  audioCue('d5', '5', 'T', 'S2 - Runway music (MC rampa)', '04-runway-music.mp3', 2000),
  audioCue('d6', '6.1', 'G', 'S3 - Flashback', '08-flashback.mp3', 500),
  audioCue('d16', '6.2', 'H', 'S3 - End of flashback', '09-end-of-flashback.mp3', 500),
  audioCue('d18', '7-8.0', 'K', 'S4 - Voice over', '11-vo-scene-4.m4a', 500),
  audioCue('d7', '7-8.1', 'Y', 'S4 Chat - Typing (line 1)', '05-typing.mp3', 500, 3000),
  audioCue('d8', '7-8.2', 'U', 'S4 Chat - Notification (line 1)', '06-chat-notification.mp3', 300),
  audioCue('d9', '7-8.3', 'I', 'S4 Chat - Typing (line 2)', '05-typing.mp3', 500, 3000),
  audioCue('d10', '7-8.4', 'O', 'S4 Chat - Notification (line 2)', '06-chat-notification.mp3', 300),
  audioCue('d11', '7-8.5', 'P', 'S4 Chat - Typing (line 3)', '05-typing.mp3', 500, 3000),
  audioCue('d12', '7-8.6', 'A', 'S4 Chat - Notification (line 3)', '06-chat-notification.mp3', 300),
  audioCue('d13', '9', 'L', 'S5 Confession - Voice over', '12-vo-scene-5.m4a', 500),
  audioCue('d19', '9.1', 'Z', 'S5 - Thought 1 (voice over)', '13-vo-scene-5-thought-1.m4a', 500),
  audioCue('d20', '9.2', 'X', 'S5 - Thought 2 (voice over)', '14-vo-scene-5-thought-2.m4a', 500),
  audioCue('d21', '9.3', 'C', 'S5 - Thought 3 (voice over)', '15-vo-scene-5-thought-3.m4a', 500),
  audioCue('d22', '9.4', 'V', 'S5 - Thought 4 (voice over)', '16-vo-scene-5-thought-4.m4a', 500),
  audioCue('d23', '9.5', 'B', 'S5 - Thought 5 (voice over)', '17-vo-scene-5-thought-5.m4a', 500),
  audioCue('d14', '10', 'S', 'S6 Where We Are Now - School bell', '03-school-bell.wav', 1000),
  audioCue('d15', '11', 'D', 'S6 - Pwede nang mangarap (Lyka ad)', '07-pwede-nang-mangarap-lyka.mp3', 2000),
];

// Sounds that ship with the site (sounds/ folder): shown in Add sound -> Library
const LIBRARY = [
  { file: '01-news-report-intro.mp3', name: 'News report intro', fade: 2000 },
  { file: '02-censor-beep.mp3', name: 'Censor beep', fade: 300 },
  { file: '03-mtrcb-intro.mp3', name: 'MTRCB intro', fade: 2000 },
  { file: '03-school-bell.wav', name: 'School bell', fade: 1000 },
  { file: '04-runway-music.mp3', name: 'Runway music', fade: 2000 },
  { file: '05-typing.mp3', name: 'Typing', fade: 500 },
  { file: '06-chat-notification.mp3', name: 'Chat notification', fade: 300 },
  { file: '07-pwede-nang-mangarap-lyka.mp3', name: 'Pwede nang mangarap - Lyka', fade: 2000 },
  { file: '08-flashback.mp3', name: 'Flashback', fade: 500 },
  { file: '09-end-of-flashback.mp3', name: 'End of flashback', fade: 500 },
  { file: '10-vo-scene-2.m4a', name: 'Voice over - Scene 2', fade: 500 },
  { file: '11-vo-scene-4.m4a', name: 'Voice over - Scene 4', fade: 500 },
  { file: '12-vo-scene-5.m4a', name: 'Voice over - Scene 5', fade: 500 },
  { file: '13-vo-scene-5-thought-1.m4a', name: 'Voice over - Scene 5 thought 1', fade: 500 },
  { file: '14-vo-scene-5-thought-2.m4a', name: 'Voice over - Scene 5 thought 2', fade: 500 },
  { file: '15-vo-scene-5-thought-3.m4a', name: 'Voice over - Scene 5 thought 3', fade: 500 },
  { file: '16-vo-scene-5-thought-4.m4a', name: 'Voice over - Scene 5 thought 4', fade: 500 },
  { file: '17-vo-scene-5-thought-5.m4a', name: 'Voice over - Scene 5 thought 5', fade: 500 },
];

const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h12v12H6z"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
  memo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>',
  missing: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#d62828"/><path d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z" fill="#e0202a"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.8"/><circle cx="15" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg>',
};

/* ---------------- State ---------------- */

let state = loadState();
const urls = new Map();       // cue id -> playable URL
const durations = new Map();  // cue id -> seconds
const missing = new Set();    // cue ids whose sound can't be loaded
const players = new Map();    // cue id -> player
let editMode = false;
let rafId = 0;

function defaultState() {
  return {
    cues: DEFAULT_CUES.map(c => ({ ...c })), selectedId: DEFAULT_CUES[0].id, autoAdvance: false,
    archive: [], uploads: [], seenDefaults: DEFAULT_CUES.map(c => c.id),
  };
}
// Bring a saved list up to date with cues added to the show since it was saved,
// without touching the cues the user already has.
function mergeNewDefaults(st) {
  const known = new Set([...st.cues, ...st.archive].map(c => c.id));
  const seen = new Set(Array.isArray(st.seenDefaults) ? st.seenDefaults : known);
  const hotTaken = hot => hot && st.cues.some(c => c.hot === hot);
  DEFAULT_CUES.forEach((d, di) => {
    const i = st.cues.findIndex(c => c.id === d.id);
    // a default that used to be a "no sound" memo and now has a sound
    if (i >= 0 && st.cues[i].type === 'memo' && d.type === 'audio') {
      const hot = st.cues.some((c, j) => j !== i && c.hot === d.hot) ? '' : d.hot;
      st.cues[i] = { ...d, hot };
      return;
    }
    if (seen.has(d.id) || known.has(d.id)) return;
    // place it after the nearest earlier default cue still in the list
    let at = 0;
    for (let k = di - 1; k >= 0; k--) {
      const p = st.cues.findIndex(c => c.id === DEFAULT_CUES[k].id);
      if (p >= 0) { at = p + 1; break; }
    }
    st.cues.splice(at, 0, { ...d, hot: hotTaken(d.hot) ? '' : d.hot });
  });
  st.seenDefaults = DEFAULT_CUES.map(c => c.id);
}
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (s && Array.isArray(s.cues)) {
      const st = { autoAdvance: false, archive: [], uploads: [], ...s };
      // older saves kept each uploaded file under its cue id
      for (const c of [...st.cues, ...st.archive]) {
        if (c.stored && !c.blobKey) c.blobKey = c.id;
        if (c.stored && !st.uploads.some(u => u.key === c.blobKey)) st.uploads.push({ key: c.blobKey, name: c.desc });
      }
      mergeNewDefaults(st);
      return st;
    }
  } catch { /* ignore */ }
  return defaultState();
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

/* ---------------- Stored files (IndexedDB) ---------------- */

const idb = (() => {
  let dbp = null;
  const open = () => dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('play-sound-cues', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('files');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const run = (mode, fn) => open().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction('files', mode);
    const req = fn(tx.objectStore('files'));
    tx.oncomplete = () => resolve(req && req.result);
    tx.onerror = () => reject(tx.error);
  }));
  return {
    get: key => run('readonly', s => s.get(key)),
    put: (key, val) => run('readwrite', s => s.put(val, key)),
    del: key => run('readwrite', s => s.delete(key)),
    clear: () => run('readwrite', s => s.clear()),
  };
})();

/* ---------------- DOM ---------------- */

const $ = sel => document.querySelector(sel);
const els = {
  rows: $('#rows'), scroller: $('#scroller'), cuelist: $('#cuelist'), endRow: $('#endRow'),
  playBtn: $('#playBtn'), playLabel: $('#playLabel'), fadeBtn: $('#fadeBtn'), nextBtn: $('#nextBtn'),
  stopAllBtn: $('#stopAllBtn'), editBtn: $('#editBtn'), editbar: $('#editbar'),
  fileInput: $('#fileInput'), resetBtn: $('#resetBtn'), autoAdvance: $('#autoAdvance'),
  curQ: $('#curQ'), curHot: $('#curHot'), curOthers: $('#curOthers'), curDesc: $('#curDesc'),
  boost: $('#boost'), boostRange: $('#boostRange'), boostVal: $('#boostVal'), boostReset: $('#boostReset'),
  curNotes: $('#curNotes'), curElapsed: $('#curElapsed'), curRemaining: $('#curRemaining'), curBar: $('#curBar'),
  toast: $('#toast'),
  addBtn: $('#addBtn'), archiveBtn: $('#archiveBtn'), archiveCount: $('#archiveCount'),
  addDialog: $('#addDialog'), addWhere: $('#addWhere'), libraryList: $('#libraryList'), dropzone: $('#dropzone'),
  archiveDialog: $('#archiveDialog'), archiveList: $('#archiveList'),
  confirmDialog: $('#confirmDialog'), confirmTitle: $('#confirmTitle'), confirmMsg: $('#confirmMsg'), confirmOk: $('#confirmOk'),
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const cueById = id => state.cues.find(c => c.id === id);
const indexOf = id => state.cues.findIndex(c => c.id === id);
const selectedCue = () => (state.selectedId == null ? null : cueById(state.selectedId) || null);
const rowEl = id => els.rows.querySelector(`.row[data-id="${CSS.escape(id)}"]`);

function fmt(sec) {
  if (sec == null || !isFinite(sec)) return '';
  sec = Math.max(0, sec);
  if (sec < 60) return sec.toFixed(1);
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
function effDuration(c) {
  const d = durations.get(c.id);
  if (d == null || !isFinite(d)) return null;
  return c.stopAt ? Math.min(d, c.stopAt / 1000) : d;
}

let toastTimer = 0;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2400);
}

/* ---------------- Rendering ---------------- */

function buildRow(c) {
  const row = document.createElement('div');
  const isAudio = c.type === 'audio';
  row.className = 'row row-grid' + (isAudio ? '' : ' memo');
  row.dataset.id = c.id;
  const fade = isAudio ? (c.fadeOut / 1000).toFixed(1) : '';
  row.innerHTML = `
    <div class="c-icon">
      <span class="grip" title="Hold and drag to move">${ICON.grip}</span>
      <span class="type-icon">${isAudio ? ICON.note : ICON.memo}</span>
      <span class="missing-icon" title="Sound file not found">${ICON.missing}</span>
      <span class="sel-icon">${ICON.arrow}</span>
    </div>
    <div class="c-en"><input type="checkbox" class="en" aria-label="Enabled" ${c.enabled ? 'checked' : ''}></div>
    <div class="c-q">${editMode ? `<input class="ed" data-field="q" value="${esc(c.q)}" aria-label="Cue number">` : esc(c.q)}</div>
    <div class="c-hot">${editMode && isAudio ? `<input class="ed ed-hot" data-field="hot" value="${esc(c.hot)}" aria-label="Hot key" title="Key that plays this cue (F and N are reserved)">` : esc(c.hot)}</div>
    <div class="c-desc" title="${esc(c.desc)}">${editMode ? `<input class="ed" data-field="desc" value="${esc(c.desc)}" aria-label="Description">` : esc(c.desc)}</div>
    <div class="c-dur num"></div>
    <div class="c-elapsed num"></div>
    <div class="c-rem num"></div>
    <div class="c-fade num">${editMode && isAudio ? `<input class="ed ed-fade" data-field="fade" type="number" min="0" step="0.1" value="${fade}" aria-label="Fade out seconds">` : fade}</div>
    <div class="c-vol num">${isAudio ? `${c.vol}dB` : ''}</div>
    <div class="c-more"><button class="more" type="button" title="Options" aria-label="Cue options" aria-haspopup="menu">${ICON.dots}</button></div>
    <div class="row-bar"><div class="row-bar-fill"></div></div>`;
  row.classList.toggle('disabled', !c.enabled);
  row.classList.toggle('missing', missing.has(c.id) || (isAudio && !urls.has(c.id) && !c.stored && !c.src));
  return row;
}

function render() {
  closeMenu();
  const frag = document.createDocumentFragment();
  for (const c of state.cues) frag.appendChild(buildRow(c));
  els.rows.replaceChildren(frag);
  paintSelection();
  for (const c of state.cues) updateRowTimes(c);
  updateTransport();
}

function paintSelection() {
  for (const r of els.rows.children) r.classList.toggle('selected', r.dataset.id === state.selectedId);
  els.endRow.classList.toggle('selected', state.selectedId == null);
}

function updateRowTimes(c) {
  const row = rowEl(c.id);
  if (!row) return;
  const p = players.get(c.id);
  const dur = effDuration(c);
  row.querySelector('.c-dur').textContent = c.type === 'audio' ? fmt(dur) : '';
  const elapsed = p ? p.audio.currentTime : null;
  const remaining = p && dur != null ? dur - elapsed : null;
  row.querySelector('.c-elapsed').textContent = p ? fmt(elapsed) : '';
  row.querySelector('.c-rem').textContent = p ? fmt(remaining) : '';
  row.querySelector('.row-bar-fill').style.width = p && dur ? `${Math.min(100, (elapsed / dur) * 100)}%` : '0';
  row.classList.toggle('playing', !!p && !p.paused);
  row.classList.toggle('paused', !!p && p.paused);
  row.classList.toggle('fading', !!p && !!p.fade);
  row.classList.toggle('warn', !!p && !p.fade && remaining != null && remaining <= WARN_SECONDS);
  row.classList.toggle('missing', missing.has(c.id));
}

function updateBoost(c) {
  const show = !!c && c.type === 'audio';
  els.boost.hidden = !show;
  if (!show) return;
  const pct = volToPct(c.vol);
  if (document.activeElement !== els.boostRange) els.boostRange.value = String(pct);
  els.boostVal.textContent = `${pct}%`;
  els.boostVal.classList.toggle('loud', pct > 100);
  els.boostReset.disabled = !c.vol;
}
// Volume boost slider: per cue, applied live to the sound if it is playing
function setCueVolume(c, pct) {
  c.vol = pctToVol(pct);
  const p = players.get(c.id);
  if (p && !p.fade) setGain(p, dbToGain(c.vol));
  const cell = els.rows.querySelector(`.row[data-id="${CSS.escape(c.id)}"] .c-vol`);
  if (cell) cell.textContent = `${c.vol}dB`;
  updateBoost(c);
}

function updateTransport() {
  const c = selectedCue();
  const p = c && players.get(c.id);

  els.curQ.textContent = c ? `Q ${c.q}` : 'END';
  els.curHot.textContent = c && c.hot ? `Key ${c.hot}` : '';
  els.curDesc.textContent = c ? c.desc : '-- List End --';

  let notes = '';
  if (c && c.type === 'memo') notes = c.notes || '';
  else if (c && missing.has(c.id)) notes = 'Sound file not found. Remove this cue or add the sound again.';
  else if (c && !c.enabled) notes = 'This cue is disabled (EN unchecked).';
  els.curNotes.textContent = notes;

  const dur = c && c.type === 'audio' ? effDuration(c) : null;
  const elapsed = p ? p.audio.currentTime : 0;
  els.curElapsed.textContent = c && c.type === 'audio' ? fmt(elapsed) || '0.0' : '';
  els.curRemaining.textContent = c && c.type === 'audio' && dur != null ? fmt(dur - elapsed) : '';
  els.curBar.style.width = p && dur ? `${Math.min(100, (elapsed / dur) * 100)}%` : '0';
  els.curBar.className = 'bar-fill' + (p ? (p.fade ? ' fading' : p.paused ? ' paused' : (dur - elapsed <= WARN_SECONDS ? ' warn' : '')) : '');

  updateBoost(c);

  const others = [...players.keys()].filter(id => !c || id !== c.id).length;
  els.curOthers.textContent = others ? `${others} other sound${others > 1 ? 's' : ''} playing` : '';

  const isPlaying = !!p && !p.paused && !p.fade;
  els.playBtn.classList.toggle('is-playing', isPlaying);
  els.playLabel.textContent = !c ? 'Play'
    : c.type === 'memo' ? 'Continue'
    : isPlaying ? 'Pause'
    : p && p.paused ? 'Resume' : 'Play';
  els.playBtn.disabled = !c;
  els.nextBtn.disabled = !c;
  els.fadeBtn.disabled = players.size === 0;
}

function scrollToSelected() {
  const el = state.selectedId == null ? els.endRow : rowEl(state.selectedId);
  if (el) el.scrollIntoView({ block: 'nearest' });
}

/* ---------------- Selection ---------------- */

function select(id, { scroll = true } = {}) {
  state.selectedId = id;
  save();
  paintSelection();
  updateTransport();
  if (scroll) scrollToSelected();
}
function nextEnabledId(fromId) {
  if (fromId == null) return END;
  const i = indexOf(fromId);
  for (let j = i + 1; j < state.cues.length; j++) if (state.cues[j].enabled) return state.cues[j].id;
  return END;
}
function moveSelection(dir) {
  const len = state.cues.length;
  const cur = state.selectedId == null ? len : indexOf(state.selectedId);
  const ni = Math.max(0, Math.min(len, cur + dir));
  select(ni === len ? END : state.cues[ni].id);
}

/* ---------------- Audio engine ---------------- */

// Sounds go through Web Audio so they can be boosted past 100% (audio.volume stops at 1,
// and iPhone/iPad ignore it). A limiter at the end keeps boosted sound from clipping.
// Web Audio can't read local files, so opened as file:// the boost stops at 100%.
let actx = null;
let limiter = null;
function makeGainNode(audio) {
  if (location.protocol === 'file:') return null;
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    if (!limiter) {
      limiter = actx.createDynamicsCompressor();
      limiter.threshold.value = -1;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.25;
      limiter.connect(actx.destination);
    }
    const src = actx.createMediaElementSource(audio);
    const g = actx.createGain();
    src.connect(g).connect(limiter);
    return g;
  } catch { return null; }
}
const dbToGain = db => Math.pow(10, (db || 0) / 20);
const MUTE_DB = -60;
const volToPct = db => (db <= MUTE_DB ? 0 : Math.round(dbToGain(db) * 20) * 5);
const pctToVol = pct => (pct <= 0 ? MUTE_DB : Math.round(200 * Math.log10(pct / 100)) / 10);
function setGain(p, v) {
  p.gain = v;
  if (p.gainNode) p.gainNode.gain.value = v;
  else p.audio.volume = Math.max(0, Math.min(1, v));
}

function startCue(c) {
  if (!c || c.type !== 'audio') return;
  const url = urls.get(c.id);
  if (!url || missing.has(c.id)) { toast(`Q ${c.q}: sound file not found`); return; }
  stopCue(c.id, { quiet: true });

  const audio = new Audio();
  audio.preload = 'auto';
  audio.src = url;
  const p = { audio, gain: 1, gainNode: makeGainNode(audio), fade: null, paused: false };
  setGain(p, dbToGain(c.vol));
  audio.addEventListener('ended', () => finishCue(c.id, p, true));
  audio.addEventListener('error', () => {
    if (players.get(c.id) !== p) return;
    missing.add(c.id);
    finishCue(c.id, p, false);
    toast(`Q ${c.q}: could not load the sound`);
  });
  players.set(c.id, p);
  audio.play().catch(err => {
    if (players.get(c.id) !== p) return;
    players.delete(c.id);
    refresh(c.id);
    if (err && err.name !== 'AbortError') toast(`Could not play Q ${c.q}: ${err.message || err.name}`);
  });
  refresh(c.id);
  kick();
}
function pauseCue(id) {
  const p = players.get(id);
  if (!p || p.paused) return;
  p.audio.pause();
  p.paused = true;
  refresh(id);
}
function resumeCue(id) {
  const p = players.get(id);
  if (!p || !p.paused) return;
  p.paused = false;
  p.audio.play().catch(() => {});
  refresh(id);
  kick();
}
function fadeCue(id, ms, natural = false) {
  const p = players.get(id);
  if (!p || p.fade) return;
  if (p.paused || !ms || ms <= 0) { finishCue(id, p, natural); return; }
  p.fade = { start: performance.now(), from: p.gain, dur: ms, natural };
  refresh(id);
  kick();
}
function stopCue(id, { quiet = false } = {}) {
  const p = players.get(id);
  if (!p) return;
  players.delete(id);
  p.audio.pause();
  p.audio.removeAttribute('src');
  p.audio.load();
  if (!quiet) refresh(id);
}
function finishCue(id, p, natural) {
  if (players.get(id) !== p) return;
  stopCue(id);
  if (natural && state.autoAdvance && state.selectedId === id) select(nextEnabledId(id));
}
function stopAll() {
  for (const id of [...players.keys()]) stopCue(id);
  updateTransport();
}
function refresh(id) {
  const c = cueById(id);
  if (c) updateRowTimes(c);
  updateTransport();
}

function kick() { if (!rafId) rafId = requestAnimationFrame(tick); }
function tick(now) {
  rafId = 0;
  for (const [id, p] of [...players]) {
    const c = cueById(id);
    if (!c) { stopCue(id, { quiet: true }); continue; }
    if (p.fade) {
      const t = Math.min(1, (now - p.fade.start) / p.fade.dur);
      // dB-linear fade down to -50 dB, then cut: sounds natural
      setGain(p, p.fade.from * Math.pow(10, (-50 * t) / 20) * (t >= 1 ? 0 : 1));
      if (t >= 1) { finishCue(id, p, p.fade.natural); continue; }
    } else if (c.stopAt && !p.paused && p.audio.currentTime * 1000 >= c.stopAt - 80) {
      fadeCue(id, 80, true); // short ramp at the stop point to avoid a click
    }
    updateRowTimes(c);
  }
  updateTransport();
  if (players.size) rafId = requestAnimationFrame(tick);
}

/* ---------------- Transport actions ---------------- */

function playPause() {
  const c = selectedCue();
  if (!c) return;
  if (c.type === 'memo') { goNext(); return; }
  if (!c.enabled) { toast(`Q ${c.q} is disabled`); return; }
  const p = players.get(c.id);
  if (!p || p.fade) startCue(c);
  else if (p.paused) resumeCue(c.id);
  else pauseCue(c.id);
}
// Fade out everything that's playing (each cue uses its own fade time). The selection stays put.
function fadeOut() {
  for (const id of [...players.keys()]) {
    const c = cueById(id);
    fadeCue(id, c ? c.fadeOut : 1000);
  }
}
// Cut what's playing, then select the next cue and play it.
function nextAndPlay() {
  for (const id of [...players.keys()]) stopCue(id);
  playNextCue();
}
function playNextCue() {
  if (state.selectedId == null) { updateTransport(); return; }
  const id = nextEnabledId(state.selectedId);
  select(id);
  const c = id == null ? null : cueById(id);
  if (c && c.type === 'audio') startCue(c); // a memo cue just shows its note
}
// Move the selection only (used by the memo "Continue" button and auto-advance).
function goNext() {
  if (state.selectedId == null) { updateTransport(); return; }
  select(nextEnabledId(state.selectedId));
}
function triggerHotkey(c) {
  if (state.selectedId !== c.id) select(c.id);
  if (!c.enabled) { toast(`Q ${c.q} is disabled`); return; }
  const p = players.get(c.id);
  if (!p || p.fade) startCue(c);
  else if (p.paused) resumeCue(c.id);
  else pauseCue(c.id);
}

/* ---------------- Adding / removing cues ---------------- */

const isAudioFile = f => (f.type && f.type.startsWith('audio/')) || /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|weba|webm)$/i.test(f.name);

const allCues = () => [...state.cues, ...state.archive];

function nextQ() {
  let max = 0;
  for (const c of allCues()) {
    const m = /^\d+/.exec(c.q || '');
    if (m) max = Math.max(max, parseInt(m[0], 10));
  }
  return String(max + 1);
}
const newCueId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function nextHotkey() {
  const used = new Set(state.cues.map(c => c.hot).filter(Boolean));
  return HOTKEY_POOL.find(k => !used.has(k) && !RESERVED_KEYS.has(k)) || '';
}

// Where "Add sound" puts new cues: after a given cue, or at the end.
const addTarget = { afterId: null };

function insertCue(cue) {
  const i = addTarget.afterId ? indexOf(addTarget.afterId) : -1;
  if (i >= 0) {
    state.cues.splice(i + 1, 0, cue);
    addTarget.afterId = cue.id; // the next add goes right after this one
  } else {
    state.cues.push(cue);
  }
  if (state.selectedId == null && state.cues.length === 1) state.selectedId = cue.id;
  ensureSound(cue);
  save();
  render();
  rowEl(cue.id)?.scrollIntoView({ block: 'nearest' });
  flashRow(cue.id);
}

function addFromLibrary(entry) {
  const cue = {
    id: newCueId(), q: nextQ(), hot: nextHotkey(), desc: entry.name, type: 'audio',
    enabled: true, fadeOut: entry.fade ?? 1000, stopAt: null, vol: 0,
    ...(entry.key ? { stored: true, blobKey: entry.key } : { src: 'sounds/' + entry.file }),
  };
  insertCue(cue);
  toast(`Added "${cue.desc}" as Q ${cue.q}${cue.hot ? ` (key ${cue.hot})` : ''}`);
  return cue;
}

async function addFiles(fileList) {
  const files = [...fileList].filter(isAudioFile);
  if (!files.length) { toast('No audio files found'); return; }
  let unsaved = 0;
  for (const f of files) {
    const key = 's' + newCueId();
    try { await idb.put(key, f); } catch { unsaved++; }
    blobUrls.set(key, URL.createObjectURL(f));
    const entry = { key, name: f.name.replace(/\.[^.]+$/, '') };
    state.uploads.push(entry);
    addFromLibrary(entry);
  }
  if (els.addDialog.open) renderLibrary();
  toast(unsaved
    ? `Added ${files.length} sound(s), but this browser couldn't store them. Upload them again after a reload.`
    : `Added ${files.length} sound${files.length > 1 ? 's' : ''} to the cue list and the Library`);
}

async function archiveCue(id) {
  const c = cueById(id);
  if (!c) return;
  const ok = await confirmDialog({
    title: 'Archive this cue?',
    message: `Q ${c.q} "${c.desc}" will be removed from the cue list and moved to the Archive. You can restore it from the Archive at any time.`,
    ok: 'Archive',
  });
  if (!ok) return;
  stopCue(id, { quiet: true });
  const i = indexOf(id);
  if (state.selectedId === id) {
    const neighbour = state.cues[i + 1] || state.cues[i - 1];
    state.selectedId = neighbour ? neighbour.id : END;
  }
  state.cues.splice(i, 1);
  state.archive.unshift({ ...c, archivedAt: Date.now(), archivedIndex: i });
  save();
  render();
  renderArchive();
  toast(`Q ${c.q} moved to the Archive (Edit list → Archive)`);
}

function restoreCue(id) {
  const ai = state.archive.findIndex(c => c.id === id);
  if (ai < 0) return;
  const [c] = state.archive.splice(ai, 1);
  const at = Math.min(c.archivedIndex ?? state.cues.length, state.cues.length);
  delete c.archivedAt;
  delete c.archivedIndex;
  if (c.hot && state.cues.some(o => o.hot === c.hot)) c.hot = ''; // key was taken meanwhile
  state.cues.splice(at, 0, c);
  ensureSound(c);
  save();
  render();
  renderArchive();
  rowEl(c.id)?.scrollIntoView({ block: 'nearest' });
  flashRow(c.id);
  toast(`Q ${c.q} restored to the cue list`);
}

async function deleteForever(id) {
  const c = state.archive.find(x => x.id === id);
  if (!c) return;
  const ok = await confirmDialog({
    title: 'Delete forever?',
    message: `Q ${c.q} "${c.desc}" will be permanently removed. This can't be undone. The sound itself stays in the Library.`,
    ok: 'Delete forever',
    danger: true,
  });
  if (!ok) return;
  state.archive = state.archive.filter(x => x.id !== id);
  save();
  renderArchive();
}

async function resetToDefault() {
  const ok = await confirmDialog({
    title: 'Reset to default?',
    message: 'The cue list goes back to the original show and the Archive is emptied. Sounds you uploaded stay in the Library.',
    ok: 'Reset',
    danger: true,
  });
  if (!ok) return;
  stopAll();
  urls.clear(); durations.clear(); missing.clear();
  state = { ...defaultState(), uploads: state.uploads };
  save();
  for (const c of state.cues) ensureSound(c);
  els.autoAdvance.checked = state.autoAdvance;
  render();
  toast('Cue list reset');
}

/* ---------------- Dialogs ---------------- */

function confirmDialog({ title, message, ok = 'OK', danger = false }) {
  const d = els.confirmDialog;
  els.confirmTitle.textContent = title;
  els.confirmMsg.textContent = message;
  els.confirmOk.textContent = ok;
  els.confirmOk.classList.toggle('danger', danger);
  els.confirmOk.classList.toggle('primary', !danger);
  d.returnValue = '';
  d.showModal();
  els.confirmOk.focus();
  return new Promise(resolve => d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true }));
}

const dialogOpen = () => !!document.querySelector('dialog[open]');

// --- Add sound dialog ---
const preview = { audio: null, key: null };
const libDurations = new Map(); // url -> seconds

function openAddDialog(afterId = null) {
  addTarget.afterId = afterId && cueById(afterId) ? afterId : null;
  const after = addTarget.afterId && cueById(addTarget.afterId);
  els.addWhere.textContent = after ? `Adds below Q ${after.q} "${after.desc}"` : 'Adds to the end of the cue list';
  showTab('library');
  renderLibrary();
  els.addDialog.showModal();
}
function showTab(name) {
  for (const t of els.addDialog.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t.dataset.tab === name));
  els.addDialog.querySelector('#tab-library').hidden = name !== 'library';
  els.addDialog.querySelector('#tab-upload').hidden = name !== 'upload';
}

function libraryEntries() {
  const builtIn = LIBRARY.map(e => ({ ...e, ref: 'f:' + e.file, url: encodeURI('sounds/' + e.file), uses: state.cues.filter(c => !c.stored && c.src === 'sounds/' + e.file).length }));
  const uploads = state.uploads.map(u => ({ ...u, ref: 'k:' + u.key, url: blobUrls.get(u.key) || null, uses: state.cues.filter(c => c.stored && c.blobKey === u.key).length }));
  return { builtIn, uploads };
}

function renderLibrary() {
  const { builtIn, uploads } = libraryEntries();
  const item = e => {
    const dur = e.url && libDurations.get(e.url);
    const meta = [dur ? `${fmt(dur)}s` : '', e.uses ? `in ${e.uses} cue${e.uses > 1 ? 's' : ''}` : 'not in the list'].filter(Boolean).join(' · ');
    const playing = preview.key === e.ref;
    return `<div class="lib-item" data-ref="${esc(e.ref)}">
      <button type="button" class="lib-play${playing ? ' on' : ''}" aria-label="${playing ? 'Stop preview' : 'Preview'}" title="${playing ? 'Stop preview' : 'Preview'}">${playing ? ICON.stop : ICON.play}</button>
      <div class="lib-name"><span>${esc(e.name)}</span><small>${esc(meta)}</small></div>
      <button type="button" class="small lib-add">+ Add</button>
    </div>`;
  };
  els.libraryList.innerHTML =
    `<div class="lib-group">Show sounds</div>${builtIn.map(item).join('')}` +
    `<div class="lib-group">Your uploads</div>` +
    (uploads.length ? uploads.map(item).join('') : `<div class="lib-empty">Nothing uploaded yet. Use the Upload tab to add your own sounds.</div>`);

  // fill in durations we don't know yet
  for (const e of [...builtIn, ...uploads]) {
    if (e.url && !libDurations.has(e.url)) {
      libDurations.set(e.url, null);
      probeUrl(e.url).then(d => { libDurations.set(e.url, d); if (els.addDialog.open) renderLibrary(); });
    } else if (!e.url && e.key) {
      blobUrl(e.key).then(u => { if (u && els.addDialog.open) renderLibrary(); });
    }
  }
}

function findLibraryEntry(ref) {
  const { builtIn, uploads } = libraryEntries();
  return [...builtIn, ...uploads].find(e => e.ref === ref);
}

function togglePreview(ref) {
  const wasThis = preview.key === ref;
  stopPreview();
  if (wasThis) { renderLibrary(); return; }
  const e = findLibraryEntry(ref);
  if (!e || !e.url) { toast('That sound could not be loaded'); return; }
  preview.audio = new Audio(e.url);
  preview.key = ref;
  preview.audio.addEventListener('ended', () => { stopPreview(); renderLibrary(); });
  preview.audio.play().catch(() => { stopPreview(); renderLibrary(); });
  renderLibrary();
}
function stopPreview() {
  if (preview.audio) { preview.audio.pause(); preview.audio.removeAttribute('src'); preview.audio.load(); }
  preview.audio = null;
  preview.key = null;
}

// --- Archive dialog ---
function openArchiveDialog() {
  els.archiveDialog.showModal();
  renderArchive();
}
function renderArchive() {
  els.archiveCount.textContent = String(state.archive.length);
  els.archiveCount.hidden = state.archive.length === 0;
  if (!els.archiveDialog.open) return;
  els.archiveList.innerHTML = state.archive.length
    ? state.archive.map(c => `<div class="lib-item" data-id="${esc(c.id)}">
        <span class="lib-type">${c.type === 'audio' ? ICON.note : ICON.memo}</span>
        <div class="lib-name"><span>Q ${esc(c.q)} · ${esc(c.desc)}</span><small>Archived ${esc(new Date(c.archivedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small></div>
        <button type="button" class="small primary arc-restore">Restore</button>
        <button type="button" class="small danger-outline arc-delete" title="Delete forever">Delete</button>
      </div>`).join('')
    : `<div class="lib-empty">Nothing archived. Cues you archive from the ⋮ menu show up here, and you can restore them.</div>`;
}

/* ---------------- Loading sounds ---------------- */

const blobUrls = new Map(); // stored file key -> object URL

async function blobUrl(key) {
  if (blobUrls.has(key)) return blobUrls.get(key);
  try {
    const blob = await idb.get(key);
    if (!blob) return null;
    if (!blobUrls.has(key)) blobUrls.set(key, URL.createObjectURL(blob));
    return blobUrls.get(key);
  } catch { return null; }
}

function probeUrl(url) {
  return new Promise(resolve => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => { const d = a.duration; a.onerror = null; a.removeAttribute('src'); a.load(); resolve(d); };
    a.onerror = () => resolve(null);
    a.src = url;
  });
}

function probeDuration(c) {
  const url = urls.get(c.id);
  if (!url) return;
  probeUrl(url).then(d => {
    if (d == null) missing.add(c.id);
    else { durations.set(c.id, d); missing.delete(c.id); }
    if (cueById(c.id)) refresh(c.id);
  });
}

// Work out the playable URL for a cue (built-in file or a sound stored in this browser).
async function ensureSound(c) {
  if (c.type !== 'audio') return;
  if (c.stored) {
    const url = await blobUrl(c.blobKey);
    if (url) { urls.set(c.id, url); probeDuration(c); }
    else missing.add(c.id);
  } else if (c.src) {
    urls.set(c.id, encodeURI(c.src));
    probeDuration(c);
  } else {
    missing.add(c.id);
  }
  if (cueById(c.id)) refresh(c.id);
}

/* ---------------- Row options menu (⋮) ---------------- */

const MENU_ICON = {
  copy: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
  drag: ICON.grip,
  up: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4l-7 7h4.5v9h5v-9H19z"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20l7-7h-4.5V4h-5v9H5z"/></svg>',
  add: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.54 5.23l-1.39-1.68A1.45 1.45 0 0 0 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23A1.98 1.98 0 0 0 3 6.5V19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>',
};
const menu = { el: null, openFor: null, btn: null };

function buildMenuEl() {
  const el = document.createElement('div');
  el.className = 'row-menu';
  el.setAttribute('role', 'menu');
  el.hidden = true;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const item = e.target.closest('[data-action]');
    if (!item || item.disabled) return;
    const id = menu.openFor;
    closeMenu();
    runMenuAction(item.dataset.action, id);
  });
  return el;
}
function toggleMenu(id, btn) {
  if (menu.openFor === id) closeMenu();
  else openMenu(id, btn);
}
function openMenu(id, btn) {
  const c = cueById(id);
  if (!c) return;
  closeMenu();
  menu.el ??= buildMenuEl();
  const i = indexOf(id);
  const item = (action, label, icon, { disabled = false, danger = false } = {}) =>
    `<button type="button" role="menuitem" data-action="${action}"${danger ? ' class="danger"' : ''}${disabled ? ' disabled' : ''}>${icon}<span>${label}</span></button>`;
  menu.el.innerHTML = [
    item('duplicate', c.type === 'audio' ? 'Duplicate sound' : 'Duplicate memo', MENU_ICON.copy),
    item('addbelow', 'Add sound below…', MENU_ICON.add),
    item('edit', editMode ? 'Done editing' : 'Edit mode (drag to reorder)', MENU_ICON.drag),
    '<hr>',
    item('up', 'Move up', MENU_ICON.up, { disabled: i === 0 }),
    item('down', 'Move down', MENU_ICON.down, { disabled: i === state.cues.length - 1 }),
    '<hr>',
    item('archive', 'Archive', MENU_ICON.archive),
  ].join('');
  menu.el.hidden = false;
  menu.openFor = id;
  menu.btn = btn;
  btn.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');

  // place it under the button, or above it when there's no room below
  const r = btn.getBoundingClientRect();
  const mw = menu.el.offsetWidth, mh = menu.el.offsetHeight;
  let top = r.bottom + 4;
  if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 4);
  const left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw));
  menu.el.style.top = `${top}px`;
  menu.el.style.left = `${left}px`;
}
function closeMenu() {
  if (!menu.openFor) return;
  menu.el.hidden = true;
  if (menu.btn) { menu.btn.classList.remove('open'); menu.btn.setAttribute('aria-expanded', 'false'); }
  menu.openFor = null;
  menu.btn = null;
}
document.addEventListener('pointerdown', e => {
  if (!menu.openFor || menu.el.contains(e.target) || e.target.closest('.more')) return;
  closeMenu();
}, true);
els.scroller.addEventListener('scroll', closeMenu, { passive: true });
window.addEventListener('resize', closeMenu);

async function runMenuAction(action, id) {
  if (!cueById(id)) return;
  if (action === 'duplicate') await duplicateCue(id);
  else if (action === 'edit') setEditMode(!editMode);
  else if (action === 'up') moveCue(id, -1);
  else if (action === 'down') moveCue(id, 1);
  else if (action === 'archive') archiveCue(id);
  else if (action === 'addbelow') openAddDialog(id);
}

function moveCue(id, dir) {
  const i = indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= state.cues.length) return;
  const [c] = state.cues.splice(i, 1);
  state.cues.splice(j, 0, c);
  save();
  render();
  rowEl(id)?.scrollIntoView({ block: 'nearest' });
  flashRow(id);
}

function duplicateQ(q) {
  const used = new Set(allCues().map(c => c.q));
  for (let n = 1; ; n++) if (!used.has(`${q}.${n}`)) return `${q}.${n}`;
}
async function duplicateCue(id) {
  const src = cueById(id);
  if (!src) return;
  const copy = {
    ...src,
    id: newCueId(),
    q: duplicateQ(src.q),
    hot: src.type === 'audio' ? nextHotkey() : '',
    desc: `${src.desc} (copy)`,
  };
  if (urls.has(src.id)) urls.set(copy.id, urls.get(src.id));
  if (durations.has(src.id)) durations.set(copy.id, durations.get(src.id));
  if (missing.has(src.id)) missing.add(copy.id);
  state.cues.splice(indexOf(src.id) + 1, 0, copy);
  save();
  render();
  rowEl(copy.id)?.scrollIntoView({ block: 'nearest' });
  flashRow(copy.id);
  toast(`Duplicated as Q ${copy.q}${copy.hot ? ` (key ${copy.hot})` : ''}`);
}

function flashRow(id) {
  const r = rowEl(id);
  if (!r) return;
  r.classList.remove('flash');
  void r.offsetWidth;
  r.classList.add('flash');
}

/* ---------------- Edit mode ---------------- */

function setEditMode(on) {
  editMode = on;
  els.editBtn.setAttribute('aria-pressed', String(on));
  els.editBtn.textContent = on ? 'Done' : 'Edit list';
  els.editbar.hidden = !on;
  els.cuelist.classList.toggle('editing', on);
  render();
}

/* ---------------- Drag to reorder (hold & drag) ---------------- */

const drag = { pending: null, active: false, row: null, grabOffset: 0, lastY: 0, scrollRaf: 0, suppressClick: false };

els.rows.addEventListener('pointerdown', e => {
  if (!editMode || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const row = e.target.closest('.row');
  if (!row || e.target.closest('input, button')) return;
  const onGrip = !!e.target.closest('.grip');
  drag.pending = { row, pointerId: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType, timer: 0 };
  if (e.pointerType === 'touch') {
    if (onGrip) beginDrag(e.clientY);
    else drag.pending.timer = setTimeout(() => { if (drag.pending && !drag.active) beginDrag(drag.pending.y); }, 250);
  } else {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); // commit any edit first
    e.preventDefault(); // no text selection while dragging with a mouse
  }
});

window.addEventListener('pointermove', e => {
  const p = drag.pending;
  if (!p || e.pointerId !== p.pointerId) return;
  if (!drag.active) {
    const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y);
    if (p.type === 'touch') {
      if (dist > 8) { clearTimeout(p.timer); drag.pending = null; } // the user is scrolling
      return;
    }
    if (dist < 5) return;
    beginDrag(e.clientY);
  }
  drag.lastY = e.clientY;
  dragMove(e.clientY);
});
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
// once a touch drag has started, stop the page from scrolling instead
document.addEventListener('touchmove', e => { if (drag.active) e.preventDefault(); }, { passive: false });
els.rows.addEventListener('contextmenu', e => { if (editMode) e.preventDefault(); });

function beginDrag(clientY) {
  const p = drag.pending;
  const row = p.row;
  drag.active = true;
  drag.row = row;
  drag.grabOffset = (p.y - els.rows.getBoundingClientRect().top) - row.offsetTop;
  drag.lastY = clientY;
  row.classList.add('dragging');
  els.rows.classList.add('drag-active');
  document.body.classList.add('is-dragging');
  try { row.setPointerCapture(p.pointerId); } catch { /* ignore */ }
  if (p.type === 'touch' && navigator.vibrate) navigator.vibrate(12);
  dragMove(clientY);
  drag.scrollRaf = requestAnimationFrame(autoScroll);
}

function dragMove(clientY) {
  const row = drag.row;
  if (!row) return;
  const y = clientY - els.rows.getBoundingClientRect().top;
  const center = y - drag.grabOffset + row.offsetHeight / 2;

  let before = null;
  for (const o of els.rows.children) {
    if (o === row) continue;
    if (center < o.offsetTop + o.offsetHeight / 2) { before = o; break; }
  }
  if (row.nextElementSibling !== before) {
    // animate the rows that make room (FLIP)
    const firstTops = new Map();
    for (const o of els.rows.children) if (o !== row) firstTops.set(o, o.offsetTop);
    els.rows.insertBefore(row, before);
    for (const [o, top] of firstTops) {
      const d = top - o.offsetTop;
      if (!d) continue;
      o.style.transition = 'none';
      o.style.transform = `translateY(${d}px)`;
      void o.offsetHeight;
      o.style.transition = '';
      o.style.transform = '';
    }
  }
  row.style.transform = `translateY(${y - drag.grabOffset - row.offsetTop}px)`;
}

function autoScroll() {
  if (!drag.active) return;
  const r = els.scroller.getBoundingClientRect();
  const top = r.top + 30 + 40;   // below the sticky header
  const bottom = r.bottom - 40;
  let dy = 0;
  if (drag.lastY < top) dy = -Math.min(18, Math.ceil((top - drag.lastY) / 4));
  else if (drag.lastY > bottom) dy = Math.min(18, Math.ceil((drag.lastY - bottom) / 4));
  if (dy) {
    const before = els.scroller.scrollTop;
    els.scroller.scrollTop += dy;
    if (els.scroller.scrollTop !== before) dragMove(drag.lastY);
  }
  drag.scrollRaf = requestAnimationFrame(autoScroll);
}

function endPointer(e) {
  const p = drag.pending;
  if (!p || e.pointerId !== p.pointerId) return;
  clearTimeout(p.timer);
  drag.pending = null;
  if (!drag.active) return;

  drag.active = false;
  cancelAnimationFrame(drag.scrollRaf);
  drag.row.classList.remove('dragging');
  drag.row = null;
  els.rows.classList.remove('drag-active');
  document.body.classList.remove('is-dragging');
  for (const o of els.rows.children) { o.style.transform = ''; o.style.transition = ''; }

  const order = [...els.rows.children].map(r => r.dataset.id);
  const byId = new Map(state.cues.map(c => [c.id, c]));
  state.cues = order.map(id => byId.get(id)).filter(Boolean);
  save();
  render();

  drag.suppressClick = true;
  setTimeout(() => { drag.suppressClick = false; }, 0);
}

/* ---------------- Row events ---------------- */

els.rows.addEventListener('click', e => {
  if (drag.suppressClick) { drag.suppressClick = false; return; }
  const row = e.target.closest('.row');
  if (!row) return;
  const moreBtn = e.target.closest('.more');
  if (moreBtn) { toggleMenu(row.dataset.id, moreBtn); return; }
  if (e.target.closest('input')) return;
  select(row.dataset.id, { scroll: false });
});
els.rows.addEventListener('dblclick', e => {
  if (editMode || e.target.closest('input, button')) return;
  const row = e.target.closest('.row');
  const c = row && cueById(row.dataset.id);
  if (!c) return;
  select(c.id, { scroll: false });
  if (c.type === 'audio' && c.enabled) startCue(c);
});
els.endRow.addEventListener('click', () => select(END, { scroll: false }));

els.rows.addEventListener('change', e => {
  const t = e.target;
  const row = t.closest('.row');
  const c = row && cueById(row.dataset.id);
  if (!c) return;
  if (t.classList.contains('en')) {
    c.enabled = t.checked;
    row.classList.toggle('disabled', !c.enabled);
  } else if (t.dataset.field === 'q') {
    c.q = t.value.trim() || c.q;
    t.value = c.q;
  } else if (t.dataset.field === 'desc') {
    c.desc = t.value.trim() || c.desc;
    t.value = c.desc;
    t.parentElement.title = c.desc;
  } else if (t.dataset.field === 'fade') {
    const v = parseFloat(t.value);
    if (isFinite(v) && v >= 0) c.fadeOut = Math.round(v * 1000);
    t.value = (c.fadeOut / 1000).toFixed(1);
  } else {
    return;
  }
  save();
  updateTransport();
});

els.rows.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.field !== 'hot') return;
  const c = cueById(t.closest('.row').dataset.id);
  let v = t.value.slice(-1).toUpperCase();
  if (v && !/^[A-Z0-9]$/.test(v)) v = '';
  if (RESERVED_KEYS.has(v)) { toast(`${v} is used by ${v === 'F' ? 'Fade' : 'Next'}`); v = ''; }
  t.value = v;
  if (v) {
    for (const o of state.cues) {
      if (o !== c && o.hot === v) {
        o.hot = '';
        const other = rowEl(o.id)?.querySelector('[data-field="hot"]');
        if (other) other.value = '';
        toast(`Key ${v} moved from Q ${o.q} to Q ${c.q}`);
      }
    }
  }
  c.hot = v;
  save();
  updateTransport();
});

els.rows.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('.ed')) e.target.blur();
});

/* ---------------- Buttons ---------------- */

const onButton = (btn, fn) => btn.addEventListener('click', () => { fn(); btn.blur(); });
onButton(els.playBtn, playPause);
onButton(els.fadeBtn, fadeOut);
els.boostRange.addEventListener('input', () => {
  const c = selectedCue();
  if (c && c.type === 'audio') setCueVolume(c, Number(els.boostRange.value));
});
els.boostRange.addEventListener('change', () => { save(); els.boostRange.blur(); });
onButton(els.boostReset, () => {
  const c = selectedCue();
  if (!c || c.type !== 'audio') return;
  setCueVolume(c, 100);
  save();
});
onButton(els.nextBtn, nextAndPlay);
onButton(els.stopAllBtn, stopAll);
onButton(els.editBtn, () => setEditMode(!editMode));
onButton(els.resetBtn, resetToDefault);
onButton(els.addBtn, () => openAddDialog(null));
onButton(els.archiveBtn, openArchiveDialog);

els.addDialog.addEventListener('click', e => {
  const tab = e.target.closest('.tab');
  if (tab) { showTab(tab.dataset.tab); return; }
  const itemEl = e.target.closest('.lib-item');
  if (!itemEl) return;
  const ref = itemEl.dataset.ref;
  if (e.target.closest('.lib-play')) { togglePreview(ref); return; }
  const addBtn = e.target.closest('.lib-add');
  if (addBtn) {
    const entry = findLibraryEntry(ref);
    if (!entry) return;
    addFromLibrary(entry);
    renderLibrary();
    const again = els.libraryList.querySelector(`.lib-item[data-ref="${CSS.escape(ref)}"] .lib-add`);
    if (again) { again.textContent = 'Added ✓'; again.classList.add('done'); }
  }
});
els.addDialog.addEventListener('close', () => { stopPreview(); addTarget.afterId = null; });

els.dropzone.addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); els.dropzone.classList.add('over'); } });
els.dropzone.addEventListener('dragleave', () => els.dropzone.classList.remove('over'));
els.dropzone.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  els.dropzone.classList.remove('over');
  addFiles(e.dataTransfer.files);
});

els.archiveDialog.addEventListener('click', e => {
  const itemEl = e.target.closest('.lib-item');
  if (!itemEl) return;
  if (e.target.closest('.arc-restore')) restoreCue(itemEl.dataset.id);
  else if (e.target.closest('.arc-delete')) deleteForever(itemEl.dataset.id);
});
els.fileInput.addEventListener('change', () => {
  if (els.fileInput.files.length) addFiles(els.fileInput.files);
  els.fileInput.value = '';
});
els.autoAdvance.checked = !!state.autoAdvance;
els.autoAdvance.addEventListener('change', () => {
  state.autoAdvance = els.autoAdvance.checked;
  save();
  els.autoAdvance.blur();
});

/* ---------------- Keyboard ---------------- */

const isTextField = t => t instanceof HTMLElement && t.matches('input:not([type=checkbox]):not([type=range]), textarea, select, [contenteditable="true"]');

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (dialogOpen() || isTextField(e.target)) return;
  const k = e.key;
  if (k === ' ' || k === 'Spacebar') {
    e.preventDefault();
    if (!e.repeat) playPause();
    return;
  }
  if (e.repeat) return;
  if (k === 'Escape') { if (menu.openFor) closeMenu(); else stopAll(); return; }
  if (k === 'ArrowDown') { e.preventDefault(); moveSelection(1); return; }
  if (k === 'ArrowUp') { e.preventDefault(); moveSelection(-1); return; }
  if (k.length !== 1) return;
  const up = k.toUpperCase();
  if (up === 'F') { fadeOut(); return; }
  if (up === 'N') { nextAndPlay(); return; }
  const c = state.cues.find(x => x.type === 'audio' && x.hot === up);
  if (c) { e.preventDefault(); triggerHotkey(c); }
});
// stop Space from also "clicking" a focused button or checkbox
document.addEventListener('keyup', e => {
  if (dialogOpen()) return;
  if ((e.key === ' ' || e.key === 'Spacebar') && !isTextField(e.target)) e.preventDefault();
});

/* ---------------- Drop files from the computer ---------------- */

const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
let dragDepth = 0;
els.cuelist.addEventListener('dragenter', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth++;
  els.cuelist.classList.add('file-over');
});
els.cuelist.addEventListener('dragover', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
});
els.cuelist.addEventListener('dragleave', e => {
  if (!hasFiles(e)) return;
  if (--dragDepth <= 0) { dragDepth = 0; els.cuelist.classList.remove('file-over'); }
});
els.cuelist.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  els.cuelist.classList.remove('file-over');
  addTarget.afterId = null;
  addFiles(e.dataTransfer.files);
});
// a file dropped anywhere else should not open in the tab
window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
window.addEventListener('drop', e => { if (hasFiles(e)) e.preventDefault(); });

/* ---------------- Start ---------------- */

if (state.selectedId != null && !cueById(state.selectedId)) state.selectedId = state.cues[0]?.id ?? END;
for (const c of state.cues) ensureSound(c);
render();
renderArchive();
scrollToSelected();

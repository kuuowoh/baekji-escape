/* ==========================================================
 * 백지탈출 — progress.js  (학습 기록 · 배지)
 *
 * 다른 화면이 보내는 소식(이벤트)을 듣고 기록만 해요. 화면은 home-ui.js가 그려요.
 *   baekji:mode               화면을 바꿨어요 → 마지막 활동
 *   baekji:analyzed           코드가 바뀌었어요 → 마지막 활동 (잠깐 모아서)
 *   baekji:practice-stage     필사 n단계를 열었어요
 *   baekji:practice-complete  필사 n단계를 끝냈어요 → 컨페티 · 배지
 *   baekji:bug-solved         버그를 고쳤어요 → 컨페티 · 배지
 *   baekji:dict-open          사전에서 단어를 펼쳤어요 → 펼쳐본 단어 수
 *
 * 저장: localStorage 'baekji-escape:progress:v1'
 *   { last: { mode, lang, code, title, mine, stage, range, stageDone, solved, word, dictKey, at },
 *     lastPractice: { title, stage, stageDone, at }   ← 홈 '학습 흐름' 02 카드의 진행 표시
 *     dictSeen: { 'python:3': 1, ... }, badges: { first: 받은 시각, ... } }
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const App = window.BaekjiApp;
  const C = window.BaekjiCelebrate;
  if (!B || !App) return;

  const STORE_KEY = 'baekji-escape:progress:v1';
  const PRACTICE_KEY = 'baekji-escape:practice:v1';
  const DEBUG_KEY = 'baekji-escape:debug:v1';
  const MAX_CODE = 20000; // 이보다 긴 코드는 이어하기에 저장하지 않아요 (지금 입력창 코드로 열어요)

  /* ---------- 배지 4종 ---------- */
  const BADGES = [
    { id: 'first', icon: '🚪', name: '첫 탈출', how: '필사 한 단계를 끝내거나 버그 하나를 고치면 받아요.', got: '처음으로 하나를 끝까지 해냈어요!' },
    { id: 'perfect', icon: '✍️', name: '필사 만점', how: '① 따라 쓰기를 정확도 100%로 끝내면 받아요.', got: '한 글자도 안 틀리고 따라 썼어요!' },
    { id: 'self', icon: '🧩', name: '스스로 해결', how: '힌트를 1개 이하로 보고 버그를 고치면 받아요.', got: '힌트 1개 이하로 버그를 고쳤어요!' },
    { id: 'nohint', icon: '🎯', name: '힌트 없이', how: '힌트를 하나도 안 보고 버그를 고치면 받아요.', got: '힌트 없이 혼자 버그를 고쳤어요!' },
  ];
  const BADGE = Object.fromEntries(BADGES.map((b) => [b.id, b]));

  /* ---------- 저장 ---------- */
  const readJson = (key) => { try { return JSON.parse(window.localStorage.getItem(key)) || {}; } catch (e) { return {}; } };
  const data = Object.assign({ last: null, lastPractice: null, dictSeen: {}, badges: {} }, readJson(STORE_KEY));
  if (!data.dictSeen || typeof data.dictSeen !== 'object') data.dictSeen = {};
  if (!data.badges || typeof data.badges !== 'object') data.badges = {};
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* 저장이 막혀도 앱은 계속 */ }
    document.dispatchEvent(new CustomEvent('baekji:progress'));
  }

  /* ---------- 코드 이름: 예제면 예제 제목, 직접 쓴 코드면 "내 코드" + 첫 줄 ---------- */
  const cleanTitle = (t) => String(t || '').replace(/^[①-⑳\d.\s]+/, '').trim();
  const lineSet = (src) => String(src || '').split('\n').map((l) => l.replace(/\s+/g, '')).filter(Boolean);
  /** 두 코드의 줄이 얼마나 겹치는지 (0~1). 예제를 조금 고친 코드도 그 예제로 알아봐요. */
  function overlap(a, b) {
    const A = lineSet(a);
    const Bs = new Set(lineSet(b));
    if (!A.length || !Bs.size) return 0;
    return A.filter((l) => Bs.has(l)).length / Math.max(A.length, Bs.size);
  }
  function titleOf(langId, code) {
    const src = String(code || '');
    if (!src.trim()) return { title: '빈 코드', mine: true };
    const L = B.languages[langId];
    const pool = [].concat((L && L.examples) || [], (B.debug && B.debug.examples && B.debug.examples[langId]) || []);
    const exact = pool.find((ex) => ex.code.trim() === src.trim());
    if (exact) return { title: cleanTitle(exact.title), mine: false };
    let best = null;
    let bestScore = 0;
    pool.forEach((ex) => { const s = overlap(src, ex.code); if (s > bestScore) { bestScore = s; best = ex; } });
    if (best && bestScore >= 0.6) return { title: cleanTitle(best.title), mine: false };
    const first = src.split('\n').map((l) => l.trim()).find(Boolean) || '';
    const snip = first.length > 18 ? first.slice(0, 18) + '…' : first;
    return { title: '내 코드', snip, mine: true };
  }

  /* ---------- 마지막 활동 ---------- */
  /** force: 방금 떠난 화면을 마지막으로 한 번 더 적을 때 (지금 화면이 아니어도) */
  function noteFromApp(mode, force) {
    if (!['read', 'practice', 'debug'].includes(mode) || (!force && App.getMode() !== mode)) return;
    const app = App.get();
    const code = app.code || '';
    if (!code.trim()) return; // 빈 코드는 이어할 게 없어요
    const t = titleOf(app.lang.id, code);
    const prev = data.last;
    const rec = {
      mode, lang: app.lang.id, code: code.length <= MAX_CODE ? code : null,
      title: t.title, snip: t.snip || '', mine: t.mine, at: Date.now(),
    };
    if (mode === 'practice') {
      const cur = window.BaekjiPractice && window.BaekjiPractice.current ? window.BaekjiPractice.current() : null;
      if (!cur || !cur.stage) return; // 범위 고르기 화면 등 아직 단계가 없을 때
      rec.stage = cur.stage;
      rec.range = cur.range;
      rec.stageDone = (cur.done || []).includes(cur.stage);
      data.lastPractice = { title: t.title, stage: rec.stage, stageDone: rec.stageDone, at: rec.at };
    }
    if (mode === 'debug' && prev && prev.mode === 'debug' && prev.solved && prev.code === rec.code) rec.solved = true;
    data.last = rec;
    save();
  }

  let noteTimer = null;
  let curMode = App.getMode();
  document.addEventListener('baekji:mode', (e) => {
    const mode = e.detail && e.detail.mode;
    clearTimeout(noteTimer);
    // 떠나는 화면의 마지막 모습(방금 고친 코드 등)을 먼저 적어요
    const prev = curMode;
    curMode = mode;
    if (prev !== mode) noteFromApp(prev, true);
    if (mode === 'dict') {
      // 단어를 펼치면 baekji:dict-open 이 단어까지 적어요
      data.last = { mode: 'dict', lang: App.get().lang.id, at: Date.now() };
      save();
      return;
    }
    // 필사는 단계가 정해진 뒤에 적어야 해서 한 박자 늦게
    setTimeout(() => noteFromApp(mode), 0);
  });
  document.addEventListener('baekji:analyzed', () => {
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => noteFromApp(App.getMode()), 600);
  });
  document.addEventListener('baekji:practice-stage', () => setTimeout(() => noteFromApp('practice'), 0));

  /* ---------- 배지 ---------- */
  /** ids 중 처음 받는 배지만 기록하고 돌려줘요 */
  function award(ids) {
    const fresh = ids.filter((id) => BADGE[id] && !data.badges[id]);
    fresh.forEach((id) => { data.badges[id] = Date.now(); });
    if (fresh.length) save();
    return fresh.map((id) => BADGE[id]);
  }
  /** 컨페티 + (새 배지가 있으면) 축하 카드 */
  function celebrate(fresh) {
    if (C) C.confetti();
    if (C && fresh.length) setTimeout(() => C.badgeCard(fresh), 200);
  }

  document.addEventListener('baekji:practice-complete', (e) => {
    const d = e.detail || {};
    if (data.last && data.last.mode === 'practice' && data.last.stage === d.n) { data.last.stageDone = true; data.last.at = Date.now(); save(); }
    if (data.lastPractice && data.lastPractice.stage === d.n) { data.lastPractice.stageDone = true; save(); }
    const ids = ['first'];
    if (d.n === 1 && d.acc === 100) ids.push('perfect');
    celebrate(award(ids));
  });

  document.addEventListener('baekji:bug-solved', (e) => {
    const d = e.detail || {};
    const n = Number(d.hints) || 0;
    const app = App.get();
    if (App.getMode() === 'debug') {
      const t = titleOf(app.lang.id, app.code);
      data.last = {
        mode: 'debug', lang: app.lang.id, code: app.code.length <= MAX_CODE ? app.code : null,
        title: t.title, snip: t.snip || '', mine: t.mine, solved: true, at: Date.now(),
      };
      save();
    }
    const ids = ['first'];
    if (n <= 1) ids.push('self');
    if (n === 0) ids.push('nohint');
    celebrate(award(ids));
  });

  document.addEventListener('baekji:dict-open', (e) => {
    const d = e.detail || {};
    if (!d.key) return;
    data.dictSeen[d.key] = 1;
    data.last = { mode: 'dict', lang: d.lang, dictKey: d.key, word: d.word, at: Date.now() };
    save();
  });

  /* ---------- 숫자 모으기 (홈의 '내 기록') ---------- */
  function stats() {
    const pr = readJson(PRACTICE_KEY);
    let stages = 0;
    let codes = 0;
    Object.values(pr).forEach((r) => {
      const n = r && r.done ? Object.keys(r.done).length : 0;
      stages += n;
      if (n) codes++;
    });
    const dbg = readJson(DEBUG_KEY);
    return {
      stages,
      codes,
      solved: Number(dbg.solved) || 0,
      self: Number(dbg.self) || 0,
      words: Object.keys(data.dictSeen).length,
    };
  }

  /** 이 기능이 생기기 전 기록으로도 받을 수 있는 배지는 조용히 챙겨 줘요 (축하 카드 없이) */
  (function catchUp() {
    const ids = [];
    const pr = readJson(PRACTICE_KEY);
    Object.values(pr).forEach((r) => {
      if (!r || !r.done) return;
      if (Object.keys(r.done).length) ids.push('first');
      if (r.done[1] && r.done[1].acc === 100) ids.push('perfect');
    });
    const dbg = readJson(DEBUG_KEY);
    if (Number(dbg.solved) > 0) ids.push('first');
    if (Number(dbg.self) > 0) ids.push('self');
    (dbg.history || []).forEach((h) => {
      if (h && h.hints <= 1) ids.push('self');
      if (h && h.hints === 0) ids.push('nohint');
    });
    award(Array.from(new Set(ids)));
  })();

  window.BaekjiProgress = {
    BADGES,
    last: () => data.last,
    lastPractice: () => data.lastPractice || (data.last && data.last.mode === 'practice'
      ? { title: data.last.title, stage: data.last.stage, stageDone: data.last.stageDone, at: data.last.at } : null),
    stats,
    titleOf,
    badges: () => BADGES.map((b) => Object.assign({ at: data.badges[b.id] || null }, b)),
  };
})();

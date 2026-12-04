/* ==========================================================
 * 백지탈출 — app.js
 * 화면 담당: 입력창 ↔ 분석 결과 연결, 범례(집중 모드), 단어 설명 카드,
 * 이름 바꿔보기, 예제 불러오기, 자동 저장(localStorage)
 *
 * 분석 자체는 engine/*.js 와 languages/*.js 가 해요.
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const { esc, josa } = B.util;

  const STORE_KEY = 'baekji-escape:v1';
  const $ = (sel) => document.querySelector(sel);

  const el = {
    langSeg: $('#langSeg'),
    example: $('#exampleSelect'),
    input: $('#codeInput'),
    clear: $('#clearBtn'),
    status: $('#statusText'),
    save: $('#saveText'),
    notes: $('#notesToggle'),
    tip: $('#tipBar'),
    tipClose: $('#tipClose'),
    langBanner: $('#langBanner'),
    modeTabs: $('#modeTabs'),
    homeView: $('#homeView'),
    readView: $('#readView'),
    practiceView: $('#practiceView'),
    debugView: $('#debugView'),
    dictView: $('#dictView'),
    legend: $('#legend'),
    focusBanner: $('#focusBanner'),
    scroll: $('#resultScroll'),
    view: $('#codeView'),
    pop: $('#popover'),
    toast: $('#toast'),
    pageTitle: $('#pageTitle'),
    gutter: $('#inputGutter'),
    analyzeBtn: $('#analyzeBtn'),
    exampleBtn: $('#exampleBtn'),
    exampleMenu: $('#exampleMenu'),
    langLabel: $('#langLabel'),
    resultPanel: $('#resultPanel'),
  };
  const MODE_TITLE = { home: '홈', read: '코드 읽기', practice: '필사 연습', debug: '힌트 디버깅', dict: '언어 사전' };

  const LEGEND = [
    { cat: 'syntax', label: '문법', short: '문법', sub: '외워야 해요', icon: '🟦' },
    { cat: 'tool', label: '미리 만들어진 도구', short: '도구', sub: '외워야 해요 · 문법은 아님', icon: '🟪' },
    { cat: 'name', label: '내가 지은 이름', short: '내 이름', sub: '마음대로 바꿔도 돼요', icon: '🟨' },
    { cat: 'value', label: '값', short: '값', sub: '숫자 · 글자', icon: '🟩' },
    { cat: 'comment', label: '메모', short: '메모', sub: '컴퓨터는 안 읽어요', icon: '⬜' },
  ];
  const CAT_META = {
    syntax: { label: '문법', icon: '🟦', note: '언어가 정해 둔 단어라 철자 그대로 외워서 써야 해요. 이름으로는 쓸 수 없어요.' },
    tool: { label: '미리 만들어진 도구', icon: '🟪', note: '누군가 미리 만들어 둔 도구예요. 이름을 정확히 써야 불러올 수 있어요. (문법은 아니에요!)' },
    name: { label: '내가 지은 이름', icon: '🟨' },
    value: { label: '값', icon: '🟩' },
    comment: { label: '메모', icon: '⬜' },
    op: { label: '기호', icon: '🔣' },
  };
  const ROLE_LABEL = {
    var: '변수 — 값을 담는 상자의 이름표',
    func: '함수 — 레시피의 이름',
    method: '메서드 — 붕어빵 틀 안에 적은 레시피 이름',
    param: '매개변수 — 레시피에 넣는 재료의 이름',
    loopvar: '반복용 상자 — 하나씩 꺼낸 것을 담는 상자의 이름',
    class: '클래스 — 붕어빵 틀의 이름',
    alias: '별명 — 공구함이나 도구에 붙인 짧은 이름',
    field: '칸 이름 — 세트(객체·구조체) 안의 작은 상자',
    macro: '약속한 이름 — #define으로 값에 붙인 이름',
    struct: '구조체 이름 — 상자 세트 설계도의 이름',
    type: '종류 이름 — typedef로 붙인 별명',
    const: '메뉴 항목 이름 — enum 번호 목록의 항목',
    unknown: '이름',
  };

  /* ---------- 상태 + 저장 ---------- */
  const state = {
    langId: null,
    codes: {},
    notes: true,
    tipHidden: false,
    focus: null,
    result: null,
    popTokIndex: null,
    saveOk: true,
    dismissedGuess: null, // '그대로 볼게요'를 누른 조합 (예: 'python>c')
    mode: 'home',         // 'home' 홈 / 'read' 코드 읽기 / 'practice' 필사 연습 / 'debug' 힌트 디버깅 / 'dict' 언어 사전
  };

  function loadStore() {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) || {} : {};
    } catch (e) {
      return {};
    }
  }
  function saveStore() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({
        lang: state.langId, codes: state.codes, notes: state.notes, tipHidden: state.tipHidden, mode: state.mode,
      }));
      state.saveOk = true;
    } catch (e) {
      state.saveOk = false; // 저장이 막혀 있어도 앱은 계속 돌아가요
    }
    el.save.textContent = state.saveOk ? '✓ 자동 저장됨' : '저장할 수 없는 환경이에요 (새로고침하면 사라져요)';
    el.save.classList.toggle('bad', !state.saveOk);
  }

  const lang = () => B.languages[state.langId];

  /* ---------- 시작 ---------- */
  function init() {
    const saved = loadStore();
    state.codes = saved.codes && typeof saved.codes === 'object' ? saved.codes : {};
    state.notes = saved.notes !== false;
    state.tipHidden = !!saved.tipHidden;
    state.langId = B.languages[saved.lang] ? saved.lang : B.languageOrder[0];
    // 새로고침하면 마지막으로 보던 화면을 그대로 (처음 온 사람은 홈)
    state.mode = ['home', 'read', 'practice', 'debug', 'dict'].includes(saved.mode) ? saved.mode : 'home';

    buildLangButtons();
    setMode(state.mode, true);
    el.notes.checked = state.notes;
    el.tip.hidden = state.tipHidden;
    switchLanguage(state.langId, true);
    bindEvents();
  }

  function buildLangButtons() {
    el.langSeg.innerHTML = B.languageOrder.map((id) => {
      const L = B.languages[id];
      return `<button type="button" role="radio" data-lang="${esc(id)}" aria-checked="${id === state.langId}">${esc(L.label)}</button>`;
    }).join('');
  }

  function buildExampleSelect() {
    const L = lang();
    el.example.innerHTML = `<option value="">📚 예제 불러오기…</option>` +
      L.examples.map((ex, i) => `<option value="${i}">${esc(ex.title)}</option>`).join('');
    el.example.value = '';
  }

  /** keepCode: 언어만 바꾸고 입력창의 코드는 그대로 둬요 (언어 잘못 골랐을 때) */
  function switchLanguage(id, first, keepCode) {
    const current = el.input.value;
    if (!first) {
      if (keepCode) delete state.codes[state.langId]; // 잘못 붙여넣은 코드는 원래 언어 쪽에 남기지 않아요
      else state.codes[state.langId] = current;
    }
    state.langId = id;
    state.dismissedGuess = null;
    el.langSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === id)));
    buildExampleSelect();
    const saved = state.codes[id];
    if (keepCode) el.input.value = current;
    else el.input.value = typeof saved === 'string' ? saved : (lang().examples[0] ? lang().examples[0].code : '');
    state.focus = null;
    closePopover();
    analyzeNow();
    saveStore();
  }

  /* ---------- 모드 탭 (홈 / 코드 읽기 / 필사 연습 / 힌트 디버깅 / 언어 사전) ---------- */
  function setMode(mode, quiet) {
    state.mode = mode;
    el.modeTabs.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    if (el.homeView) el.homeView.hidden = mode !== 'home';
    el.readView.hidden = mode !== 'read';
    el.practiceView.hidden = mode !== 'practice';
    el.debugView.hidden = mode !== 'debug';
    if (el.dictView) el.dictView.hidden = mode !== 'dict';
    if (el.pageTitle) el.pageTitle.textContent = MODE_TITLE[mode] || '';
    document.body.dataset.mode = mode;
    // 휴대폰은 페이지 전체가 스크롤돼서, 화면을 바꾸면 맨 위부터 보여줘요
    if (!quiet && window.matchMedia('(max-width: 860px)').matches) window.scrollTo(0, 0);
    closeExampleMenu();
    closePopover();
    if (mode !== 'read') hideToast(); // 필사·디버깅·사전 화면의 안내 칸을 가리지 않게
    if (!quiet) saveStore();
    document.dispatchEvent(new CustomEvent('baekji:mode', { detail: { mode } }));
  }

  /* ---------- 분석 + 그리기 ---------- */
  let timer = null;
  function scheduleAnalyze() {
    clearTimeout(timer);
    timer = setTimeout(() => { analyzeNow(); saveStore(); }, 140);
  }

  function analyzeNow() {
    state.codes[state.langId] = el.input.value;
    try {
      state.result = B.analyze(el.input.value, lang());
    } catch (e) {
      console.error(e);
      state.result = null;
    }
    render();
    // 필사 연습 화면 등 다른 화면에 "코드가 바뀌었어요"라고 알려요
    document.dispatchEvent(new CustomEvent('baekji:analyzed'));
  }

  function render() {
    const r = state.result;
    renderLangBanner(r);
    renderLegend(r);
    renderFocusBanner(r);
    renderCode(r);
    const code = el.input.value;
    const lines = code ? code.split('\n').length : 0;
    el.status.textContent = code ? `${lines}줄 · ${code.length}글자` : '쓰는 즉시 분석돼요';
    if (el.langLabel) el.langLabel.textContent = lang().label;
    syncGutter();
  }

  /* ---------- 입력창 줄 번호 ---------- */
  const ED_LH = 26; // style.css 의 #codeInput line-height 와 같아야 해요
  function syncGutter() {
    if (!el.gutter) return;
    const n = Math.max(el.input.value.split('\n').length, Math.ceil(el.input.clientHeight / ED_LH));
    if (el.gutter.childElementCount !== n) {
      el.gutter.innerHTML = Array.from({ length: n }, (_, i) => `<div>${i + 1}</div>`).join('');
    }
    el.gutter.scrollTop = el.input.scrollTop;
  }

  /* ---------- [예제] 메뉴 (위쪽 '예제 불러오기'와 같은 목록) ---------- */
  function openExampleMenu() {
    const L = lang();
    el.exampleMenu.innerHTML = L.examples.map((ex, i) => `<button type="button" role="menuitem" data-ex="${i}">${esc(ex.title)}</button>`).join('');
    el.exampleMenu.hidden = false;
    el.exampleBtn.setAttribute('aria-expanded', 'true');
    const first = el.exampleMenu.querySelector('button');
    if (first) first.focus();
  }
  function closeExampleMenu() {
    if (!el.exampleMenu || el.exampleMenu.hidden) return;
    el.exampleMenu.hidden = true;
    el.exampleBtn.setAttribute('aria-expanded', 'false');
  }

  /** 다른 언어 코드처럼 보이면 알려주는 배너 */
  function renderLangBanner(r) {
    const guess = r && r.wrongLang;
    const key = guess ? state.langId + '>' + guess : null;
    if (!guess || state.dismissedGuess === key) { el.langBanner.hidden = true; el.langBanner.innerHTML = ''; return; }
    const G = B.languages[guess];
    el.langBanner.innerHTML = `
      <span class="lb-text">🔎 <b>${esc(G.label)} 코드 같아요!</b> 지금은 ${esc(lang().label)} 규칙으로 읽고 있어서 색과 설명이 엉뚱할 수 있어요.</span>
      <span class="lb-actions">
        <button type="button" class="btn-primary" data-switch-lang="${esc(guess)}">${esc(G.label)}${josa(G.label, '으로/로')} 바꾸기</button>
        <button type="button" class="btn-ghost" data-dismiss-guess>그대로 볼게요</button>
      </span>`;
    el.langBanner.hidden = false;
  }

  function renderLegend(r) {
    const counts = r ? r.counts : {};
    el.legend.innerHTML = LEGEND.map((g) => `
      <button type="button" class="lg lg-${g.cat}" data-cat="${g.cat}" aria-pressed="${state.focus === g.cat}"
        title="${g.label} — ${g.sub}. 누르면 ${g.label}만 진하게 보여요" aria-label="${g.label} ${counts[g.cat] || 0}개 — 누르면 이것만 진하게 보여요">
        <span class="lg-lb">${g.short}</span><span class="cnt">${counts[g.cat] || 0}</span>
      </button>`).join('');
  }

  function renderFocusBanner(r) {
    const f = state.focus;
    if (!f || !r) { el.focusBanner.hidden = true; el.focusBanner.innerHTML = ''; return; }
    const chips = (cat) => {
      const m = r.uniq[cat];
      if (!m || !m.size) return '';
      return [...m.entries()].map(([word, tok]) =>
        `<button type="button" class="chip c-${cat}" data-jump="${tok.i}">${esc(word)}</button>`).join(' ');
    };
    let html = '';
    if (f === 'name') {
      html = r.names.size
        ? `<span class="fb-text">🟨 이 코드에서 <b>마음대로 바꿔도 되는 이름</b>은 이것뿐이에요:</span> ${chips('name')}`
        : '<span class="fb-text">🟨 이 코드에는 내가 지은 이름이 아직 없어요.</span>';
    } else if (f === 'syntax') {
      html = r.uniq.syntax.size ? `<span class="fb-text">🟦 외워야 하는 <b>문법 단어</b>:</span> ${chips('syntax')}` : '<span class="fb-text">🟦 이 코드에는 문법 단어가 없어요.</span>';
    } else if (f === 'tool') {
      html = r.uniq.tool.size ? `<span class="fb-text">🟪 이 코드에서 쓴 <b>미리 만들어진 도구</b>:</span> ${chips('tool')}` : '<span class="fb-text">🟪 이 코드에는 미리 만들어진 도구가 없어요.</span>';
    } else if (f === 'value') {
      html = `<span class="fb-text">🟩 숫자와 글자(문자열) 같은 <b>값</b>이 ${r.counts.value}개 있어요. 따옴표 안의 글자는 컴퓨터가 해석하지 않고 그대로 써요.</span>`;
    } else if (f === 'comment') {
      html = `<span class="fb-text">⬜ <b>메모</b>가 ${r.counts.comment}개 있어요. 메모는 지워도 프로그램이 똑같이 돌아가요.</span>`;
    }
    el.focusBanner.innerHTML = html + '<span class="fb-hint">범례를 한 번 더 누르면 원래대로 돌아가요.</span>';
    el.focusBanner.hidden = false;
  }

  function renderCode(r) {
    el.view.className = 'code-view' + (state.focus ? ' focus-' + state.focus : '');
    if (!r || !r.src.trim()) {
      el.view.innerHTML = `
        <div class="empty">
          <div class="big">📄</div>
          <p><b>아직 백지예요!</b></p>
          <p>왼쪽에 코드를 붙여넣거나, 위에서 예제를 골라보세요.</p>
          <button type="button" class="btn-primary" id="loadFirstExample">첫 번째 예제 불러오기</button>
        </div>`;
      return;
    }
    const out = [];
    let cur = [];
    let lineIdx = 0;
    const flush = () => {
      out.push(lineHtml(r, lineIdx, cur.join('')));
      cur = [];
      lineIdx++;
    };
    for (const t of r.tokens) {
      if (t.type === 'nl') { flush(); continue; }
      const parts = t.text.split('\n');
      parts.forEach((part, pi) => {
        if (pi > 0) flush();
        if (part) cur.push(tokHtml(r, t, part, pi));
      });
    }
    flush();
    el.view.innerHTML = out.join('');
  }

  function lineHtml(r, i, codeHtml) {
    const ln = r.lines[i] || { notes: [], warns: [], indent: 0 };
    const notes = state.notes ? ln.notes : [];
    let html = `<div class="row${ln.warns.length ? ' has-warn' : ''}" data-line="${i}"><span class="ln">${i + 1}</span><code class="src">${codeHtml || ' '}</code></div>`;
    if (notes.length || ln.warns.length) {
      const indent = Math.min(ln.indent || 0, 24);
      html += `<div class="bubbles" style="--indent:${indent}ch">` +
        notes.map((n) => `<div class="bubble note">${n}</div>`).join('') +
        ln.warns.map((w) => `<div class="bubble warn"><span class="wi">⚠️</span> ${w}</div>`).join('') +
        '</div>';
    }
    return html;
  }

  const INVISIBLE = /[ 　​﻿   ]/;

  function tokHtml(r, t, part, pieceIndex) {
    if (t.type === 'ws') return esc(part);
    let inner = esc(part);
    if (t.type === 'string' && t.cat === 'value') inner = markString(r, t, part);
    if (t.type === 'unknown' && INVISIBLE.test(part)) inner = '<span class="invis" title="눈에 안 보이는 특수 공백">␣</span>';
    if (!t.cat) return t.warn ? `<span class="warn-tok">${inner}</span>` : inner;
    const cls = ['tok', 'c-' + t.cat];
    if (t.warn) cls.push('warn-tok');
    if (t.role === 'main' || t.role === 'convention') cls.push('promise');
    const label = t.cat === 'op' ? `기호 ${part}` : `${CAT_META[t.cat].label}: ${part}`;
    return `<span class="${cls.join(' ')}" data-t="${t.i}" tabindex="${pieceIndex === 0 ? 0 : -1}" role="button" aria-label="${esc(label)}">${inner}</span>`;
  }

  /** 문자열 안의 빈칸(%d, {})과 특수 기호(\n)를 표시 */
  function markString(r, t, part) {
    const L = r.lang;
    let html = '';
    if (t.fPiece) {
      // f-문자열 조각: 앞쪽의 }(+형식)과 끝의 { 를 빈칸 표시로
      const lead = /^(?:[:!][^}]*)?\}(?!\})/.exec(part);
      const tailBrace = /(^|[^{])\{$/.test(part);
      const start = lead ? lead[0].length : 0;
      const end = tailBrace ? part.length - 1 : part.length;
      return (lead ? `<span class="ph">${esc(lead[0])}</span>` : '') +
        escapeMarks(part.slice(start, end)) +
        (tailBrace ? '<span class="ph">{</span>' : '');
    }
    if (!L.placeholderRe) return escapeMarks(part);
    const re = new RegExp(L.placeholderRe.source + '|\\\\.', 'g');
    let last = 0;
    let m;
    while ((m = re.exec(part))) {
      html += esc(part.slice(last, m.index));
      const s = m[0];
      if (s[0] === '\\') html += `<span class="esc">${esc(s)}</span>`;
      else if (s === '%%') html += esc(s);
      else html += `<span class="ph">${esc(s)}</span>`;
      last = m.index + s.length;
    }
    return html + esc(part.slice(last));
  }
  function escapeMarks(s) {
    return esc(s).replace(/\\(.)/g, '<span class="esc">\\$1</span>');
  }

  /* ---------- 단어 설명 카드 ---------- */
  function tokenEl(i) { return el.view.querySelector(`[data-t="${i}"]`); }

  function openPopover(i, extraTop) {
    const r = state.result;
    const t = r && r.tokens[i];
    if (!t || !t.cat) return;
    const anchor = tokenEl(i);
    if (!anchor) return;
    el.view.querySelectorAll('.tok.active').forEach((n) => n.classList.remove('active'));
    el.view.querySelectorAll(`[data-t="${i}"]`).forEach((n) => n.classList.add('active'));
    state.popTokIndex = i;
    el.pop.innerHTML = (extraTop || '') + cardHtml(r, t);
    el.pop.dataset.cat = t.cat;
    el.pop.hidden = false;
    placePopover(anchor);
    el.pop.focus({ preventScroll: true });
    const input = el.pop.querySelector('.rn-row input');
    if (input) input.addEventListener('input', () => liveValidate(input));
  }

  function closePopover(returnFocus) {
    if (el.pop.hidden) return;
    const i = state.popTokIndex;
    el.pop.hidden = true;
    el.pop.innerHTML = '';
    state.popTokIndex = null;
    el.view.querySelectorAll('.tok.active').forEach((n) => n.classList.remove('active'));
    if (returnFocus && i != null) { const a = tokenEl(i); if (a) a.focus({ preventScroll: true }); }
  }

  function placePopover(anchor) {
    const mobile = window.matchMedia('(max-width: 860px)').matches;
    el.pop.classList.toggle('sheet', mobile);
    if (mobile) { el.pop.style.left = ''; el.pop.style.top = ''; return; }
    const a = anchor.getBoundingClientRect();
    const pw = el.pop.offsetWidth;
    const ph = el.pop.offsetHeight;
    const vw = document.documentElement.clientWidth;
    let left = a.left + window.scrollX;
    left = Math.max(window.scrollX + 12, Math.min(left, window.scrollX + vw - pw - 12));
    let top = a.bottom + window.scrollY + 8;
    if (a.bottom + ph + 16 > window.innerHeight && a.top - ph - 8 > 0) top = a.top + window.scrollY - ph - 8;
    el.pop.style.left = left + 'px';
    el.pop.style.top = top + 'px';
  }

  /** 단어 카드 = 종류별 설명 + (사전에 있으면) [📚 사전에서 보기] */
  function cardHtml(r, t) {
    return cardBody(r, t) + dictLinkHtml(r, t);
  }
  function dictLinkHtml(r, t) {
    const D = B.dictionary;
    const entry = D && D.find(r.lang.id, t);
    if (!entry) return '';
    return `<div class="pop-dict"><button type="button" class="pop-dict-link" data-dict="${esc(entry.key)}"><span aria-hidden="true">📖</span> 사전에서 자세히 보기</button> <span class="pop-small">${esc(r.lang.label)} 사전의 <code>${esc(entry.word)}</code> — 모양·예·주의·다른 언어로는</span></div>`;
  }

  function cardBody(r, t) {
    const L = r.lang;
    const meta = CAT_META[t.cat];
    const word = t.type === 'directive' ? t.word : t.type === 'comment' ? (t.text.length > 40 ? t.text.slice(0, 38) + '…' : t.text) : fullText(r, t);
    let html = `
      <div class="pop-head">
        <span class="pop-cat c-${t.cat}">${meta.icon} ${meta.label}</span>
        <button type="button" class="pop-close" data-close aria-label="닫기">×</button>
      </div>
      <div class="pop-word">${esc(word.length > 60 ? word.slice(0, 58) + '…' : word)}</div>`;

    if (t.cat === 'name') return html + nameCard(r, t);
    if (t.cat === 'value' && !(L.dict.values && L.dict.values[t.text])) return html + valueCard(r, t);
    if (t.cat === 'comment') {
      const doc = t.role === 'docstring';
      return html + `<p class="pop-desc">${doc ? '설명 메모(독스트링)예요. 따옴표 세 개로 감싼 글은 보통 "이 레시피·틀이 하는 일"을 적어 둘 때 써요.' : '메모(주석)예요. 컴퓨터는 이 부분을 읽지 않아요. 코드를 읽을 사람에게 설명을 남기는 곳이에요.'}</p>
        <p class="pop-analogy">📝 코드 옆에 붙여 둔 포스트잇 메모예요. 떼어내도(지워도) 프로그램은 똑같이 돌아가요.</p>`;
    }

    const info = L.info(t, r.X) || {};
    if (info.badge) html += `<span class="badge${t.role === 'main' ? ' strong' : ''}">${esc(info.badge)}</span>`;
    if (info.desc) html += `<p class="pop-desc">${esc(info.desc)}</p>`;
    if (info.analogy) html += `<p class="pop-analogy">${esc(info.analogy)}</p>`;
    if (t.shadow) html += `<div class="pop-warn">⚠️ 이 코드에서는 이 도구 이름을 상자 이름으로 덮어썼어요. 그러면 원래 기능을 못 쓰게 돼요.</div>`;
    if (t.missingImport) html += `<div class="pop-warn">⚠️ 이 공구함을 쓰려면 먼저 가져와야(import) 해요.</div>`;
    if (info.warn) html += `<div class="pop-warn">⚠️ ${esc(info.warn)}</div>`;
    if (meta.note) html += `<p class="pop-small">${meta.note}</p>`;
    return html;
  }

  /** f-문자열은 조각을 합친 전체 글자 */
  function fullText(r, t) {
    if (!t.fGroup) return t.text;
    const pieces = r.tokens.filter((x) => x.fGroup === t.fGroup);
    return r.src.slice(pieces[0].start, pieces[pieces.length - 1].end);
  }

  function nameCard(r, t) {
    const e = r.names.get(B.nameKey(t));
    if (!e) return '';
    // 같은 글자지만 다른 쪽(칸 이름 ↔ 일반 이름)에 있는 이름
    const twin = r.names.get(e.isField ? e.name : '.' + e.name);
    let html = `<p class="pop-desc">${esc(ROLE_LABEL[e.role] || ROLE_LABEL.unknown)}</p>`;
    // 노란 상자: 마음대로 바꿔도 돼요 + 처음·사용 횟수
    html += `<div class="pop-free">
      <b>마음대로 바꿔도 돼요!</b>
      <span class="pf-stats">${e.defined ? `처음: <button type="button" class="pf-line" data-goto="${e.first.line}" title="그 줄 보기">${e.first.line + 1}줄</button> · ` : ''}사용: ${e.count}번</span>
    </div>`;
    html += '<p class="pop-small">이 이름은 코드를 쓴 사람이 지은 거예요. 같은 뜻이면 다른 이름으로 바꿔도 프로그램은 똑같이 돌아가요.</p>';
    if (twin) {
      html += e.isField
        ? `<p class="pop-small">💡 점(.) 뒤의 <b>칸 이름</b>이에요. 같은 글자의 일반 이름 '${esc(e.name)}'(${twin.count}번)과는 다른 이름표라 따로 세고, 따로 바뀌어요.</p>`
        : `<p class="pop-small">💡 같은 글자인 <b>칸 이름</b> '.${esc(e.name)}'(${twin.count}번)과는 다른 이름표라 따로 세고, 따로 바뀌어요.</p>`;
    }

    if (!e.defined) {
      html += `<div class="pop-warn">이 코드 안에서 만든 적이 없는 이름이라, 공구함이나 다른 파일에서 정해 둔 이름이거나 오타일 수 있어요. 그래서 여기서는 이름 바꾸기를 막아둘게요.</div>`;
      return html;
    }
    html += `
      <button type="button" class="btn-name" data-rename-open aria-expanded="false" aria-controls="renameForm">✏️ 이름 바꿔보기</button>
      <form class="rename" id="renameForm" data-old="${esc(e.key)}" novalidate hidden>
        <label for="renameInput">새 이름</label>
        <div class="rn-row">
          <input id="renameInput" value="${esc(e.name)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="renameHint renameMsg">
          <button type="submit" class="btn-primary">바꾸기</button>
        </div>
        <p class="rn-hint" id="renameHint">코드 전체의 ${e.isField ? '칸 이름 ' : ''}'${esc(e.name)}'${josa(e.name, '이/가')} 한 번에 바뀌어요. (글자·메모 속 같은 글자는 그대로) · 쓸 수 있는 글자: ${esc(r.lang.nameRule || '')}</p>
        <p class="rn-msg" id="renameMsg" role="alert"></p>
      </form>`;
    return html;
  }

  function valueCard(r, t) {
    const L = r.lang;
    if (t.type === 'number') {
      return '<p class="pop-desc">숫자 값이에요. 계산에 바로 쓸 수 있어요.</p><p class="pop-analogy">🔢 상자에 넣을 수 있는 "내용물"이에요.</p>';
    }
    if (t.type === 'directive' || t.type !== 'string') return '';
    const text = fullText(r, t);
    let html = '';
    if (t.role === 'userheader') {
      return '<p class="pop-desc">직접 만든 공구함(헤더 파일) 이름이에요. 따옴표로 감싸면 "내 폴더에서 찾아라"는 뜻이에요.</p>';
    }
    if (t.fGroup) {
      html += '<p class="pop-desc">f-문자열이에요. 따옴표 앞의 <b>f</b>는 "{ } 안에 상자 값을 끼워 넣어라"는 표시예요.</p>';
    } else if (t.char) {
      html += '<p class="pop-desc">글자 하나(char) 값이에요. 작은따옴표 안에는 딱 한 글자만 넣어요.</p>';
    } else {
      html += '<p class="pop-desc">글자(문자열) 값이에요. 따옴표 안의 글자는 컴퓨터가 해석하지 않고 그대로 써요.</p>';
    }
    html += '<p class="pop-analogy">🔤 따옴표는 "여기부터 여기까지가 글자예요"라고 감싸는 포장지예요.</p>';

    const items = [];
    const seen = new Set();
    if (t.fGroup) {
      items.push('<li><code>{ }</code> 이 자리에 상자 안의 값이 들어가는 빈칸이에요.</li>');
      if (/\{[^}]*:[^}]*\}/.test(text)) items.push('<li><code>:.1f</code> 처럼 : 뒤는 "어떤 모양으로 보여줄지"예요. (.1f → 소수점 아래 한 자리)</li>');
    } else if (L.placeholderRe) {
      const re = new RegExp(L.placeholderRe.source, 'g');
      let m;
      while ((m = re.exec(text))) {
        const ph = m[0];
        if (ph === '%%' || seen.has(ph)) continue;
        seen.add(ph);
        items.push(`<li><code>${esc(ph)}</code> 이 자리에 값이 들어가는 빈칸이에요${placeholderKind(L, ph)}</li>`);
      }
    }
    const ESC_INFO = { n: '줄 바꾸기', t: '탭(여러 칸 띄우기)', '\\': '역슬래시 글자 \\ 자체', '"': '큰따옴표 글자 자체', "'": '작은따옴표 글자 자체', 0: '문자열의 끝 표시' };
    const escs = new Set((text.match(/\\./g) || []));
    escs.forEach((s) => { const k = s[1]; if (ESC_INFO[k]) items.push(`<li><code>${esc(s)}</code> 는 "${ESC_INFO[k]}" 표시예요.</li>`); });
    if (items.length) html += `<ul class="ph-list">${items.join('')}</ul>`;
    return html;
  }

  function placeholderKind(L, ph) {
    if (ph[0] === '{') return ph === '{}' ? ' — 뒤의 .format( ) 안 값이 차례로 들어가요.' : '.';
    const info = L.placeholderInfo || {};
    const last = ph[ph.length - 1];
    const prec = /\.(\d+)/.exec(ph);
    let kind = info[ph] || info['%' + last] || info[last] || '';
    if (/l[fF]$/.test(ph)) kind = '소수(double)';
    if (!kind) return '.';
    return ` — ${kind}${prec && /[fFeEg]$/.test(ph) ? ` (소수점 아래 ${prec[1]}자리까지)` : ''}.`;
  }

  /* ---------- 이름 바꿔보기 ---------- */
  function liveValidate(input) {
    const form = input.closest('form');
    const msg = form.querySelector('.rn-msg');
    const v = input.value.trim();
    const err = v && v !== form.dataset.old ? B.checkRename(state.result, form.dataset.old, v) : null;
    msg.textContent = err || '';
    input.setAttribute('aria-invalid', err ? 'true' : 'false');
  }

  function doRename(form) {
    const r = state.result;
    const oldKey = form.dataset.old;
    const input = form.querySelector('input');
    const msg = form.querySelector('.rn-msg');
    const newName = input.value.trim();
    const err = B.checkRename(r, oldKey, newName);
    if (err) {
      msg.textContent = err;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const e = r.names.get(oldKey);
    const oldName = e.name;
    const newKey = (e.isField ? '.' : '') + newName;
    const before = el.input.value;
    const res = B.applyRename(r, oldKey, newName);
    const firstStart = e.first.start;
    const shift = (newName.length - oldName.length) * res.starts.filter((s) => s < firstStart).length;
    setCode(res.src);

    // 바뀐 이름 반짝 + 카드 다시 열기
    const r2 = state.result;
    const isNew = (t) => t.cat === 'name' && t.type === 'ident' && B.nameKey(t) === newKey;
    r2.tokens.forEach((t) => { if (isNew(t)) { const n = tokenEl(t.i); if (n) n.classList.add('flash'); } });
    const target = r2.tokens.find((t) => t.start === firstStart + shift && isNew(t)) || r2.tokens.find(isNew);
    const ok = `<div class="pop-ok">✅ <b>${esc(oldName)}</b> → <b>${esc(newName)}</b> (${res.count}군데)<br>이름만 바뀌었고, 프로그램이 하는 일은 똑같아요. <button type="button" class="linkish" data-undo>되돌리기</button></div>`;
    lastUndo = before;
    if (target) {
      const a = tokenEl(target.i);
      if (a) a.scrollIntoView({ block: 'nearest' });
      openPopover(target.i, ok);
    }
  }
  let lastUndo = null;

  function setCode(src) {
    el.input.value = src;
    analyzeNow();
    saveStore();
  }

  /**
   * 다른 화면(언어 사전)에서 코드를 코드 읽기 입력창으로 보내요.
   * 언어가 다르면 언어도 바꾸고, 입력창에 내 코드가 있었다면 [되돌리기]로 언어·코드를 원래대로 돌려요.
   */
  function loadCode(langId, src, title) {
    if (!B.languages[langId]) return;
    const prevLang = state.langId;
    if (langId !== prevLang) switchLanguage(langId);
    const before = el.input.value;
    setCode(src);
    setMode('read');
    el.scroll.scrollTop = 0;
    el.input.scrollTop = 0;
    const what = `'${title}' ${lang().label} 코드를 코드 읽기로 가져왔어요.`;
    const changedLang = langId !== prevLang;
    if ((before.trim() && before !== src) || changedLang) {
      toast(what, {
        label: '되돌리기',
        run: () => {
          setCode(before);
          if (changedLang) switchLanguage(prevLang);
          toast('원래 코드로 되돌렸어요.');
        },
      });
    } else {
      toast(what);
    }
  }

  /**
   * 홈의 [이어서 하기]: 그 언어·그 코드로 그 화면을 바로 열어요.
   * 입력창에 다른 코드가 있었다면 [되돌리기]를 알려줘요.
   */
  function openWith(langId, src, mode) {
    if (!B.languages[langId]) { setMode(mode || 'read'); return; }
    if (langId !== state.langId) switchLanguage(langId);
    const before = el.input.value;
    const replace = typeof src === 'string' && src.trim() && src !== before;
    if (replace) setCode(src);
    el.scroll.scrollTop = 0;
    el.input.scrollTop = 0;
    setMode(mode || 'read');
    if (replace && before.trim()) {
      toast('마지막으로 하던 코드를 다시 불러왔어요.', { label: '되돌리기', run: () => { setCode(before); toast('원래 코드로 되돌렸어요.'); } });
    }
  }

  /* ---------- 알림 ---------- */
  let toastTimer = null;
  function hideToast() {
    clearTimeout(toastTimer);
    el.toast.hidden = true;
  }
  function toast(text, action) {
    clearTimeout(toastTimer);
    el.toast.innerHTML = `<span>${esc(text)}</span>` + (action ? `<button type="button" data-toast-action>${esc(action.label)}</button>` : '');
    el.toast.hidden = false;
    el.toast.onclick = (ev) => {
      if (ev.target.closest('[data-toast-action]') && action) { action.run(); el.toast.hidden = true; }
    };
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, action ? 6000 : 2600);
  }

  function gotoLine(line) {
    const row = el.view.querySelector(`.row[data-line="${line}"]`);
    if (!row) return;
    row.scrollIntoView({ block: 'center', behavior: 'smooth' });
    row.classList.remove('flash');
    void row.offsetWidth;
    row.classList.add('flash');
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    el.modeTabs.addEventListener('click', (ev) => {
      // body에도 data-mode(지금 화면 표시)가 붙어 있어서, 메뉴 버튼만 잡히게 button으로 좁혀요
      const b = ev.target.closest('button[data-mode]');
      if (b && b.dataset.mode !== state.mode) setMode(b.dataset.mode);
    });

    el.input.addEventListener('input', () => { closePopover(); scheduleAnalyze(); });

    // Tab 키 → 스페이스 4칸
    el.input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Tab' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
        ev.preventDefault();
        const { selectionStart: s, selectionEnd: e, value } = el.input;
        el.input.value = value.slice(0, s) + '    ' + value.slice(e);
        el.input.selectionStart = el.input.selectionEnd = s + 4;
        scheduleAnalyze();
      }
    });

    el.langSeg.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-lang]');
      if (b && b.dataset.lang !== state.langId) switchLanguage(b.dataset.lang);
    });

    el.example.addEventListener('change', () => {
      const i = el.example.value;
      if (i === '') return;
      const ex = lang().examples[Number(i)];
      const before = el.input.value;
      setCode(ex.code);
      closePopover();
      el.example.value = '';
      el.scroll.scrollTop = 0;
      if (state.mode === 'home') {
        setMode('read'); // 홈에서 예제를 고르면 코드 읽기로 가서 보여줘요
        toast(`'${ex.title}' 예제를 불러왔어요.`);
      } else if (state.mode !== 'read') {
        hideToast(); // 필사·디버깅 화면은 새 재료로 바로 바뀌어서 따로 알리지 않아요
      } else if (before.trim() && before !== ex.code) {
        toast(`'${ex.title}' 예제를 불러왔어요.`, { label: '되돌리기', run: () => setCode(before) });
      } else {
        toast(`'${ex.title}' 예제를 불러왔어요.`);
      }
    });

    if (el.exampleBtn) {
      el.exampleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (el.exampleMenu.hidden) openExampleMenu(); else closeExampleMenu();
      });
      el.exampleMenu.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-ex]');
        if (!b) return;
        closeExampleMenu();
        el.example.value = b.dataset.ex;
        el.example.dispatchEvent(new Event('change'));
      });
      el.exampleMenu.addEventListener('keydown', (ev) => {
        const items = [...el.exampleMenu.querySelectorAll('button')];
        const k = items.indexOf(document.activeElement);
        if (ev.key === 'Escape') { closeExampleMenu(); el.exampleBtn.focus(); }
        if (ev.key === 'ArrowDown') { ev.preventDefault(); (items[k + 1] || items[0]).focus(); }
        if (ev.key === 'ArrowUp') { ev.preventDefault(); (items[k - 1] || items[items.length - 1]).focus(); }
      });
      document.addEventListener('click', (ev) => { if (!ev.target.closest('.ex-menu-wrap')) closeExampleMenu(); });
    }

    // [색으로 분석하기] — 분석은 이미 실시간이라, 결과 카드로 데려가서 살짝 반짝여요
    if (el.analyzeBtn) {
      el.analyzeBtn.addEventListener('click', () => {
        analyzeNow();
        const p = el.resultPanel;
        p.scrollIntoView({ block: 'start', behavior: 'smooth' });
        p.classList.remove('flash-panel');
        void p.offsetWidth;
        p.classList.add('flash-panel');
      });
    }
    el.input.addEventListener('scroll', () => { if (el.gutter) el.gutter.scrollTop = el.input.scrollTop; });
    window.addEventListener('resize', () => syncGutter());

    el.clear.addEventListener('click', () => {
      const before = el.input.value;
      if (!before) return;
      setCode('');
      closePopover();
      el.input.focus();
      toast('코드를 지웠어요.', { label: '되돌리기', run: () => setCode(before) });
    });

    el.notes.addEventListener('change', () => { state.notes = el.notes.checked; closePopover(); render(); saveStore(); });
    el.tipClose.addEventListener('click', () => { state.tipHidden = true; el.tip.hidden = true; saveStore(); });
    el.langBanner.addEventListener('click', (ev) => {
      const sw = ev.target.closest('[data-switch-lang]');
      if (sw) {
        const from = lang().label;
        switchLanguage(sw.dataset.switchLang, false, true);
        toast(`${from} → ${lang().label}${josa(lang().label, '으로/로')} 바꿨어요. 코드는 그대로예요.`);
        return;
      }
      if (ev.target.closest('[data-dismiss-guess]')) {
        state.dismissedGuess = state.langId + '>' + state.result.wrongLang;
        render();
      }
    });

    el.legend.addEventListener('click', (ev) => {
      const b = ev.target.closest('.lg');
      if (!b) return;
      state.focus = state.focus === b.dataset.cat ? null : b.dataset.cat;
      closePopover();
      render();
    });

    el.focusBanner.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-jump]');
      if (!b) return;
      const i = Number(b.dataset.jump);
      const a = tokenEl(i);
      if (a) { a.scrollIntoView({ block: 'center' }); openPopover(i); }
    });

    // 단어 누르기
    el.view.addEventListener('click', (ev) => {
      if (ev.target.closest('#loadFirstExample')) { setCode(lang().examples[0].code); return; }
      const tk = ev.target.closest('.tok');
      if (!tk) return;
      ev.stopPropagation();
      const i = Number(tk.dataset.t);
      if (state.popTokIndex === i) closePopover(); else openPopover(i);
    });
    el.view.addEventListener('keydown', (ev) => {
      const tk = ev.target.closest('.tok');
      if (tk && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openPopover(Number(tk.dataset.t)); }
    });

    // 카드 안의 버튼들
    el.pop.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-close]')) { closePopover(true); return; }
      const ro = ev.target.closest('[data-rename-open]');
      if (ro) {
        const f = el.pop.querySelector('.rename');
        f.hidden = !f.hidden;
        ro.setAttribute('aria-expanded', String(!f.hidden));
        if (!f.hidden) { const inp = f.querySelector('input'); inp.focus(); inp.select(); }
        return;
      }
      const g = ev.target.closest('[data-goto]');
      if (g) { gotoLine(Number(g.dataset.goto)); return; }
      if (ev.target.closest('[data-undo]')) {
        if (lastUndo != null) { setCode(lastUndo); lastUndo = null; closePopover(); toast('이름을 원래대로 되돌렸어요.'); }
        return;
      }
      const dl = ev.target.closest('[data-dict]');
      if (dl) {
        const word = el.pop.querySelector('.pop-word') ? el.pop.querySelector('.pop-word').textContent : '';
        closePopover();
        setMode('dict');
        document.dispatchEvent(new CustomEvent('baekji:dict-focus', { detail: { key: dl.dataset.dict, word, lang: state.langId } }));
      }
    });
    el.pop.addEventListener('submit', (ev) => {
      ev.preventDefault();
      doRename(ev.target);
    });

    // 바깥 누르기 / Esc 로 닫기
    document.addEventListener('mousedown', (ev) => {
      if (el.pop.hidden) return;
      if (el.pop.contains(ev.target) || ev.target.closest('.tok') || ev.target.closest('[data-jump]')) return;
      closePopover();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && !el.pop.hidden) { ev.preventDefault(); closePopover(true); }
    });
    // 결과 영역을 스크롤하면 카드가 단어를 따라가고, 단어가 화면 밖으로 나가면 닫혀요
    el.scroll.addEventListener('scroll', () => {
      if (el.pop.hidden || state.popTokIndex == null) return;
      if (window.matchMedia('(max-width: 860px)').matches) return;
      const a = tokenEl(state.popTokIndex);
      if (!a) { closePopover(); return; }
      const ar = a.getBoundingClientRect();
      const sr = el.scroll.getBoundingClientRect();
      if (ar.bottom < sr.top || ar.top > sr.bottom) closePopover();
      else placePopover(a);
    }, { passive: true });
    window.addEventListener('resize', () => closePopover());
  }

  if (!B || !B.languageOrder || !B.languageOrder.length) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:16px;color:#c2372c">언어 파일을 불러오지 못했어요. 파일 구조를 확인해 주세요.</p>');
    return;
  }
  // 다른 화면(practice-ui.js, home-ui.js 등)이 쓸 수 있게 꼭 필요한 것만 열어둬요
  window.BaekjiApp = {
    get: () => ({ code: el.input.value, lang: lang(), result: state.result }),
    getMode: () => state.mode,
    setMode: (m) => setMode(m),
    switchLanguage: (id) => switchLanguage(id, false, true),
    /** 다른 화면(힌트 디버깅 편집기 등)에서 코드를 고쳤을 때 입력창과 맞춰요 */
    setCode: (src) => { if (el.input.value !== src) setCode(src); },
    toast: (text, action) => toast(text, action),
    /** 언어 사전 → 코드 읽기 탭으로 코드 보내기 */
    loadCode: (langId, src, title) => loadCode(langId, src, title),
    /** 홈 [이어서 하기] → 그 언어·코드로 그 화면 열기 */
    openWith: (langId, src, mode) => openWith(langId, src, mode),
  };

  init();
})();

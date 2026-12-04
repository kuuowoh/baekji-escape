/* ==========================================================
 * 백지탈출 — practice-ui.js
 * ✍️ 필사 연습 화면: ① 따라 쓰기 → ② 빈칸 채우기 → ③ 바꿔 쓰기 → ④ 혼자 쓰기
 *
 * 비교·채점 로직은 engine/practice.js 에 있고, 여기는 화면과 입력만 다뤄요.
 * 재료는 '코드 읽기' 입력창에 있는 코드 그대로예요.
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const P = B && B.practice;
  const App = window.BaekjiApp;
  if (!B || !P || !App) return;
  const { esc, josa } = B.util;

  const root = document.getElementById('practiceView');
  const STORE_KEY = 'baekji-escape:practice:v1';
  const MAX_LINES = 30;

  const STAGES = [
    { n: 1, title: '따라 쓰기', sub: '원본 위에 한 글자씩' },
    { n: 2, title: '빈칸 채우기', sub: '외워야 하는 자리 채우기' },
    { n: 3, title: '바꿔 쓰기', sub: '이름·값만 내 마음대로' },
    { n: 4, title: '혼자 쓰기', sub: '설명만 보고 직접' },
  ];
  const CAT_NAME = {
    syntax: '🟦 문법', tool: '🟪 도구', name: '🟨 이름', value: '🟩 값', sym: '🔣 기호',
    indent: '␣ 들여쓰기', space: '␣ 띄어쓰기', extra: '➕ 더 친 글자',
  };

  /* ---------- 단계 기록 저장 (예제·코드별) ---------- */
  function loadRecords() {
    try { return JSON.parse(window.localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveRecords() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(records)); } catch (e) { /* 저장이 막혀도 연습은 계속 돼요 */ }
  }
  let records = loadRecords();

  const ps = { baseKey: null, range: null, key: null, mat: null, stage: null, cleanup: null, blankLevel: 'normal', shuffle: 0, pending: null };
  const rec = () => records[ps.key] || (records[ps.key] = { done: {} });
  const isOpen = (n) => n === 1 || !!rec().done[n - 1] || !!rec().done[n];
  const keyOf = (s) => P.hashStr(s).toString(36);

  /* ---------- 페이지 머리 (시안: 작은 코랄 제목 + 큰 제목 + 설명) ---------- */
  function pageHead(title, sub, aside) {
    return `<div class="page-head">
      <div><p class="eyebrow">필사 연습</p><h2 class="page-title">${title}</h2><p class="page-sub">${sub}</p></div>
      ${aside ? `<div class="page-aside-actions">${aside}</div>` : ''}
    </div>`;
  }
  /** 지금 코드가 예제라면 그 이름으로 "구구단을 따라 써봐요" */
  function practiceTitle() {
    const { code, lang } = App.get();
    const ex = (lang.examples || []).find((x) => x.code.trim() === code.trim());
    if (!ex) return '코드를 한 줄씩 따라 써봐요';
    const name = ex.title.replace(/^[①-⑳\d.\s]+/, '').trim();
    return `${esc(name)}${josa(name, '을/를')} 따라 써봐요`;
  }

  /* ---------- 준비: 재료가 바뀌었는지 보고 화면 그리기 ---------- */
  function prepare() {
    const { code, lang, result } = App.get();
    stopStage();
    if (!code.trim() || !result) {
      root.innerHTML = pageHead('코드를 한 줄씩 따라 써봐요', '틀려도 괜찮아요. 지금 쓰는 자리를 바로 알려드려요.') + `<section class="panel pr-panel"><div class="pr-empty">
        <div class="big">✍️</div><p><b>아직 연습할 코드가 없어요.</b></p>
        <p>📖 코드 읽기에서 코드를 붙여넣거나, 위에서 예제를 골라주세요.</p>
        <button type="button" class="btn-primary" data-go-read>📖 코드 읽기로 가기</button></div></section>`;
      return;
    }
    const baseKey = keyOf(lang.id + '\u0000' + code);
    if (baseKey !== ps.baseKey) { ps.baseKey = baseKey; ps.range = null; ps.stage = null; }
    let total = result.lines.length;
    while (total > 1 && !result.lines[total - 1].text.trim()) total--;
    ps.total = total;
    // 홈 [이어서 하기]로 왔으면 그때의 범위·단계로 (열려 있는 단계일 때만)
    if (ps.pending) {
      const p = ps.pending;
      ps.pending = null;
      if (Array.isArray(p.range) && p.range[0] >= 1 && p.range[1] <= total && p.range[0] <= p.range[1]) ps.range = p.range.slice();
      if (p.stage) ps.stage = p.stage;
    }
    if (!ps.range) {
      if (total > MAX_LINES) { renderRangePicker(total); return; }
      ps.range = [1, total];
    }
    ps.mat = P.material(result, ps.range[0] - 1, ps.range[1] - 1);
    ps.key = keyOf(baseKey + ':' + ps.range.join('-'));
    if (!ps.stage || !isOpen(ps.stage)) ps.stage = [1, 2, 3, 4].find((n) => !rec().done[n] && isOpen(n)) || 1;
    renderShell();
  }

  function renderRangePicker(total) {
    const def = Math.min(20, total);
    root.innerHTML = pageHead(practiceTitle(), '틀려도 괜찮아요. 지금 쓰는 자리를 바로 알려드려요.') + `
      <section class="panel pr-panel"><div class="pr-range">
        <h3>연습할 범위 고르기</h3>
        <p>이 코드는 <b>${total}줄</b>이에요. 너무 길면 지치니까 <b>일부만</b> 연습해볼까요?</p>
        <div class="pr-range-row">
          <label><input type="number" id="rgFrom" min="1" max="${total}" value="1"> 번째 줄부터</label>
          <label><input type="number" id="rgTo" min="1" max="${total}" value="${def}"> 번째 줄까지</label>
          <button type="button" class="btn-primary" data-range-ok>이 범위로 연습</button>
          <button type="button" class="btn-ghost" data-range-all>전부 할래요 (${total}줄)</button>
        </div>
        <p class="pr-small">💡 ${MAX_LINES}줄 이하를 추천해요. 함수 하나, 반복문 하나처럼 뜻이 끝나는 곳까지 고르면 좋아요.</p>
        <p class="pr-msg" role="alert"></p>
      </div></section>`;
  }

  function renderShell() {
    const { lang, result } = App.get();
    const m = ps.mat;
    const allDone = [1, 2, 3, 4].every((n) => rec().done[n]);
    const wrong = result.wrongLang ? B.languages[result.wrongLang] : null;
    root.innerHTML = `
      <div class="pr-wrap">
        ${pageHead(practiceTitle(), `틀려도 괜찮아요. 지금 쓰는 자리를 바로 알려드려요.<br><span class="pr-src">재료: 📖 코드 읽기의 ${esc(lang.label)} 코드 · <b>${m.from + 1}~${m.to + 1}번째 줄</b>
              ${ps.total > MAX_LINES ? '<button type="button" class="linkish" data-change-range>범위 바꾸기</button>' : ''}
              · 다른 코드로 하려면 코드 읽기에서 바꾸거나 예제를 고르세요.</span>`,
          '<button type="button" class="btn-ghost" data-reset>처음부터 다시</button>')}
        ${wrong ? `<div class="lang-banner"><span class="lb-text">🔎 <b>${esc(wrong.label)} 코드 같아요!</b> 언어가 맞아야 색과 채점이 정확해요.</span>
          <span class="lb-actions"><button type="button" class="btn-primary" data-switch-lang="${esc(wrong.id)}">${esc(wrong.label)}${josa(wrong.label, '으로/로')} 바꾸기</button></span></div>` : ''}
        ${allDone ? '<div class="pr-trophy">🏆 이 코드로 필사 4단계를 모두 끝냈어요! 다른 예제로도 도전해 보세요.</div>' : ''}
        <div class="card stepper-card"><ol class="stepper" id="prStepper">${stepperHtml()}</ol></div>
        <div class="pr-stage" id="prStage"></div>
      </div>`;
    startStage(ps.stage);
  }

  function stepperHtml() {
    return STAGES.map((s) => {
      const done = !!rec().done[s.n];
      const open = isOpen(s.n);
      const cur = s.n === ps.stage;
      const cls = ['step-item', done ? 'done' : '', cur ? 'current' : '', open ? '' : 'locked'].join(' ');
      const status = cur ? '진행 중' : done ? '완료 ✓' : open ? '열려 있어요' : '아직 잠겨 있어요';
      return `<li class="${cls}"><button type="button" data-stage="${s.n}" ${open ? '' : 'aria-disabled="true"'} ${cur ? 'aria-current="step"' : ''} title="${s.sub}">
        <span class="st-num">${done && !cur ? '✓' : s.n}</span>
        <span class="st-txt"><b>${s.title}</b><small>${status}</small></span></button></li>`;
    }).join('');
  }

  function stopStage() {
    if (ps.cleanup) { try { ps.cleanup(); } catch (e) { /* 무시 */ } }
    ps.cleanup = null;
  }

  function startStage(n) {
    stopStage();
    ps.stage = n;
    const stepper = document.getElementById('prStepper');
    if (stepper) stepper.innerHTML = stepperHtml();
    const host = document.getElementById('prStage');
    if (!host) return;
    // 지금 단계 표시 (CSS용). ①은 카드가 따로 있고, ②③④는 큰 카드 하나에 담겨요.
    // ※ data-stage가 아니라 data-cur-stage예요: data-stage는 "그 단계로 가기" 버튼 전용이라
    //   카드에 붙이면 카드 안 어디를 눌러도 단계가 처음부터 다시 그려져요.
    host.dataset.curStage = String(n);
    const fn = [null, stage1, stage2, stage3, stage4][n];
    ps.cleanup = fn(host) || null;
    // 홈의 [이어하기]가 기억할 수 있게 알려요
    document.dispatchEvent(new CustomEvent('baekji:practice-stage', { detail: { n, range: ps.range ? ps.range.slice() : null } }));
  }

  function completeStage(n, data) {
    rec().done[n] = Object.assign({ at: Date.now() }, data || {});
    saveRecords();
    // 축하(컨페티)·배지·홈 기록용
    document.dispatchEvent(new CustomEvent('baekji:practice-complete', { detail: Object.assign({ n }, data || {}) }));
    const stepper = document.getElementById('prStepper');
    if (stepper) stepper.innerHTML = stepperHtml();
  }

  const nextBtn = (n) => (n < 4
    ? `<button type="button" class="btn-primary" data-stage="${n + 1}">${['', '', '② 빈칸 채우기', '③ 바꿔 쓰기', '④ 혼자 쓰기'][n + 1]}로 ▶</button>`
    : '');

  /* ---------- 공통: 줄 하나를 색칠해서 보여주기 ---------- */
  function lineHtml(L, opts) {
    const o = opts || {};
    const src = ps.mat.result.src;
    let html = '';
    for (const t of L.toks) {
      const a = Math.max(t.start, L.start);
      const b = Math.min(t.end, L.end);
      if (b <= a) continue;
      const text = src.slice(a, b);
      if (o.blankHtml && o.blanks && o.blanks.has(t.i)) { html += o.blankHtml(t); continue; }
      if (t.type === 'ws') { html += esc(text); continue; }
      const cat = t.cat && t.cat !== 'op' ? t.cat : '';
      html += cat ? `<span class="c-${cat}">${esc(text)}</span>` : esc(text);
    }
    return html || ' ';
  }
  const notesHtml = (L) => (L.notes && L.notes.length ? L.notes.map((n) => `<div class="bubble note">${n}</div>`).join('') : '');
  const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  /* =====================================================
   * ① 따라 쓰기
   * ===================================================== */
  function stage1(host) {
    const lang = ps.mat.lang;
    const target = P.typingTarget(ps.mat);
    if (!target.length) { host.innerHTML = '<p class="pr-empty">이 범위에는 따라 쓸 코드 줄이 없어요.</p>'; return null; }
    const totalChars = target.reduce((n, l) => n + l.text.length, 0);

    host.innerHTML = `
      <div class="pr-intro">원본이 흐리게 깔려 있어요. 그 위에 <b>한 글자씩 똑같이</b> 따라 쳐보세요. 맞게 친 글자는 종류별 색으로 칠해져요.
        ${lang.id === 'python'
          ? '<br>🐍 <b>Python에선 들여쓰기도 문법이에요.</b> 줄 앞의 점(·) 개수만큼 스페이스를 치세요. (Tab 키 = 스페이스 4칸)'
          : '<br>줄 앞의 점(·)은 들여쓰기 칸이에요. (Tab 키 = 스페이스 4칸)'}</div>
      <div class="ty-layout">
        <div class="ty-main card">
          <div class="card-head">
            <h3><span class="dot dot-green" aria-hidden="true"></span>한 글자씩 천천히 써보세요</h3>
            <span class="ty-acc">정확도 <b>100%</b></span>
          </div>
          <div class="ty-box">
            <div class="ty-gutter" aria-hidden="true" title="원본 코드의 줄 번호"></div>
            <div class="ty-wrap"><pre class="ty-ghost" aria-hidden="true"></pre><textarea class="ty-input" aria-label="따라 쓰기 입력창 — 원본을 보고 똑같이 쳐보세요"
              spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>
          </div>
          <div class="ty-msg ty-guide" role="status" aria-live="polite"></div>
          <p class="pr-small ty-note">왼쪽 숫자는 <b>원본 코드의 줄 번호</b>예요. 메모 줄과 빈 줄은 빼고 따라 써요.</p>
        </div>
        <aside class="ty-side">
          <div class="ty-now card"></div>
          <div class="ty-stats card"></div>
        </aside>
      </div>
      <div class="pr-result" hidden></div>`;

    const wrap = host.querySelector('.ty-wrap');
    const ghost = host.querySelector('.ty-ghost');
    const gutter = host.querySelector('.ty-gutter');
    const ta = host.querySelector('.ty-input');
    const msgEl = host.querySelector('.ty-msg');
    const nowEl = host.querySelector('.ty-now');
    const statsEl = host.querySelector('.ty-stats');
    const accEl = host.querySelector('.ty-acc b');
    const resultEl = host.querySelector('.pr-result');

    const st = { composing: false, compLine: -1, compCol: 0, wrong: new Set(), mistakes: {}, start: 0, done: false, curLine: 0, tick: null };

    function caret() {
      const before = ta.value.slice(0, ta.selectionStart);
      const lines = before.split('\n');
      return { line: lines.length - 1, col: lines[lines.length - 1].length };
    }
    const rest = (tl, from) => {
      let s = '';
      for (let c = from; c < tl.text.length; c++) s += tl.cats[c] === 'indent' && tl.text[c] === ' ' ? '·' : tl.text[c];
      return s ? `<span class="ty-rest">${esc(s)}</span>` : '';
    };

    function render() {
      const typed = ta.value.split('\n');
      const out = target.map((tl, i) => {
        const t = typed[i];
        if (t == null) return `<div class="tl">${rest(tl, 0) || ' '}</div>`;
        let s = '';
        for (let c = 0; c < t.length; c++) {
          const ch = t[c];
          if (st.composing && i === st.compLine && c >= st.compCol) { s += `<span class="ty-comp">${esc(ch)}</span>`; continue; }
          if (c < tl.text.length) {
            if (ch === tl.text[c]) {
              const cat = tl.cats[c];
              s += `<span class="ty-ok k-${cat}">${esc(ch === ' ' && cat === 'indent' ? '·' : ch)}</span>`;
            } else {
              s += `<span class="ty-bad">${esc(ch === ' ' ? '·' : ch)}</span>`;
            }
          } else {
            s += ch === ' ' ? ' ' : `<span class="ty-bad">${esc(ch)}</span>`;
          }
        }
        s += rest(tl, t.length);
        return `<div class="tl${i === st.curLine ? ' cur' : ''}">${s || ' '}</div>`;
      });
      for (let i = target.length; i < typed.length; i++) {
        out.push(`<div class="tl">${typed[i] ? `<span class="ty-bad">${esc(typed[i])}</span>` : ' '}</div>`);
      }
      ghost.innerHTML = out.join('');
      // 왼쪽 줄 번호 = 원본 기준
      const nums = target.map((tl, i) => `<div class="gl${i === st.curLine ? ' cur' : ''}">${tl.no}</div>`);
      for (let i = target.length; i < typed.length; i++) nums.push('<div class="gl"> </div>');
      gutter.innerHTML = nums.join('');
      ta.style.width = Math.max(ghost.offsetWidth, wrap.clientWidth) + 'px';
      ta.style.height = ghost.offsetHeight + 'px';
    }

    function judge() {
      const typed = ta.value.split('\n');
      let here = null;
      let correct = 0;
      typed.forEach((t, i) => {
        const tl = target[i];
        for (let c = 0; c < t.length; c++) {
          const ch = t[c];
          let cat = null;
          if (tl && c < tl.text.length) {
            if (ch === tl.text[c]) { correct++; continue; }
            cat = tl.cats[c];
          } else if (ch !== ' ') {
            cat = 'extra';
          } else continue;
          const key = `${i}:${c}:${cat === 'extra' ? 'x' : ''}`;
          if (!st.wrong.has(key)) { st.wrong.add(key); st.mistakes[cat] = (st.mistakes[cat] || 0) + 1; }
          if (i === st.curLine && !here) {
            const expect = tl && c < tl.text.length ? tl.text[c] : '';
            const f = P.cleanChar(ch); // 정답 글자의 전각 버전(＃)이거나 안 보이는 글자면 따로 안내
            here = { cat, word: tl && c < tl.text.length ? tl.words[c] : '', expect, fix: f && (f.to === expect || f.kind !== 'fullwidth') ? Object.assign({ ch }, f) : null };
          }
        }
      });
      st.correct = correct;
      showMsg(here, typed);
    }

    function showMsg(w, typed) {
      if (!w) {
        const tl = target[st.curLine];
        const t = (typed[st.curLine] || '').replace(/\s+$/, '');
        if (tl && t === tl.text) { msgEl.className = 'ty-msg ty-guide good'; msgEl.innerHTML = st.curLine < target.length - 1 ? '👍 이 줄 완성! <b>Enter</b>로 다음 줄로 가요.' : '👍 마지막 줄까지 완성!'; return; }
        // 틀린 게 없으면: 지금 커서가 있는 '다음 자리'가 어떤 종류인지 알려줘요 (시안의 아래 안내 바)
        msgEl.className = 'ty-msg ty-guide';
        msgEl.innerHTML = nextGuide(tl, Math.min(caret().col, tl ? tl.text.length : 0));
        return;
      }
      const wordTag = w.word && w.word.trim() ? `<b class="c-${w.cat === 'sym' ? 'op' : w.cat}">${esc(w.word.length > 20 ? w.word.slice(0, 18) + '…' : w.word)}</b>` : '';
      const word = wordTag ? wordTag + ' ' : '';
      if (w.fix) {
        msgEl.className = 'ty-msg ty-guide bad';
        msgEl.innerHTML = '<span class="tg-badge">⌨️ 입력</span><span class="tg-text">' + P.fixMessage(w.fix) + '</span>';
        return;
      }
      const want = w.expect && w.expect !== ' ' ? ` (이 자리 글자: <b>${esc(w.expect)}</b>)` : '';
      const M = {
        syntax: `🟦 ${word}자리예요. 여기는 <b>외워야 하는 자리</b>라 철자를 똑같이 써야 해요.${want}`,
        tool: `🟪 ${word}자리예요. 여기는 <b>외워야 하는 자리</b>라 철자를 똑같이 써야 해요.${want}`,
        name: `🟨 ${wordTag ? wordTag + josa(w.word, '은/는') + ' ' : ''}<b>내가 지은 이름</b> 자리예요. 지금은 따라 쓰기 단계라 똑같이 써볼게요. (③단계에서 바꿔볼 거예요)${want}`,
        value: `🟩 값 자리예요. 따라 쓰기 단계라 글자 하나까지 똑같이 써볼게요.${want}`,
        sym: `🔣 기호 자리예요. 괄호·콜론·쉼표 같은 기호도 정확히 같아야 해요.${want}`,
        indent: lang.id === 'python'
          ? '␣ 들여쓰기 칸이에요. <b>Python에선 들여쓰기도 문법이에요</b> — 점(·) 개수만큼 스페이스를 쳐주세요.'
          : '␣ 들여쓰기 칸이에요. 점(·) 개수만큼 스페이스를 쳐서 줄 시작 위치를 맞춰주세요.',
        space: '␣ 띄어쓰기 자리예요. 원본과 띄어 쓴 곳이 같은지 확인해 보세요.',
        extra: '➕ 이 줄은 여기까지만 쓰면 돼요. 다 썼으면 <b>Enter</b>로 다음 줄로!',
      };
      msgEl.className = 'ty-msg ty-guide bad';
      // 안내 바 모양 맞추기: 앞의 이모지 대신 분류 배지
      const BADGE = { syntax: '문법', tool: '도구', name: '내 이름', value: '값', sym: '기호', indent: '들여쓰기', space: '띄어쓰기', extra: '끝' };
      const k = BADGE[w.cat] ? w.cat : 'sym';
      const text = (M[w.cat] || M.sym).replace(/^(🟦|🟪|🟨|🟩|🔣|␣|➕)\s*/u, '');
      msgEl.innerHTML = `<span class="tg-badge k-${k}">${BADGE[k]}</span><span class="tg-text">${text}</span>`;
    }

    /** 다음에 칠 자리 안내: [분류 배지] range 자리예요. + 설명 — 배지는 그 자리의 실제 분류 */
    function nextGuide(tl, col) {
      if (!tl || col >= tl.text.length) return '<span class="tg-badge k-sym">끝</span><span class="tg-text"><b>이 줄은 다 썼어요.</b> <kbd>Enter</kbd>로 다음 줄로 가요.</span>';
      let cat = tl.cats[col];
      let word = (tl.words[col] || '').trim();
      if (cat === 'space') { word = '띄어쓰기'; }
      if (cat === 'indent') { word = '들여쓰기'; }
      const G = {
        syntax: ['문법', '외워야 하는 문법 단어라서 철자를 똑같이 써야 해요.'],
        tool: ['도구', '미리 만들어진 도구라서 철자를 똑같이 써야 해요.'],
        name: ['내 이름', '내가 지은 이름 자리예요. 지금은 똑같이 쓰고, ③ 바꿔 쓰기에서 마음대로 바꿔봐요.'],
        value: ['값', '값 자리예요. 숫자·글자 하나까지 똑같이 써요.'],
        sym: ['기호', '괄호·콜론·쉼표 같은 기호도 정확히 같아야 해요.'],
        indent: ['들여쓰기', lang.id === 'python' ? 'Python에선 들여쓰기도 문법이에요. 점(·) 개수만큼 스페이스를 쳐요.' : '점(·) 개수만큼 스페이스를 쳐서 줄 시작 위치를 맞춰요.'],
        space: ['띄어쓰기', '원본처럼 한 칸 띄어 써요.'],
      };
      const g = G[cat] || G.sym;
      const label = word ? `<code>${esc(word.length > 20 ? word.slice(0, 18) + '…' : word)}</code> 자리예요.` : '이 자리예요.';
      return `<span class="tg-badge k-${cat === 'sym' || !G[cat] ? 'sym' : cat}">${g[0]}</span><span class="tg-text"><b>${label}</b> ${g[1]}</span>`;
    }

    function showNow() {
      const tl = target[Math.min(st.curLine, target.length - 1)];
      const L = ps.mat.lines.find((x) => x.idx === tl.idx);
      nowEl.innerHTML = `<p class="eyebrow">지금 쓰는 줄 · ${tl.no}번째 줄 <small>(원본 기준)</small></p>
        <div class="ty-now-notes">${L.notes && L.notes.length ? L.notes.map((n) => `<p>${n}</p>`).join('') : '<p class="pr-small">이 줄은 따로 설명할 게 없어요. (괄호를 닫거나 묶음을 끝내는 줄 등)</p>'}</div>
        <div class="ty-now-line">${lineHtml(L)}</div>`;
    }
    function showStats() {
      const pct = Math.round(((st.correct || 0) / totalChars) * 100);
      const time = st.start ? fmtTime(Date.now() - st.start) : '0:00';
      const tried = (st.correct || 0) + st.wrong.size;
      const acc = tried ? Math.max(0, Math.round((1 - st.wrong.size / tried) * 100)) : 100;
      if (accEl) accEl.textContent = acc + '%';
      statsEl.innerHTML = `<div class="ts-head"><span>전체 진행도</span><b>${pct}%</b></div>
        <div class="ty-bar"><span style="width:${pct}%"></span></div>
        <div class="ts-tiles">
          <div><span aria-hidden="true">⏱</span><small>걸린 시간</small><b>${time}</b></div>
          <div><span aria-hidden="true">🎯</span><small>정확도</small><b>${acc}%</b></div>
          <div><span aria-hidden="true">✏️</span><small>틀린 글자</small><b>${st.wrong.size}</b></div>
        </div>`;
    }

    function update(judgeNow) {
      st.curLine = Math.min(caret().line, target.length - 1);
      // 한글 조합 중이 아니면 늘 판정해서 아래 안내 바(다음 자리 안내)를 새로 고쳐요
      if (judgeNow || !st.composing) judge();
      render();
      showNow();
      showStats();
      if (judgeNow) checkDone();
    }

    function checkDone() {
      const typed = ta.value.split('\n').map((t) => t.replace(/\s+$/, ''));
      while (typed.length > target.length && !typed[typed.length - 1]) typed.pop();
      if (typed.length !== target.length) return;
      if (!target.every((tl, i) => typed[i] === tl.text)) return;
      finish();
    }

    function finish() {
      st.done = true;
      ta.readOnly = true;
      clearInterval(st.tick);
      const ms = st.start ? Date.now() - st.start : 0;
      const acc = Math.max(0, Math.round(((totalChars - Math.min(st.wrong.size, totalChars)) / totalChars) * 100));
      const cats = Object.entries(st.mistakes).sort((a, b) => b[1] - a[1]);
      const top = cats[0] && cats[0][0];
      const tip = !top ? '한 번도 안 틀렸어요! 👏 손에 꽤 익었네요.'
        : top === 'syntax' || top === 'tool' ? '🟦🟪 <b>외워야 하는 자리</b>를 많이 틀렸어요. ② 빈칸 채우기에서 집중 연습해봐요!'
          : top === 'name' ? '🟨 <b>이름 자리</b>를 많이 틀렸네요. 괜찮아요 — ③단계에서는 이름을 마음대로 바꿔도 돼요!'
            : top === 'indent' ? '␣ <b>들여쓰기</b>를 많이 틀렸어요. 줄이 어디에 속하는지(어느 묶음 안인지)를 생각하며 써보세요.'
              : '🔣 기호나 값 자리를 많이 틀렸어요. 괄호·따옴표의 짝을 맞추는 연습을 해봐요.';
      completeStage(1, { acc, ms });
      resultEl.hidden = false;
      resultEl.className = 'pr-result ok';
      resultEl.innerHTML = `
        <h3>🎉 따라 쓰기 완료!</h3>
        <div class="res-grid">
          <div><b>${acc}%</b><span>정확도</span></div>
          <div><b>${fmtTime(ms)}</b><span>걸린 시간</span></div>
          <div><b>${st.wrong.size}</b><span>틀린 글자</span></div>
        </div>
        <p class="res-label">어느 종류를 많이 틀렸나요?</p>
        <ul class="res-cats">${cats.length ? cats.map(([c, n]) => `<li>${CAT_NAME[c] || c} <b>${n}번</b></li>`).join('') : '<li>없어요 ✨</li>'}</ul>
        <p>${tip}</p>
        <div class="res-actions">${nextBtn(1)}<button type="button" class="btn-ghost" data-retry>다시 하기</button></div>`;
      showStats();
      msgEl.innerHTML = '';
      resultEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function startClock() {
      if (st.start) return;
      st.start = Date.now();
      st.tick = setInterval(showStats, 1000);
    }

    function insertText(text) {
      const s = ta.selectionStart;
      const e = ta.selectionEnd;
      ta.setRangeText(text, s, e, 'end');
      startClock();
      update(true);
    }

    ta.addEventListener('compositionstart', () => {
      st.composing = true;
      const c = caret();
      st.compLine = c.line;
      st.compCol = c.col;
    });
    ta.addEventListener('compositionend', () => { st.composing = false; update(true); });
    ta.addEventListener('input', (e) => {
      if (st.done) return;
      startClock();
      // 한글 조합 중에는 판정하지 않고 화면만 갱신
      if (st.composing || e.isComposing) { update(false); return; }
      update(true);
    });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !st.done) { e.preventDefault(); insertText('    '); }
    });
    ta.addEventListener('paste', (e) => {
      e.preventDefault();
      msgEl.className = 'ty-msg ty-guide';
      msgEl.innerHTML = '😉 따라 쓰기는 직접 쳐야 손에 익어요! 붙여넣기는 막아둘게요.';
    });
    const moveOnly = () => { if (!st.composing) update(false); };
    ta.addEventListener('keyup', moveOnly);
    ta.addEventListener('click', moveOnly);
    wrap.addEventListener('click', () => ta.focus());
    host.addEventListener('click', (e) => { if (e.target.closest('[data-retry]')) startStage(1); });

    update(false);
    showStats();
    setTimeout(() => ta.focus({ preventScroll: true }), 0);
    return () => clearInterval(st.tick);
  }

  /* =====================================================
   * ② 빈칸 채우기
   * ===================================================== */
  function stage2(host) {
    const lang = ps.mat.lang;
    const X = ps.mat.result.X;
    const LEVELS = [
      { id: 'easy', label: '쉬움', sub: '🟪 도구 일부' },
      { id: 'normal', label: '보통', sub: '🟦+🟪 절반쯤' },
      { id: 'hard', label: '어려움', sub: '🟦+🟪 전부 + 기호' },
    ];
    let blanks = null;
    let state = null;

    function build() {
      blanks = P.pickBlanks(ps.mat, ps.blankLevel, `${ps.key}:${ps.blankLevel}:${ps.shuffle}`);
      state = new Map();
      [...blanks].forEach((i) => {
        const t = ps.mat.result.tokens[i];
        state.set(i, { tok: t, answer: t.text, status: 'open', tries: 0, hint: 0, lastWrong: '' });
      });
      let n = 0;
      const blankHtml = (t) => {
        n++;
        const cat = P.slotCat(t);
        const w = Math.max(2, t.text.length + 1);
        return `<span class="bl b-${cat}" data-wrap="${t.i}"><input class="bl-in" data-b="${t.i}" style="width:${w}ch"
          aria-label="${n}번째 빈칸: ${CAT_NAME[cat] || '기호'} 자리" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
          ><button type="button" class="bl-hint" data-hint="${t.i}" title="힌트 (1: 첫 글자 → 2: 비유 → 3: 정답)" aria-label="힌트">💡</button></span>`;
      };
      const rows = ps.mat.lines.map((L) => {
        if (L.kind === 'blank') return '<div class="bl-row blank"><span class="ln"></span><code class="bl-src"> </code></div>';
        return `<div class="bl-row${L.kind === 'comment' ? ' cmt' : ''}"><span class="ln">${L.no}</span><code class="bl-src">${lineHtml(L, { blanks, blankHtml })}</code></div>`;
      }).join('');

      host.innerHTML = `
        <div class="pr-intro">🟦 문법과 🟪 도구처럼 <b>외워야 하는 자리</b>가 빈칸이에요. 🟨 이름과 🟩 값은 그대로 보여드릴게요.
          빈칸 테두리 색이 힌트예요: <span class="bl-demo b-syntax">파랑 = 문법 자리</span> <span class="bl-demo b-tool">보라 = 도구 자리</span>${ps.blankLevel === 'hard' ? ' <span class="bl-demo b-sym">회색 = 기호 자리</span>' : ''}
          <br><b>Enter</b>나 <b>Tab</b>으로 다음 빈칸, 칸을 벗어나면 바로 채점돼요.</div>
        <div class="bl-tools">
          <div class="seg" role="radiogroup" aria-label="난이도">${LEVELS.map((l) => `<button type="button" role="radio" data-level="${l.id}" aria-checked="${l.id === ps.blankLevel}" title="${l.sub}">${l.label}</button>`).join('')}</div>
          <span class="pr-small">${LEVELS.find((l) => l.id === ps.blankLevel).sub}</span>
          <button type="button" class="btn-ghost" data-shuffle>🔀 다른 빈칸으로</button>
          <span class="bl-progress" aria-live="polite"></span>
        </div>
        <div class="bl-code">${rows}</div>
        <div class="bl-hintbox" aria-live="polite" hidden></div>
        <div class="pr-result" hidden></div>`;
      progress();
      const first = host.querySelector('.bl-in');
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 0);
      else host.querySelector('.bl-code').insertAdjacentHTML('beforebegin', '<p class="pr-small">이 난이도에서는 만들 빈칸이 없어요. 다른 난이도를 골라보세요.</p>');
    }

    function progress() {
      const all = [...state.values()];
      const done = all.filter((b) => b.status !== 'open').length;
      host.querySelector('.bl-progress').innerHTML = `빈칸 <b>${done}</b> / ${all.length}`;
      if (all.length && done === all.length) finish();
    }

    function inputs() { return [...host.querySelectorAll('.bl-in')]; }
    function focusNext(from, dir) {
      const list = inputs();
      let k = list.indexOf(from);
      for (let step = 0; step < list.length; step++) {
        k = (k + dir + list.length) % list.length;
        if (!list[k].readOnly) { list[k].focus(); return; }
      }
    }

    function grade(input) {
      const b = state.get(Number(input.dataset.b));
      if (!b || b.status !== 'open') return;
      const v = input.value.trim();
      if (!v) return;
      const wrapEl = input.parentElement;
      if (v === b.answer) {
        b.status = 'ok';
        input.readOnly = true;
        wrapEl.classList.remove('wrong');
        wrapEl.classList.add('ok');
        progress();
      } else if (v !== b.lastWrong) {
        b.tries++;
        b.lastWrong = v;
        wrapEl.classList.remove('wrong');
        void wrapEl.offsetWidth;
        wrapEl.classList.add('wrong');
      }
    }

    function hint(i) {
      const b = state.get(i);
      if (!b || b.status !== 'open') return;
      b.hint = Math.min(3, b.hint + 1);
      const input = host.querySelector(`.bl-in[data-b="${i}"]`);
      const box = host.querySelector('.bl-hintbox');
      const line = b.tok.line + 1;
      box.hidden = false;
      if (b.hint === 1) {
        input.placeholder = b.answer[0] + '…';
        box.innerHTML = `💡 <b>${line}번째 줄</b> 빈칸 힌트 ①: 첫 글자는 <b>${esc(b.answer[0])}</b>예요.`;
        input.focus();
      } else if (b.hint === 2) {
        const info = (lang.info && lang.info(b.tok, X)) || {};
        const say = info.analogy || info.desc || '이 자리에 들어갈 단어를 떠올려 보세요.';
        box.innerHTML = `💡 <b>${line}번째 줄</b> 빈칸 힌트 ②: ${esc(say)}`;
        input.focus();
      } else {
        b.status = 'revealed';
        input.value = b.answer;
        input.readOnly = true;
        input.parentElement.classList.remove('wrong');
        input.parentElement.classList.add('revealed');
        box.innerHTML = `💡 <b>${line}번째 줄</b> 정답은 <b>${esc(b.answer)}</b>예요. 다음엔 맞혀봐요!`;
        progress();
        focusNext(input, 1);
      }
      const btn = host.querySelector(`[data-hint="${i}"]`);
      if (btn) btn.dataset.level = String(b.hint);
    }

    function finish() {
      const all = [...state.values()];
      const first = all.filter((b) => b.status === 'ok' && b.tries === 0 && b.hint === 0).length;
      const tries = all.reduce((n, b) => n + b.tries, 0);
      const h1 = all.filter((b) => b.hint >= 1).length;
      const h2 = all.filter((b) => b.hint >= 2).length;
      const h3 = all.filter((b) => b.status === 'revealed').length;
      completeStage(2, { level: ps.blankLevel, blanks: all.length, first, tries, hints: h1 + h2 + h3 });
      const res = host.querySelector('.pr-result');
      res.hidden = false;
      res.className = 'pr-result ok';
      res.innerHTML = `
        <h3>🎉 빈칸 채우기 완료! <small>(${LEVELS.find((l) => l.id === ps.blankLevel).label})</small></h3>
        <div class="res-grid">
          <div><b>${all.length}</b><span>빈칸</span></div>
          <div><b>${first}</b><span>한 번에 맞힘</span></div>
          <div><b>${tries}</b><span>다시 시도</span></div>
          <div><b>${h1 + h2 + h3}</b><span>힌트 사용</span></div>
        </div>
        <p class="pr-small">힌트: 첫 글자 ${h1}번 · 비유 ${h2}번 · 정답 보기 ${h3}번</p>
        <p>${h3 ? '정답을 본 칸은 한 번 더 도전해 보면 금방 외워져요.' : ps.blankLevel !== 'hard' ? '자신 있으면 더 어려운 난이도로도 해보세요!' : '어려움까지 통과! 외워야 할 자리가 손에 붙었어요. 👏'}</p>
        <div class="res-actions">${nextBtn(2)}<button type="button" class="btn-ghost" data-shuffle>🔀 다른 빈칸으로 한 번 더</button></div>`;
    }

    const onKey = (e) => {
      const input = e.target.closest('.bl-in');
      if (!input) return;
      if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); grade(input); focusNext(input, 1); }
      else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); grade(input); focusNext(input, -1); }
    };
    const onOut = (e) => { const input = e.target.closest && e.target.closest('.bl-in'); if (input) grade(input); };
    const onInput = (e) => { const input = e.target.closest('.bl-in'); if (input) input.parentElement.classList.remove('wrong'); };
    const onClick = (e) => {
      const h = e.target.closest('[data-hint]');
      if (h) { hint(Number(h.dataset.hint)); return; }
      const lv = e.target.closest('[data-level]');
      if (lv) { ps.blankLevel = lv.dataset.level; ps.shuffle = 0; build(); return; }
      if (e.target.closest('[data-shuffle]')) { ps.shuffle++; build(); }
    };
    host.addEventListener('keydown', onKey);
    host.addEventListener('focusout', onOut);
    host.addEventListener('input', onInput);
    host.addEventListener('click', onClick);
    build();
    return () => {
      host.removeEventListener('keydown', onKey);
      host.removeEventListener('focusout', onOut);
      host.removeEventListener('input', onInput);
      host.removeEventListener('click', onClick);
    };
  }

  /* =====================================================
   * ③ 바꿔 쓰기
   * ===================================================== */
  function stage3(host) {
    const lang = ps.mat.lang;
    const H = ps.mat.result.X.h;
    const missions = P.makeMissions(ps.mat);

    const missionText = (m) => {
      if (m.type === 'name') {
        return `🟨 ${H.name(m.name)}${josa(m.name, '을/를')} 원하는 이름으로 바꿔서 다시 써보세요. 단, 같은 이름은 <b>전부(${m.count}군데) 똑같이</b> 바꿔야 해요!`;
      }
      const t = m.tok;
      const shown = t.text.length > 24 ? t.text.slice(0, 22) + '…' : t.text;
      if (m.kind === 'number') {
        const where = m.context ? `${H.code(m.context)}의 ` : `${t.line + 1}번째 줄의 `;
        return `🟩 ${where}${H.val(shown)}${josa(shown, '을/를')} 다른 숫자로 바꿔보세요.`;
      }
      return `🟩 ${t.line + 1}번째 줄의 글자 ${H.val(shown)}${josa(shown.replace(/["']$/, ''), '을/를')} 원하는 글자로 바꿔보세요. (따옴표는 그대로!)`;
    };

    host.innerHTML = `
      <div class="pr-intro">아래 <b>미션</b>대로 코드를 고쳐보세요. 🟦 문법 · 🟪 도구 · 기호는 <b>그대로</b> 두고, 🟨 이름과 🟩 값만 바꾸는 거예요.
        다 고쳤으면 <b>채점하기</b>를 누르세요.</div>
      <ol class="ms-list">${missions.length
        ? missions.map((m) => `<li class="ms" data-m="${m.id}"><span class="ms-n">미션 ${m.id}</span><span class="ms-text">${missionText(m)}</span><span class="ms-state">⏳</span></li>`).join('')
        : '<li class="ms">이 코드에는 바꿀 이름이나 값이 없어요. 그대로 채점하면 통과예요.</li>'}</ol>
      <div class="rw-editor"><textarea class="rw-input" aria-label="바꿔 쓰기 입력창" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>
      <div class="res-actions">
        <button type="button" class="btn-primary" data-grade>채점하기</button>
        <button type="button" class="btn-ghost" data-restore>처음 코드로 되돌리기</button>
      </div>
      <div class="rw-result" aria-live="polite"></div>`;

    const ta = host.querySelector('.rw-input');
    const out = host.querySelector('.rw-result');
    ta.value = ps.mat.text;
    const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight + 4, 160) + 'px'; };
    fit();

    function gradeNow() {
      // 전각 ＃, 안 보이는 글자 등은 먼저 정리하고 채점해요 (고친 줄마다 지적 1개)
      const cleaned = P.cleanInput(ta.value);
      const userText = cleaned.text;
      const u = P.userTokens(userText, lang);
      const g = P.grade([{ orig: ps.mat.sig, user: u.toks }], lang, 'rewrite');
      const issues = P.fixIssues(cleaned.fixes).concat(g.issues, P.indentIssues(ps.mat, u.res));
      const changedNames = g.mapping.filter((m) => m.now !== m.old);

      // 미션 확인
      const status = missions.map((m) => {
        if (m.type === 'name') {
          const mp = g.mapping.find((x) => x.key === m.key);
          const bad = issues.some((is) => is.cat === 'name' && is.o && B.nameKey(is.o) === m.key);
          return { m, done: !!mp && mp.now !== mp.old && !bad, note: mp && mp.now !== mp.old ? `${m.name} → ${mp.now}` : '' };
        }
        const vc = g.valueChanges.find((v) => v.o === m.tok);
        return { m, done: !!vc, note: vc ? `${vc.o.text} → ${vc.u.text}` : '' };
      });
      status.forEach((s) => {
        const li = host.querySelector(`.ms[data-m="${s.m.id}"]`);
        if (!li) return;
        li.classList.toggle('done', s.done);
        li.querySelector('.ms-state').innerHTML = s.done ? `✅ <small>${esc(s.note)}</small>` : '⏳';
      });

      if (!cleaned.fixes.length && userText.replace(/\s+$/, '') === ps.mat.text.replace(/\s+$/, '')) {
        out.innerHTML = '<div class="rw-box info">아직 아무것도 안 바꿨어요. 미션 카드를 보고 🟨 이름이나 🟩 값을 바꿔보세요!</div>';
        return;
      }
      if (issues.length) {
        out.innerHTML = `<div class="rw-box bad"><b>뼈대가 달라진 곳이 ${issues.length}군데 있어요.</b> 🟦 문법 · 🟪 도구 · 기호는 원본과 똑같아야 해요.</div>
          <ul class="is-list">${issues.map((is) => `<li><span class="is-line">${lineOf(is) ? lineOf(is) + '번째 줄' : '—'}</span>${is.html}</li>`).join('')}</ul>
          ${previewHtml(userText, issues)}`;
        return;
      }
      const chips = changedNames.map((m) => `${H.name((m.field ? '.' : '') + m.old)} → ${H.name(m.now)}`)
        .concat(g.valueChanges.map((v) => `${H.val(v.o.text)} → ${H.val(v.u.text)}`));
      const left = status.filter((s) => !s.done);
      if (left.length) {
        out.innerHTML = `<div class="rw-box info">👍 <b>뼈대는 그대로예요!</b> 그런데 아직 안 한 미션이 있어요: ${left.map((s) => '미션 ' + s.m.id).join(', ')}</div>
          ${chips.length ? `<p class="map-chips">지금까지 바꾼 것: ${chips.join(' ')}</p>` : ''}`;
        return;
      }
      completeStage(3, { changes: chips.length });
      out.innerHTML = `
        <div class="rw-success">
          <div class="big">🎉 이름과 값만 바뀌었고,<br>프로그램의 뼈대는 그대로예요!</div>
          <p>🟦 문법 · 🟪 도구 · 기호는 하나도 안 건드렸어요. 이름표만 새로 붙였을 뿐, 컴퓨터 입장에선 <b>똑같은 일을 하는 프로그램</b>이에요.</p>
          ${chips.length ? `<p class="map-chips">바꾼 것: ${chips.join(' ')}</p>` : ''}
          <div class="res-actions">${nextBtn(3)}</div>
        </div>`;
      out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function lineOf(is) {
      if (is.line != null) return is.line + 1;
      if (is.anchor) return is.anchor.line + 1;
      return null;
    }

    /** 사용자 코드를 줄 번호와 함께 보여주고, 문제 있는 곳에 밑줄 */
    function previewHtml(text, issues) {
      const marks = issues.filter((is) => is.anchor).map((is) => [is.anchor.start, is.anchor.end]);
      const lineMarks = new Set(issues.filter((is) => is.line != null).map((is) => is.line));
      let html = '';
      let pos = 0;
      const lines = text.split('\n');
      lines.forEach((ln, li) => {
        let s = '';
        for (let c = 0; c < ln.length; c++) {
          const p = pos + c;
          const inMark = marks.some(([a, b]) => p >= a && p < b);
          const startMark = marks.some(([a]) => p === a);
          const endMark = marks.some(([, b]) => p + 1 === b);
          s += (startMark ? '<mark class="is-mark">' : '') + esc(ln[c]) + (endMark && inMark ? '</mark>' : '');
        }
        html += `<div class="pv-row${lineMarks.has(li) ? ' bad' : ''}"><span class="ln">${li + 1}</span><code>${s || ' '}</code></div>`;
        pos += ln.length + 1;
      });
      return `<p class="pr-small">내가 쓴 코드 (문제 있는 곳에 밑줄)</p><div class="pv-code">${html}</div>`;
    }

    const onClick = (e) => {
      if (e.target.closest('[data-grade]')) gradeNow();
      else if (e.target.closest('[data-restore]')) { ta.value = ps.mat.text; fit(); out.innerHTML = ''; host.querySelectorAll('.ms').forEach((li) => { li.classList.remove('done'); const s = li.querySelector('.ms-state'); if (s) s.textContent = '⏳'; }); }
    };
    const onKey = (e) => {
      if (e.target !== ta) return;
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); }
    };
    host.addEventListener('click', onClick);
    host.addEventListener('keydown', onKey);
    ta.addEventListener('input', fit);
    return () => { host.removeEventListener('click', onClick); host.removeEventListener('keydown', onKey); };
  }

  /* =====================================================
   * ④ 혼자 쓰기
   * ===================================================== */
  function stage4(host) {
    const lang = ps.mat.lang;
    const peeks = new Map();
    const timers = [];
    let graded = 0;

    const rows = ps.mat.lines.map((L) => {
      if (L.kind === 'blank') return '<div class="so-row blank"></div>';
      if (L.kind === 'comment') {
        return `<div class="so-row given"><span class="so-no">${L.no}</span><div class="so-body"><code class="so-given c-comment">${esc(L.text.trim())}</code><span class="pr-small">📝 메모 줄은 그대로 둘게요</span></div></div>`;
      }
      if (L.kind === 'given') {
        return `<div class="so-row given"><span class="so-no">${L.no}</span><div class="so-body"><code class="so-given">${lineHtml(L)}</code><span class="pr-small">여러 줄에 걸친 글자라 그대로 보여드릴게요</span></div></div>`;
      }
      const indent = Math.min(L.indent, 20);
      return `<div class="so-row" data-row="${L.idx}">
        <span class="so-no">${L.no}</span>
        <div class="so-body">
          <div class="so-notes">${notesHtml(L) || '<div class="bubble note muted">설명이 따로 없는 줄이에요. (괄호를 닫거나 묶음을 끝내는 줄 등) 👀 살짝 보기로 확인해 보세요.</div>'}</div>
          <div class="so-line" style="--indent:${indent}ch">
            <input class="so-in" data-in="${L.idx}" aria-label="${L.no}번째 줄 코드" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">
            <button type="button" class="btn-ghost so-peek" data-peek="${L.idx}">👀 살짝 보기</button>
          </div>
          <div class="so-peekbox" data-peekbox="${L.idx}" hidden></div>
          <div class="so-fb" data-fb="${L.idx}"></div>
        </div>
      </div>`;
    }).join('');

    host.innerHTML = `
      <div class="pr-intro">코드는 숨겼어요. 줄마다 <b>설명(비유 주석)만 보고</b> 코드를 직접 써보세요.
        🟨 이름은 <b>일관되게만</b>쓰면 원본과 달라도 정답이에요. 글자(따옴표 안) 내용도 자유예요.
        ${lang.id === 'python' ? '<br>🐍 들여쓰기는 칸 위치로 맞춰 뒀으니, 줄 안의 코드만 쓰면 돼요.' : ''}
        막히면 <b>👀 살짝 보기</b>로 3초만 볼 수 있어요.</div>
      <div class="so-list">${rows}</div>
      <div class="res-actions so-actions">
        <button type="button" class="btn-primary" data-grade>채점하기</button>
        <button type="button" class="btn-ghost" data-giveup hidden>포기하고 원본과 비교하기</button>
      </div>
      <div class="so-result" aria-live="polite"></div>
      <div class="so-compare" hidden></div>`;

    const rowsByIdx = new Map(ps.mat.lines.filter((L) => L.kind === 'code').map((L) => [L.idx, L]));

    function peek(idx) {
      const L = rowsByIdx.get(idx);
      const box = host.querySelector(`[data-peekbox="${idx}"]`);
      const btn = host.querySelector(`[data-peek="${idx}"]`);
      if (!L || !box || btn.disabled) return;
      peeks.set(idx, (peeks.get(idx) || 0) + 1);
      let left = 3;
      box.hidden = false;
      btn.disabled = true;
      const draw = () => { box.innerHTML = `<code class="so-peekcode">${lineHtml(L)}</code><span class="pr-small">${left}초 뒤에 사라져요</span>`; };
      draw();
      const t = setInterval(() => {
        left--;
        if (left > 0) { draw(); return; }
        clearInterval(t);
        box.hidden = true;
        box.innerHTML = '';
        btn.disabled = false;
        btn.textContent = `👀 살짝 보기 (${peeks.get(idx)})`;
      }, 1000);
      timers.push(t);
    }

    function gradeNow() {
      graded++;
      const codeRows = [...rowsByIdx.values()];
      const groups = codeRows.map((L) => {
        const raw = host.querySelector(`[data-in="${L.idx}"]`).value;
        const cleaned = P.cleanInput(raw); // 전각 ＃, 폭 0 글자 등 정리
        return { L, val: cleaned.text, fixes: cleaned.fixes, orig: L.sig, user: P.userTokens(cleaned.text, lang).toks };
      });
      const g = P.grade(groups, lang, 'solo');
      const byRow = new Map();
      g.issues.forEach((is) => {
        const row = groups[is.gi].L.idx;
        if (!byRow.has(row)) byRow.set(row, []);
        byRow.get(row).push(is);
      });
      let okRows = 0;
      groups.forEach((gr) => {
        const fb = host.querySelector(`[data-fb="${gr.L.idx}"]`);
        const rowEl = host.querySelector(`[data-row="${gr.L.idx}"]`);
        let list = byRow.get(gr.L.idx) || [];
        if (gr.fixes.length) list = P.fixIssues(gr.fixes).concat(list); // 정리한 글자 지적은 줄마다 딱 1개
        if (!gr.val.trim()) list = [{ html: '이 줄이 비어 있어요. 설명을 보고 써보세요.' }];
        rowEl.classList.toggle('ok', !list.length);
        rowEl.classList.toggle('bad', !!list.length);
        if (!list.length) { okRows++; fb.innerHTML = '<span class="so-ok">✓ 정답</span>'; return; }
        const shown = list.slice(0, 3);
        fb.innerHTML = `<ul class="is-list">${shown.map((is) => `<li><span class="is-line">${gr.L.no}번째 줄</span>${is.html}</li>`).join('')}${list.length > 3 ? `<li class="pr-small">…그 밖에 ${list.length - 3}군데</li>` : ''}</ul>`;
      });
      const totalPeeks = [...peeks.values()].reduce((a, b) => a + b, 0);
      const changed = g.mapping.filter((m) => m.now !== m.old);
      const res = host.querySelector('.so-result');
      const H = ps.mat.result.X.h;
      const chips = changed.length ? `<p class="map-chips">내가 바꿔 쓴 이름: ${changed.map((m) => `${H.name(m.old)} → ${H.name(m.now)}`).join(' ')} (일관되게 써서 OK!)</p>` : '';
      if (okRows === groups.length) {
        completeStage(4, { peeks: totalPeeks, tries: graded });
        const allDone = [1, 2, 3, 4].every((n) => rec().done[n]);
        res.innerHTML = `<div class="rw-success">
          <div class="big">🎉 혼자 쓰기 완료! ${groups.length}줄 모두 정답이에요.</div>
          <p>살짝 보기 <b>${totalPeeks}번</b> · 채점 <b>${graded}번</b> 만에 성공했어요.${allDone ? '<br>🏆 <b>필사 4단계를 모두 끝냈어요!</b> 이제 이 코드는 백지에서도 쓸 수 있어요.' : ''}</p>
          ${chips}
          <div class="res-actions"><button type="button" class="btn-primary" data-compare>원본과 나란히 비교하기</button></div></div>`;
        host.querySelector('[data-giveup]').hidden = true;
        res.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        res.innerHTML = `<div class="rw-box bad"><b>${groups.length}줄 중 ${okRows}줄 정답</b> · 살짝 보기 ${totalPeeks}번. 빨간 줄을 고쳐서 다시 채점해 보세요.</div>${chips}`;
        host.querySelector('[data-giveup]').hidden = false;
      }
    }

    function compare() {
      const box = host.querySelector('.so-compare');
      const rowsHtml = ps.mat.lines.filter((L) => L.kind !== 'blank').map((L) => {
        const input = host.querySelector(`[data-in="${L.idx}"]`);
        const mine = input ? input.value : L.text.trim();
        const indent = ' '.repeat(Math.min(L.indent, 20));
        const rowEl = host.querySelector(`[data-row="${L.idx}"]`);
        const bad = rowEl && rowEl.classList.contains('bad');
        return `<tr class="${bad ? 'bad' : ''}"><td class="ln">${L.no}</td><td><code>${esc(indent + mine) || ' '}</code></td><td><code>${lineHtml(L)}</code></td></tr>`;
      }).join('');
      box.hidden = false;
      box.innerHTML = `<h3>내 코드 ↔ 원본</h3><div class="cmp-scroll"><table class="cmp"><thead><tr><th></th><th>내가 쓴 코드</th><th>원본</th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
      box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    const onClick = (e) => {
      const p = e.target.closest('[data-peek]');
      if (p) { peek(Number(p.dataset.peek)); return; }
      if (e.target.closest('[data-grade]')) gradeNow();
      else if (e.target.closest('[data-compare]') || e.target.closest('[data-giveup]')) compare();
    };
    const onKey = (e) => {
      const input = e.target.closest('.so-in');
      if (!input || e.key !== 'Enter') return;
      e.preventDefault();
      const list = [...host.querySelectorAll('.so-in')];
      const k = list.indexOf(input);
      if (k < list.length - 1) list[k + 1].focus(); else gradeNow();
    };
    host.addEventListener('click', onClick);
    host.addEventListener('keydown', onKey);
    const first = host.querySelector('.so-in');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 0);
    return () => { timers.forEach(clearInterval); host.removeEventListener('click', onClick); host.removeEventListener('keydown', onKey); };
  }

  /* ---------- 화면 전체 클릭 (스테퍼, 범위, 다시 하기 등) ---------- */
  root.addEventListener('click', (e) => {
    // 스테퍼 칸·[다음 단계로] 버튼만 잡아요 (단계 카드 안의 입력창·채점·힌트 클릭은 그냥 통과)
    const st = e.target.closest('button[data-stage]');
    if (st && root.contains(st)) {
      const n = Number(st.dataset.stage);
      if (!isOpen(n)) { App.toast('앞 단계를 먼저 끝내면 열려요 🔒'); return; }
      startStage(n);
      document.getElementById('prStepper').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (e.target.closest('[data-go-read]')) { App.setMode('read'); return; }
    if (e.target.closest('[data-change-range]')) { ps.range = null; stopStage(); renderRangePicker(ps.total); return; }
    if (e.target.closest('[data-range-all]')) { ps.range = [1, ps.total]; ps.stage = null; prepare(); return; }
    if (e.target.closest('[data-range-ok]')) {
      const a = Number(root.querySelector('#rgFrom').value);
      const b = Number(root.querySelector('#rgTo').value);
      const msg = root.querySelector('.pr-msg');
      if (!(a >= 1 && b <= ps.total && a <= b)) { msg.textContent = `1부터 ${ps.total} 사이에서, 시작 줄이 끝 줄보다 작거나 같게 골라주세요.`; return; }
      ps.range = [a, b];
      ps.stage = null;
      prepare();
      return;
    }
    if (e.target.closest('[data-reset]')) {
      delete records[ps.key];
      saveRecords();
      ps.stage = 1;
      App.toast('이 코드의 필사 기록을 지웠어요. ①부터 다시 시작해요!');
      renderShell();
      return;
    }
    const sw = e.target.closest('[data-switch-lang]');
    if (sw) App.switchLanguage(sw.dataset.switchLang);
  });

  /* ---------- 앱과 연결 ---------- */
  function visible() { return App.getMode() === 'practice'; }
  document.addEventListener('baekji:mode', (e) => {
    if (e.detail.mode === 'practice') prepare();
    else stopStage();
  });
  document.addEventListener('baekji:analyzed', () => {
    if (!visible()) return;
    const { code, lang } = App.get();
    const baseKey = keyOf(lang.id + '\u0000' + code);
    if (baseKey !== ps.baseKey || !code.trim()) prepare(); // 재료가 바뀌었을 때만 다시 그려요
  });

  window.BaekjiPractice = {
    show: prepare,
    /** 홈 [이어서 하기]: 다음에 필사 화면을 열 때 이 단계·범위로 열어요 */
    resume: (opt) => { ps.pending = opt || null; },
    /** 지금 단계·범위·끝낸 단계 (홈 기록용) */
    current: () => ({ stage: ps.stage, range: ps.range ? ps.range.slice() : null, done: ps.key ? Object.keys(rec().done).map(Number) : [] }),
  };
  if (visible()) prepare();
})();

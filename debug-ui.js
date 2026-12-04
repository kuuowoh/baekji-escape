/* ==========================================================
 * 백지탈출 — debug-ui.js
 * 🧩 힌트 디버깅 화면
 *
 * - Python: 브라우저 안에서 진짜 실행(runner/py-runner.js) → 에러를 힌트 사다리로
 * - C: 실행 없이 코드만 점검(engine/debug.js staticProblems) → 같은 사다리로
 * - 옆에는 늘 '전공자의 디버깅 순서' 패널: ① 마지막 줄 읽기 → ② 줄로 가기 → ③ 상자 값 확인 → ④ 고치고 다시 실행
 * - input()은 대화하듯: 값이 모자라면 콘솔에 입력칸 → Enter 하면 지금까지 값 + 새 값으로 '처음부터 다시 실행(다시 재생)'
 *   같은 판(seed)이면 random 결과가 똑같아서, 이어서 하는 것처럼 보여요. [🔄 새 판]으로 씨앗을 새로 뽑아요.
 * 재료는 '코드 읽기' 입력창의 코드와 같아요 (여기서 고치면 그쪽도 같이 바뀌어요).
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const D = B && B.debug;
  const App = window.BaekjiApp;
  if (!B || !D || !App) return;
  const { esc, josa } = B.util;

  const root = document.getElementById('debugView');
  const STORE_KEY = 'baekji-escape:debug:v1';
  const LH = 24; // 편집기 한 줄 높이(px) — style.css 의 .dbg-code line-height 와 같아야 해요

  function loadStats() { try { return JSON.parse(window.localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } }
  function saveStats() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(stats)); } catch (e) { /* 저장이 막혀도 계속 */ } }
  let stats = Object.assign({ solved: 0, self: 0, history: [] }, loadStats());

  const ds = {
    langId: null,
    runner: B.PyRunner ? new B.PyRunner() : null,
    offline: false,
    running: false,
    current: null,       // Python: { key, ladder, opened }
    cList: [],           // C·오프라인: [{ key, ladder, opened }]
    opened: new Map(),   // 문제 key → 연 힌트 수 (다시 실행해도 같은 문제면 유지)
    hadProblem: false,
    sessionHints: 0,
    mode: null,          // 'error' | 'wrong' | 'timeout' | 'check'
    steps: [false, false, false, false],
    selfEdit: false,
    lastErr: null,
    problemCode: null,   // 마지막으로 문제가 났던 코드 (해결 판정 비교용)
    // 대화형 input() (다시 재생 방식)
    play: {
      seed: null,        // 이번 판의 랜덤 씨앗 (같은 판이면 random 결과가 같아요)
      typed: [],         // 콘솔 입력칸에서 친 값들 (미리 적은 값 다음에 이어서 써요)
      waiting: false,    // input()이 값을 기다리는 중인지
      last: null,        // 마지막 실행 결과 (그만하기 때 다시 그리기용)
    },
  };
  const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;
  /** 새 판: 씨앗 새로 뽑고 콘솔 입력 기록 지우기 */
  function resetPlay(keepSeed) {
    if (!keepSeed) ds.play.seed = null;
    ds.play.typed = [];
    ds.play.waiting = false;
    ds.play.last = null;
  }

  /* ---------- 같은 코드인지(줄 대부분이 같은지) ---------- */
  function codeLines(src) {
    return String(src || '').split('\n').map((l) => l.replace(/\s+/g, '')).filter(Boolean);
  }
  /** 두 코드의 줄을 순서대로 맞춰 본 비율(0~1). 공백·들여쓰기는 무시해요. */
  function codeSimilarity(a, b) {
    const A = codeLines(a);
    const Bl = codeLines(b);
    if (!A.length || !Bl.length) return 0;
    const dp = Array.from({ length: A.length + 1 }, () => new Array(Bl.length + 1).fill(0));
    for (let i = 1; i <= A.length; i++) {
      for (let j = 1; j <= Bl.length; j++) {
        dp[i][j] = A[i - 1] === Bl[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[A.length][Bl.length] / Math.max(A.length, Bl.length);
  }
  const SAME_CODE = 0.5; // 줄의 절반 이상이 같으면 '같은 문제를 고친 코드'로 봐요
  const isSameProblem = (code) => ds.problemCode != null && codeSimilarity(code, ds.problemCode) >= SAME_CODE;
  /** 문제가 난 코드를 기억해요. 전혀 다른 코드의 문제라면 힌트 수도 새로 세요. */
  function noteProblem(code) {
    if (ds.problemCode != null && !isSameProblem(code)) {
      ds.sessionHints = 0;
      ds.opened.clear();
    }
    ds.problemCode = code;
    ds.hadProblem = true;
  }
  function forgetProblem() {
    ds.hadProblem = false;
    ds.sessionHints = 0;
    ds.opened.clear();
    ds.problemCode = null;
  }

  /* ---------- 화면 뼈대 ---------- */
  function shell() {
    const { lang } = App.get();
    ds.langId = lang.id;
    const isPy = lang.id === 'python';
    const exs = D.examples[lang.id] || [];
    const ext = isPy ? '.py' : '.c';
    if (!ds.fileName || !ds.fileName.endsWith(ext)) ds.fileName = 'my_code' + ext;
    root.innerHTML = `
      <div class="page-head">
        <div><p class="eyebrow">힌트 디버깅</p><h2 class="page-title">정답보다 찾는 순서를 배워요</h2>
          <p class="page-sub">전공자도 오류를 한 번에 맞히지 않아요. 순서대로 좁혀가요.</p></div>
        <div class="page-aside-actions">
          <label class="select-wrap"><span class="sr-only">버그 예제</span>
            <select class="dbg-ex" aria-label="버그 예제 고르기">
              <option value="">🐞 버그 예제 고르기…</option>
              ${exs.map((e, i) => `<option value="${i}">${esc(e.title)}</option>`).join('')}
            </select></label>
        </div>
      </div>
      <div class="dbg-layout">
        <section class="panel dbg-main">
          <div class="card-head">
            <h3><span class="dot dot-green" aria-hidden="true"></span>고쳐볼 코드 <span class="pr-lang">${esc(lang.label)}</span></h3>
            <span class="file-tag">${esc(ds.fileName)}</span>
          </div>
          <div class="dbg-langbanner"></div>
          <p class="dbg-note">${isPy
            ? '정답 코드를 주는 대신, <b>전공자가 에러를 고치는 순서</b>를 한 단계씩 따라가요. <b>실행해보기</b>를 누르면 브라우저 안에서 진짜로 실행해요.'
            : '🔍 <b>C는 브라우저에서 실행하지 않고 코드만 보고</b> 힌트를 줘요. 진짜 컴파일러가 했을 법한 말도 같이 보여드릴게요.'}
            재료는 📖 코드 읽기 입력창의 코드와 같아요. 여기서 고치면 그쪽도 같이 바뀌어요.</p>
          <div class="dbg-editor">
            <div class="dbg-gutter" aria-hidden="true"></div>
            <div class="dbg-edwrap"><div class="dbg-hl" hidden></div>
              <textarea class="dbg-code" aria-label="디버깅할 코드" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>
          </div>
          ${isPy ? `<div class="dbg-io">
            <details class="io-fold io-inputs"><summary>입력값 미리 적기</summary>
              <label><small>input()이 한 줄씩 차례로 읽어요</small>
              <textarea class="dbg-inputs" rows="3" spellcheck="false" placeholder="예) 17"></textarea></label></details>
            <details class="io-fold io-expected"><summary>내가 기대한 결과</summary>
              <label><small>(선택) 적어두면 실제 결과와 비교해요</small>
              <textarea class="dbg-expected" rows="3" spellcheck="false" placeholder="예) 합계: 247"></textarea></label></details>
          </div>` : ''}
          <div class="dbg-actions">
            <button type="button" class="btn-coral wide dbg-run">${isPy ? '<span aria-hidden="true">▷</span> 실행해보기' : '<span aria-hidden="true">🔍</span> 점검하기'}</button>
            <span class="dbg-status" role="status" aria-live="polite"></span>
          </div>
          <div class="dbg-out" aria-live="polite"></div>
        </section>
        <aside class="dbg-side">
          <div class="panel dbg-steps"></div>
          <div class="dbg-ladders"></div>
        </aside>
      </div>`;
    const ed = editor();
    ed.value = App.get().code;
    fitEditor();
    renderSteps();
    langBanner();
  }

  const $ = (s) => root.querySelector(s);
  const editor = () => $('.dbg-code');

  function langBanner() {
    const { result } = App.get();
    const box = $('.dbg-langbanner');
    if (!box) return;
    const wrong = result && result.wrongLang ? B.languages[result.wrongLang] : null;
    box.innerHTML = wrong ? `<div class="lang-banner"><span class="lb-text">🔎 <b>${esc(wrong.label)} 코드 같아요!</b> 언어가 맞아야 힌트가 정확해요.</span>
      <span class="lb-actions"><button type="button" class="btn-primary" data-switch-lang="${esc(wrong.id)}">${esc(wrong.label)}${josa(wrong.label, '으로/로')} 바꾸기</button></span></div>` : '';
  }

  /* ---------- 편집기: 줄 번호 + 에러 줄 강조 ---------- */
  function fitEditor() {
    const ed = editor();
    if (!ed) return;
    const lines = ed.value.split('\n').length;
    $('.dbg-gutter').innerHTML = Array.from({ length: lines }, (_, i) => `<div>${i + 1}</div>`).join('');
    ed.style.height = (Math.max(lines, 6) * LH + 24) + 'px';
  }
  function highlightLine(n, scroll) {
    const hl = $('.dbg-hl');
    if (!hl) return;
    if (!n) { hl.hidden = true; return; }
    hl.hidden = false;
    hl.style.top = (12 + (n - 1) * LH) + 'px';
    $('.dbg-gutter').querySelectorAll('div').forEach((d, i) => d.classList.toggle('err', i === n - 1));
    if (scroll) {
      hl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      hl.classList.remove('pulse'); void hl.offsetWidth; hl.classList.add('pulse');
    }
  }
  function focusLine(n) {
    const ed = editor();
    const lines = ed.value.split('\n');
    let pos = 0;
    for (let i = 0; i < n - 1 && i < lines.length; i++) pos += lines[i].length + 1;
    ed.focus({ preventScroll: true });
    ed.setSelectionRange(pos, pos + (lines[n - 1] || '').length);
  }

  /* ---------- 전공자의 디버깅 순서 패널 ---------- */
  function stepDefs() {
    if (ds.mode === 'check') {
      return [
        { title: '점검 결과 읽기', sub: '무슨 종류의 문제? (컴파일러라면 뭐라고 할까?)' },
        { title: '줄 번호로 가기', sub: '어디서?' },
        { title: '그 순간 상자 값 따라가 보기', sub: '왜? (C는 실행을 안 하니 머릿속으로)' },
        { title: '고치고 다시 점검하기', sub: '해결!' },
      ];
    }
    if (ds.mode === 'wrong') {
      return [
        { title: '기대 결과와 실제 결과 비교하기', sub: '무엇이 달라?' },
        { title: '그 결과를 만든 줄 찾기', sub: '어디서?' },
        { title: 'print로 상자 값 찍어보기', sub: '왜?' },
        { title: '고치고 다시 실행하기', sub: '해결!' },
      ];
    }
    return D.STEPS.map((s) => ({ title: s.n === 4 && ds.langId === 'c' ? '고치고 다시 점검하기' : s.title, sub: s.sub }));
  }
  function currentStep() {
    if (!ds.mode) return -1;
    return ds.steps.findIndex((d) => !d);
  }
  function renderSteps() {
    const box = $('.dbg-steps');
    if (!box) return;
    const cur = currentStep();
    const defs = stepDefs();
    box.innerHTML = `
      <h3 class="eyebrow">전공자의 디버깅 순서</h3>
      <p class="pr-small">${ds.mode ? '에러가 나면 늘 이 순서로! 이 순서가 손에 붙으면 백지 탈출이에요 🎓' : '먼저 코드를 실행(점검)해 보세요. 에러가 나면 이 순서대로 같이 따라가요.'}</p>
      <ol class="ds-list">${defs.map((s, i) => {
        const done = ds.steps[i];
        const now = i === cur;
        const later = !done && !now && (cur === -1 || i > cur);
        return `<li class="ds-item${done ? ' done' : ''}${now ? ' current' : ''}${later ? ' later' : ''}">
          <span class="ds-num">${done ? '✓' : i + 1}</span>
          <span class="ds-txt"><b>${s.title}</b><small>${later && cur !== -1 ? '앞 단계 다음에 열려요' : s.sub}</small></span>
          ${ds.mode && !done ? `<button type="button" class="linkish" data-step="${i}">${now ? '지금 해보기 ▶' : '해보기'}</button>` : ''}
        </li>`;
      }).join('')}</ol>
      <div class="ds-stats">🏅 스스로 해결 <b>${stats.self}</b>번 · 해결 <b>${stats.solved}</b>번</div>`;
    renderLadders();
  }
  /** 오른쪽 아래 '힌트 사다리' 카드들 (Python은 하나, C는 문제마다 하나) */
  function renderLadders() {
    const box = $('.dbg-ladders');
    if (!box) return;
    const items = ds.current ? [[ds.current, 'py']] : ds.cList.map((it, i) => [it, i]);
    box.innerHTML = items.length && ds.mode
      ? items.map(([it, idx]) => ladderHtml(it, idx, items.length > 1 ? Number(idx) + 1 : 0)).join('')
      : `<div class="ladder idle"><div class="lad-head"><span class="eyebrow">힌트 사다리</span><span class="lad-count">0 / 4</span></div>
          <p class="lad-idle">${ds.langId === 'c' ? '점검하기' : '실행해보기'}를 눌러 문제가 나오면, 여기서 힌트가 <b>한 칸씩</b> 열려요. 답은 맨 마지막에만 나와요.</p></div>`;
  }
  function markStep(i) {
    for (let k = 0; k <= i; k++) ds.steps[k] = true;
    renderSteps();
  }
  function doStep(i) {
    const lad = activeLadder();
    if (i === 0) {
      const target = $('.tb-last') || $('.cmp-box') || $('.diff-box') || $('.dbg-msg');
      if (target) { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); flash(target); }
    } else if (i === 1) {
      if (lad && lad.line) { highlightLine(lad.line, true); focusLine(lad.line); }
    } else if (i === 2) {
      const t = $('.locals-box') || $('.trace-box') || $('[data-trace]');
      if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); flash(t); }
      else if (ds.mode === 'check') App.toast('C는 실행을 안 하니, 그 줄에서 상자 값이 무엇일지 위에서부터 직접 따라가 봐요.');
      else App.toast('문법 에러는 실행 전에 멈춰서, 확인할 상자 값이 없어요. 다음 단계로 가요!');
    } else if (i === 3) {
      if (lad && lad.line) focusLine(lad.line); else editor().focus();
      App.toast(ds.langId === 'c' ? '고친 뒤 🔍 점검하기를 다시 눌러보세요.' : '고친 뒤 ▷ 실행해보기를 다시 눌러보세요.');
      ds.steps[3] = false; markStep(2);
      return;
    }
    markStep(i);
  }
  function flash(el) { el.classList.remove('flash-box'); void el.offsetWidth; el.classList.add('flash-box'); }
  function activeLadder() {
    if (ds.current) return ds.current.ladder;
    if (ds.cList.length) return ds.cList[0].ladder;
    return null;
  }

  /* ---------- 힌트 사다리 ---------- */
  function ladderHtml(item, idx, no) {
    const L = item.ladder;
    const k = item.opened;
    const opened = L.hints.slice(0, k).map((h, i) => `<li class="lad-hint${i === 3 ? ' answer' : ''}${i === k - 1 ? ' latest' : ''}">
        <div class="lad-label">힌트 ${i + 1} · ${h.label}</div><div class="lad-body">${h.html}</div></li>`).join('');
    const next = k < 4 ? L.hints[k] : null;
    const btn = next
      ? `<button type="button" class="btn-ladder" data-next-hint="${idx}">${k === 3 ? '답 공개' : k === 0 ? '첫 힌트 보기' : '다음 힌트'} <span aria-hidden="true">→</span></button>`
      : `<p class="pr-small lad-done">힌트를 다 열었어요. 고친 뒤 다시 ${L.verb === '점검' || ds.langId === 'c' ? '점검' : '실행'}해 보세요!</p>`;
    return `<div class="ladder" data-ladder="${idx}">
      <div class="lad-head"><span class="eyebrow">힌트 사다리${no ? ` ${no}` : ''}</span><span class="lad-count">${k} / 4</span></div>
      <p class="lad-title">${L.line ? `<span class="is-line">${L.line}번째 줄</span> ` : ''}${esc(L.title)}</p>
      ${k ? `<ol class="lad-list">${opened}</ol>` : '<p class="lad-idle">먼저 스스로 찾아보고, 막히면 한 칸씩 열어보세요. 답은 맨 마지막에만 나와요.</p>'}
      ${next ? `<p class="lad-next">다음: 힌트 ${k + 1} · ${next.label}</p>` : ''}
      ${btn}
    </div>`;
  }
  function openHint(idx) {
    const item = idx === 'py' ? ds.current : ds.cList[Number(idx)];
    if (!item || item.opened >= 4) return;
    item.opened++;
    ds.opened.set(item.key, item.opened);
    ds.sessionHints++;
    if (item.opened === 1) markStep(1);
    if (item.opened === 3) markStep(2);
    renderLadders();
    const fresh = root.querySelector(`[data-ladder="${idx}"]`);
    if (fresh) {
      const last = fresh.querySelectorAll('.lad-hint');
      if (last.length) { last[last.length - 1].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); flash(last[last.length - 1]); }
    }
    if (item.ladder.line) highlightLine(item.ladder.line, false);
  }
  function makeItem(ladder) {
    const key = `${ladder.kind}:${ladder.type}:${ladder.line}`;
    return { key, ladder, opened: ds.opened.get(key) || 0 };
  }

  /* ---------- 결과 그리기 공통 ---------- */
  function stdoutHtml(text, cut, traceLine) {
    const lines = String(text || '').replace(/\n$/, '').split('\n');
    const body = text ? lines.map((l) => (traceLine && l.startsWith('🔎') ? `<span class="tr-line">${esc(l)}</span>` : esc(l))).join('\n') : '<span class="pr-small">(화면에 출력한 것이 없어요)</span>';
    return `<pre class="dbg-stdout">${body}</pre>${cut ? '<p class="pr-small">✂️ 출력이 너무 길어서 뒷부분은 잘랐어요.</p>' : ''}`;
  }
  /** 콘솔 본문: 화면 출력은 그대로, 사용자가 입력한 값은 다른 색으로 */
  function segsHtml(r) {
    const segs = Array.isArray(r.segs) && r.segs.length ? r.segs : (r.stdout ? [['o', r.stdout]] : []);
    return segs.map(([k, t]) => (k === 'i' ? `<span class="con-in">${esc(t)}</span>` : esc(t))).join('');
  }
  /**
   * 실행 결과 콘솔 한 덩어리.
   * opt.waiting: input() 입력칸 표시 / opt.ended: "프로그램이 끝났어요" / opt.stopped: "실행을 멈췄어요"
   */
  function consoleBlock(r, code, opt) {
    const o = opt || {};
    const usesRandom = /\brandom\b/.test(code || '');
    const body = segsHtml(r);
    const empty = !body && !o.waiting ? '<span class="pr-small">(화면에 출력한 것이 없어요)</span>' : '';
    const ask = o.waiting
      ? `<span class="con-ask"><input class="con-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send"
          aria-label="${esc((r.prompt || '').trim() || 'input()에 넣을 값')}"><button type="button" class="con-send" data-send-input aria-label="입력값 보내기">⏎</button></span>`
      : '';
    const foot = o.waiting
      ? `<div class="con-foot"><span>⌨️ 값을 쓰고 <kbd>Enter</kbd> · <kbd>Esc</kbd>는 그만하기</span><button type="button" class="btn-ghost con-stop" data-stop-run>그만하기</button></div>`
      : o.stopped ? '<p class="con-end stop">⏹ 실행을 멈췄어요. ▷ 실행해보기를 누르면 처음부터 다시 해요.</p>'
        : o.ended ? '<p class="con-end">✅ 프로그램이 끝났어요</p>' : '';
    return `<div class="dbg-block console">
      ${usesRandom ? `<div class="con-round"><span>🎲 같은 판에서는 정답(랜덤)이 그대로예요</span><button type="button" class="con-new" data-new-round>🔄 새 판</button></div>` : ''}
      <h4>실행 결과 <small>${esc(o.title || '화면 출력')}</small></h4>
      <pre class="dbg-stdout">${body}${empty}${ask}</pre>${r.cut ? '<p class="pr-small">✂️ 출력이 너무 길어서 뒷부분은 잘랐어요.</p>' : ''}
      ${foot}
    </div>`;
  }

  function tracebackHtml(r) {
    const lines = String(r.traceback || '').split('\n');
    const lastIdx = lines.length - 1;
    return lines.map((l, i) => {
      let h = esc(l).replace(/line (\d+)/g, '<span class="tb-line">line $1</span>');
      if (i === lastIdx) {
        const m = /^([\w.]+)(:?)(.*)$/.exec(l);
        h = m ? `<span class="tb-last"><b>${esc(m[1])}</b>${esc(m[2] + m[3])}</span>` : `<span class="tb-last">${esc(l)}</span>`;
      }
      return h;
    }).join('\n');
  }
  function guideHtml(r, L) {
    const last = String(r.traceback || '').split('\n').pop();
    const lineText = r.line ? (editor().value.split('\n')[r.line - 1] || '').trim() : '';
    return `<div class="tb-guide">
      <b>📖 이 메시지 읽는 법</b>
      <ol>
        <li><span class="tb-last mini">맨 마지막 줄</span> = <b>무슨 종류의 문제인지</b>: ${D.KIND[r.type] ? `<b>${esc(r.type === 'InputEnd' ? 'EOFError' : r.type)}</b>` : `<code>${esc(last)}</code>`}${L.msgKo ? ` → ${esc(L.msgKo)}` : ''}</li>
        ${r.line ? `<li><span class="tb-line">line ${r.line}</span> = <b>몇 번째 줄인지</b>: ${r.line}번째 줄</li>` : ''}
        ${lineText ? `<li>그 바로 아래 줄 = <b>문제가 난 코드</b>: <code>${esc(lineText)}</code></li>` : ''}
      </ol>
      ${r.frames && r.frames.length > 1 ? '<p class="pr-small">File 줄이 여러 개면 <b>맨 아래 File 줄</b>이 진짜 문제가 난 곳이에요. 위쪽은 "여기서 불렀더니 → 거기로 갔다"는 길 안내예요.</p>' : ''}
      ${r.type === 'SyntaxError' || r.type === 'IndentationError' ? '<p class="pr-small">문법 에러는 실행하기 전에 코드를 읽다가 멈춘 거라, 위에 출력된 것도 없어요.</p>' : ''}
    </div>`;
  }
  function localsHtml(r, L) {
    const vars = (r.locals || []).slice();
    if (!vars.length) return '';
    const focus = new Set(L.focus || []);
    vars.sort((a, b) => (focus.has(b.name) ? 1 : 0) - (focus.has(a.name) ? 1 : 0));
    const ko = (t) => (D.TYPE_KO[t] ? `${D.TYPE_KO[t]} <small>(${esc(t)})</small>` : esc(t));
    const anyStr = vars.some((v) => v.type === 'str' && focus.has(v.name));
    return `<div class="dbg-block locals-box">
      <h4>🔍 에러가 난 순간, 상자 안 값 <small>(${r.line}번째 줄${r.func && r.func !== '<module>' ? ` · 레시피 ${esc(r.func)} 안` : ''})</small></h4>
      <table class="locals"><thead><tr><th>상자 이름</th><th>종류</th><th>값</th></tr></thead><tbody>
      ${vars.map((v) => `<tr class="${focus.has(v.name) ? 'focus' : ''}"><td><span class="chip c-name">${esc(v.name)}</span></td><td>${ko(v.type)}</td><td><code>${esc(v.repr)}</code>${v.len != null ? ` <small>(${v.len}칸)</small>` : ''}</td></tr>`).join('')}
      </tbody></table>
      <p class="pr-small">노랗게 칠한 줄은 에러가 난 줄에서 쓰인 상자예요.${anyStr ? ' 값에 <b>따옴표</b>가 있으면 글자(str)예요.' : ''}</p>
    </div>`;
  }

  /* ---------- Python 실행 ---------- */
  /** '입력값 미리 적기' 칸의 값들 (마지막 빈 줄은 빼요) */
  function prefilled() {
    return ($('.dbg-inputs') ? $('.dbg-inputs').value : '').split('\n').map((s) => s.replace(/\r$/, '')).filter((s, i, arr) => !(i === arr.length - 1 && s === ''));
  }

  /**
   * opts.replay   콘솔 입력칸에서 Enter → 지금까지 값 + 새 값으로 같은 판을 처음부터 다시 실행
   * opts.newRound [🔄 새 판] → 씨앗 새로 뽑고 입력 기록 지우고 처음부터
   * opts.trace    print 넣어 실행해 보기 (같은 판·같은 입력값으로)
   * (아무것도 없으면) ▷ 실행해보기 → 같은 판에서 처음부터 (콘솔에서 친 값은 지우고 다시 물어봐요)
   */
  async function runPython(opts) {
    const o = opts || {};
    if (ds.running || !ds.runner) return;
    if (o.newRound) resetPlay(false);
    else if (!o.replay && !o.trace) resetPlay(true);
    if (ds.play.seed == null) ds.play.seed = newSeed();
    const code = o.code || editor().value;
    const inputs = prefilled().concat(ds.play.typed);
    const out = $('.dbg-out');
    const status = $('.dbg-status');
    const btn = $('.dbg-run');
    ds.running = true;
    btn.disabled = true;
    if (!ds.runner.isReady) status.innerHTML = '<span class="spin"></span> 🐍 파이썬 엔진 준비 중… <b>처음 한 번만</b> 걸려요 (몇 초~십몇 초)';
    try {
      await ds.runner.load();
    } catch (e) {
      ds.running = false;
      btn.disabled = false;
      status.innerHTML = '';
      offline(e);
      return;
    }
    ds.offline = false;
    status.innerHTML = '<span class="spin"></span> 실행 중… (3초가 넘으면 멈춰요)';
    ds.play.waiting = false;
    if (o.replay) {
      // 다시 재생: 지금 콘솔은 그대로 두고 입력칸만 잠가요 (끝나면 이어진 것처럼 전체를 다시 그려요)
      const inp = $('.con-input');
      if (inp) inp.disabled = true;
    } else if (!o.trace) {
      out.innerHTML = consoleBlock({ segs: [] }, code, {}).replace('<pre class="dbg-stdout">', '<pre class="dbg-stdout live">');
    }
    const live = !o.replay && !o.trace ? out.querySelector('.dbg-stdout.live') : null;
    if (live) live.innerHTML = '';
    let shown = 0;
    const r = await ds.runner.run(code, inputs, {
      timeout: 3000,
      seed: ds.play.seed,
      onOut: (t, kind) => {
        if (!live || shown >= 4000) return;
        if (kind === 'i') { const sp = document.createElement('span'); sp.className = 'con-in'; sp.textContent = t; live.appendChild(sp); }
        else live.appendChild(document.createTextNode(t));
        shown += t.length;
      },
    });
    ds.running = false;
    btn.disabled = false;
    status.innerHTML = r.timeout ? '⏱ 3초가 지나서 멈췄어요' : '';
    if (o.trace) { showTrace(r, o.trace); return; }
    ds.play.last = { r, code };
    if (r.stopped) { stoppedView(r, code); return; }
    if (r.type === 'InputEnd') { waitInput(r, code); return; }
    handlePy(r, code);
  }

  /** input()이 값을 기다려요 → 콘솔 맨 아래, 질문 바로 뒤에 입력칸 */
  function waitInput(r, code) {
    ds.play.waiting = true;
    $('.dbg-status').innerHTML = '⌨️ 입력을 기다리고 있어요';
    $('.dbg-out').innerHTML = consoleBlock(r, code, { waiting: true, title: '입력을 기다리는 중' });
    const pre = $('.dbg-out .dbg-stdout');
    if (pre) pre.scrollTop = pre.scrollHeight; // 출력이 길어도 입력칸이 보이게
    const inp = $('.con-input');
    if (inp) {
      inp.focus({ preventScroll: true });
      inp.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }
  /** 콘솔 입력칸에서 Enter */
  function submitInput() {
    const inp = $('.con-input');
    if (!inp || ds.running || !ds.play.waiting) return;
    ds.play.typed.push(inp.value);
    runPython({ replay: true });
  }
  /** Esc / [그만하기] → 실행 중이면 멈추고, 기다리는 중이면 입력칸을 닫아요 */
  function stopRun() {
    if (ds.running) { ds.runner.stop(); return; }
    if (!ds.play.waiting) return;
    const last = ds.play.last;
    stoppedView(last ? last.r : { segs: [] }, last ? last.code : editor().value);
  }
  function stoppedView(r, code) {
    ds.play.waiting = false;
    $('.dbg-status').innerHTML = '';
    $('.dbg-out').innerHTML = consoleBlock(r, code, { stopped: true });
  }

  function offline(err) {
    ds.offline = true;
    const msg = String((err && err.message) || err || '');
    const res = B.analyze(editor().value, B.languages.python);
    const list = D.staticProblems(res).map(makeItem);
    ds.current = null;
    ds.cList = list;
    ds.mode = list.length ? 'check' : null;
    ds.steps = [false, false, false, false];
    if (list.length) noteProblem(editor().value);
    $('.dbg-out').innerHTML = `
      <div class="dbg-block warnbox"><b>📡 파이썬 엔진을 불러오지 못했어요.</b> 인터넷 연결을 확인해 주세요. 그동안 <b>코드만 보고</b> 힌트를 드릴게요.
        <p class="pr-small">${/worker/.test(msg) ? '이 브라우저에서는 백그라운드 실행(Web Worker)을 쓸 수 없어요.' : '연결되면 ▷ 실행해보기를 다시 눌러보세요.'}</p></div>
      ${list.length ? list.map((it, i) => problemCard(it, i)).join('') : '<div class="dbg-block">코드만 봐서는 문제를 찾지 못했어요. 인터넷이 연결되면 실제로 실행해서 확인할 수 있어요.</div>'}`;
    if (list[0]) highlightLine(list[0].ladder.line, false);
    renderSteps();
  }

  function handlePy(r, code) {
    const out = $('.dbg-out');
    ds.cList = [];
    const expected = $('.dbg-expected') ? $('.dbg-expected').value : '';

    // 1) 에러 없음
    if (r.ok) {
      let html = consoleBlock(r, code, { ended: true });
      if (expected.trim()) {
        const d = D.diffOutput(expected, r.stdout);
        if (!d.same) {
          const L = D.wrongResultLadder(code, expected, r.stdout);
          setProblem(L, 'wrong', code);
          html += diffHtml(d) + `<div class="dbg-block"><button type="button" class="btn-ghost trace-btn" data-trace>🔎 반복문 안에 print 넣어서 실행해 보기</button>
            <p class="pr-small">전공자는 결과가 이상하면 중간중간 상자 값을 print로 찍어봐요. 내 코드는 바꾸지 않고, 임시로 한 줄 넣어 실행해요.</p></div>`;
          out.innerHTML = html;
          highlightLine(L.line, false);
          renderSteps();
          return;
        }
        html += '<div class="dbg-block okbox">🎯 기대한 결과와 똑같아요!</div>';
      }
      out.innerHTML = html + solvedHtml(code);
      clearProblem();
      return;
    }

    // 2) 시간 초과 (무한 루프)
    if (r.timeout) {
      const L = D.timeoutLadder(code);
      setProblem(L, 'timeout', code);
      out.innerHTML = `${consoleBlock(Object.assign({}, r, { cut: false }), code, { title: '멈추기 전까지 화면 출력' })}
        <div class="dbg-block err dbg-msg"><h4>⏱ 3초가 지나도 끝나지 않아서 멈췄어요</h4>
          <p>프로그램이 스스로 끝나지 않으면 컴퓨터는 영원히 기다려요. <b>끝나지 않는 반복(무한 루프)</b>일 수 있어요.</p></div>
        <div class="dbg-block"><button type="button" class="btn-ghost trace-btn" data-trace>🔎 반복문 안에 print 넣어서 실행해 보기</button></div>`;
      highlightLine(L.line, false);
      renderSteps();
      return;
    }

    if (r.type === 'InternalError') {
      out.innerHTML = `<div class="dbg-block warnbox">실행 도구에 문제가 생겼어요. 다시 실행해 보세요.<br><small>${esc(r.msg || '')}</small></div>`;
      return;
    }

    // 3) 에러
    const L = D.pythonLadder(r, code);
    setProblem(L, 'error', code);
    ds.lastErr = r;
    out.innerHTML = `
      ${consoleBlock(r, code, {})}
      <div class="dbg-block err"><h4>🚨 에러 메시지 <small>(파이썬이 보여주는 진짜 모습)</small></h4>
        <pre class="tb">${tracebackHtml(r)}</pre>${guideHtml(r, L)}</div>
      ${localsHtml(r, L)}`;
    if (r.type === 'SyntaxError' || r.type === 'IndentationError' || r.type === 'InputEnd') { /* 상자 값 단계는 상황에 따라 */ }
    highlightLine(L.line, false);
    renderSteps();
  }

  function setProblem(L, mode, code) {
    noteProblem(code);
    const item = makeItem(L);
    if (!ds.current || ds.current.key !== item.key) ds.steps = [false, false, false, false];
    ds.current = item;
    ds.mode = mode;
  }
  function clearProblem() {
    ds.current = null;
    ds.cList = [];
    ds.mode = null;
    ds.steps = [false, false, false, false];
    highlightLine(null);
    renderSteps();
  }

  function solvedHtml(code) {
    if (ds.hadProblem && !isSameProblem(code)) {
      // 아까 문제가 난 코드와 전혀 다른 코드 → 해결로 세지 않아요
      forgetProblem();
      return `<div class="dbg-block okbox">✅ ${ds.langId === 'c' ? '점검에서 문제를 찾지 못했어요.' : '에러 없이 끝났어요.'}
        <p class="pr-small">아까 문제가 났던 코드와 많이 달라서, 이번 실행은 '해결' 기록에 넣지 않았어요. 같은 코드를 고쳐서 다시 ${ds.langId === 'c' ? '점검' : '실행'}하면 해결로 세요.</p></div>`;
    }
    if (!ds.hadProblem) return `<div class="dbg-block okbox">✅ 에러 없이 끝났어요.${ds.langId === 'c' ? '' : ' 결과가 맞는지 궁금하면 🎯 기대한 결과를 적어보세요.'}</div>`;
    const n = ds.sessionHints;
    const self = n <= 1;
    stats.solved++;
    if (self) stats.self++;
    stats.history.unshift({ at: Date.now(), lang: ds.langId, hints: n });
    stats.history = stats.history.slice(0, 30);
    saveStats();
    forgetProblem();
    // 축하(컨페티)·배지·홈 기록용
    document.dispatchEvent(new CustomEvent('baekji:bug-solved', { detail: { hints: n, lang: ds.langId, code } }));
    return `<div class="solved">
      <div class="big">해결했어요! 🎉 ${n === 0 ? '힌트 없이 스스로 고쳤어요' : n < 4 ? `힌트 ${n}개만 썼어요` : `힌트 ${n}개를 쓰고 끝까지 해냈어요`}</div>
      ${self ? '<div class="badge-self">🏅 스스로 해결</div>' : ''}
      <p>방금 따라간 순서 — <b>${ds.langId === 'c' ? '점검 결과 읽기 → 줄로 가기 → 상자 값 따라가기 → 고치고 다시 점검' : '마지막 줄 읽기 → 줄로 가기 → 상자 값 확인 → 고치고 다시 실행'}</b> — 를 다음 에러에서도 써보세요.</p>
    </div>`;
  }

  function diffHtml(d) {
    const show = (s) => (s == null ? '<span class="pr-small">(없음)</span>' : s === '' ? '<span class="pr-small">(빈 줄)</span>' : esc(s));
    return `<div class="dbg-block err diff-box"><h4>🎯 기대한 결과와 달라요 <small>(에러는 없지만 결과가 달라요)</small></h4>
      <table class="diff"><thead><tr><th></th><th>내가 기대한 결과</th><th>실제 결과</th></tr></thead><tbody>
      ${d.rows.map((r) => `<tr class="${r.same ? '' : 'bad'}"><td class="ln">${r.n}</td><td><code>${show(r.exp)}</code></td><td><code>${show(r.act)}</code></td></tr>`).join('')}
      </tbody></table></div>`;
  }

  /* ---------- print 넣어 실행해 보기 ---------- */
  function startTrace() {
    const t = D.addTrace(editor().value);
    if (!t) { App.toast('반복문을 찾지 못했어요. 궁금한 상자를 print로 직접 찍어보세요.'); return; }
    runPython({ code: t.src, trace: t });
  }
  function showTrace(r, t) {
    const old = $('.trace-box');
    if (old) old.remove();
    const html = `<div class="dbg-block trace-box"><h4>🔎 print를 넣어 실행한 결과 <small>(내 코드는 그대로예요)</small></h4>
      <p class="pr-small">${t.loopLine}번째 줄 반복문 안 마지막에 이 줄을 <b>임시로</b> 넣었어요: <code>${esc(t.printLine)}</code></p>
      ${stdoutHtml(r.stdout, r.cut, true)}
      ${r.timeout ? '<p class="pr-small">⏱ 3초가 지나서 멈췄어요. 같은 값이 계속 나오면, 그 상자가 반복 안에서 안 바뀌는 거예요.</p>' : ''}
      ${r.type === 'InputEnd' ? '<p class="pr-small">⌨️ input()에 넣을 값이 더 필요해서 여기까지만 실행했어요.</p>'
        : !r.ok && !r.timeout ? `<p class="pr-small">중간에 에러가 났어요: ${esc((r.type || '') + ' ' + (r.msg || ''))}</p>` : ''}
      <p class="trace-tip">💡 🔎 줄을 위에서부터 읽으며, 상자 값이 <b>처음으로 예상과 달라지는 순간</b>을 찾아보세요.</p></div>`;
    const anchor = $('[data-trace]');
    if (anchor) anchor.closest('.dbg-block').insertAdjacentHTML('afterend', html);
    else $('.dbg-out').insertAdjacentHTML('beforeend', html);
    markStep(2);
    $('.trace-box').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- C 점검 ---------- */
  function problemCard(item, i) {
    const L = item.ladder;
    return `<div class="dbg-block prob">
      <h4><span class="is-line">${L.line}번째 줄</span> ${esc(L.title)}</h4>
      ${L.compiler ? `<div class="cmp-box"><span class="pr-small">💬 진짜 C 컴파일러라면 이렇게 말할 거예요</span><pre class="tb"><span class="tb-line">${L.line}:</span> <span class="tb-last">${esc(L.compiler)}</span></pre></div>` : ''}
      ${L.compilerNote ? `<p class="pr-small">${L.compilerNote}</p>` : ''}
      <p class="pr-small">👉 오른쪽 <b>힌트 사다리 ${i + 1}</b>에서 한 칸씩 열어보세요.</p>
    </div>`;
  }
  function checkC() {
    const code = editor().value;
    const res = B.analyze(code, B.languages.c);
    const list = D.staticProblems(res).map(makeItem);
    const out = $('.dbg-out');
    ds.current = null;
    if (!list.length) {
      out.innerHTML = (ds.hadProblem ? solvedHtml(code) : '') +
        '<div class="dbg-block okbox">✅ 코드 점검에서 찾은 문제가 없어요. <span class="pr-small">C는 브라우저에서 실행하지 않았으니, 진짜 컴파일러로도 꼭 확인해 보세요.</span></div>';
      clearProblem();
      return;
    }
    const firstKey = ds.cList[0] && ds.cList[0].key;
    if (firstKey !== list[0].key) ds.steps = [false, false, false, false];
    ds.cList = list;
    ds.mode = 'check';
    noteProblem(code);
    out.innerHTML = `<div class="dbg-block"><b>🔍 점검 결과: 문제 ${list.length}개</b> <span class="pr-small">위에서부터 하나씩 고쳐 보세요. 한 줄의 실수가 아래 줄 에러를 만들기도 해요.</span></div>` +
      list.map((it, i) => problemCard(it, i)).join('');
    highlightLine(list[0].ladder.line, false);
    renderSteps();
  }

  /* ---------- 이벤트 ---------- */
  let editTimer = null;
  root.addEventListener('input', (e) => {
    if (e.target.classList.contains('dbg-code')) {
      fitEditor();
      clearTimeout(editTimer);
      editTimer = setTimeout(() => {
        editTimer = null;
        ds.selfEdit = true;
        App.setCode(editor().value);
        ds.selfEdit = false;
      }, 250);
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.target.classList.contains('dbg-code') && e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      const ed = e.target;
      ed.setRangeText('    ', ed.selectionStart, ed.selectionEnd, 'end');
      ed.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (e.target.classList.contains('dbg-code') && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    if (e.target.classList.contains('con-input')) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitInput(); }
      else if (e.key === 'Escape') { e.preventDefault(); stopRun(); }
    }
  });
  root.addEventListener('change', (e) => {
    if (!e.target.classList.contains('dbg-ex') || e.target.value === '') return;
    const ex = D.examples[ds.langId][Number(e.target.value)];
    e.target.dataset.last = e.target.value;
    e.target.value = '';
    ds.selfEdit = true;
    App.setCode(ex.code);
    ds.selfEdit = false;
    langBanner(); // 새 예제 기준으로 '다른 언어 같아요' 안내를 다시 판단해요
    editor().value = ex.code;
    fitEditor();
    if ($('.dbg-inputs')) { $('.dbg-inputs').value = ex.inputs || ''; $('.io-inputs').open = !!ex.inputs; }
    if ($('.dbg-expected')) { $('.dbg-expected').value = ex.expected || ''; $('.io-expected').open = !!ex.expected; }
    ds.fileName = 'buggy_' + (Number(e.target.dataset.last || 0) + 1) + (ds.langId === 'c' ? '.c' : '.py');
    resetPlay(false); // 다른 예제 → 새 판
    if ($('.file-tag')) $('.file-tag').textContent = ds.fileName;
    forgetProblem();
    $('.dbg-out').innerHTML = `<div class="dbg-block">🐞 <b>${esc(ex.title)}</b> 예제를 불러왔어요. ${ds.langId === 'c' ? '🔍 점검하기' : '▷ 실행해보기'}를 눌러보세요.</div>`;
    clearProblem();
  });
  function run() { if (ds.langId === 'c') checkC(); else runPython(); }
  root.addEventListener('click', (e) => {
    if (e.target.closest('.dbg-run')) { run(); return; }
    if (e.target.closest('button[data-send-input]')) { submitInput(); return; }
    if (e.target.closest('button[data-stop-run]')) { stopRun(); return; }
    if (e.target.closest('button[data-new-round]')) { if (!ds.running) runPython({ newRound: true }); return; }
    const nh = e.target.closest('[data-next-hint]');
    if (nh) { openHint(nh.dataset.nextHint); return; }
    const st = e.target.closest('[data-step]');
    if (st) { doStep(Number(st.dataset.step)); return; }
    if (e.target.closest('[data-trace]')) { startTrace(); return; }
    const sw = e.target.closest('[data-switch-lang]');
    if (sw) App.switchLanguage(sw.dataset.switchLang);
  });

  /* ---------- 앱과 연결 ---------- */
  function visible() { return App.getMode() === 'debug'; }
  function show() {
    const { lang } = App.get();
    if (!$('.dbg-layout') || ds.langId !== lang.id) {
      ds.current = null; ds.cList = []; ds.mode = null; forgetProblem();
      ds.steps = [false, false, false, false];
      resetPlay(false);
      shell();
      return;
    }
    const code = App.get().code;
    if (editor().value !== code) { editor().value = code; fitEditor(); }
    langBanner();
    renderSteps();
  }
  document.addEventListener('baekji:mode', (e) => {
    if (e.detail.mode === 'debug') { show(); return; }
    // 고치던 중에 다른 화면으로 가면, 아직 안 넘긴 수정도 바로 입력창(코드 읽기)에 맞춰요
    if (editTimer) {
      clearTimeout(editTimer);
      editTimer = null;
      ds.selfEdit = true;
      App.setCode(editor().value);
      ds.selfEdit = false;
    }
  });
  document.addEventListener('baekji:analyzed', () => {
    if (!visible() || ds.selfEdit) return;
    show();
  });

  window.BaekjiDebug = { show };
  if (visible()) show();
})();

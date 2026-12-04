/* ==========================================================
 * 백지탈출 — home-ui.js  (🏠 홈 대시보드)
 *
 * 히어로 → [이어하기] → 학습 흐름(기능 카드 4개) → 색 약속 · 내 기록(배지)
 * 기록은 progress.js(BaekjiProgress)가 모아 두고, 여기서는 보여주기만 해요.
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const App = window.BaekjiApp;
  const P = window.BaekjiProgress;
  const root = document.getElementById('homeView');
  if (!B || !App || !P || !root) return;
  const { esc, josa } = B.util;

  const MODE_LABEL = { read: '코드 읽기', practice: '필사 연습', debug: '힌트 디버깅', dict: '언어 사전' };
  const STAGE_NAME = ['', '따라 쓰기', '빈칸 채우기', '바꿔 쓰기', '혼자 쓰기'];

  /* ---------- 아이콘 (메뉴와 같은 모양) ---------- */
  const ICON = {
    read: '<svg viewBox="0 0 24 24"><path d="M3.5 5.5c2.6-1.3 5.3-1.3 8 0v14c-2.7-1.3-5.4-1.3-8 0z"/><path d="M20.5 5.5c-2.6-1.3-5.3-1.3-8 0v14c2.7-1.3 5.4-1.3 8 0z"/></svg>',
    practice: '<svg viewBox="0 0 24 24"><path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/><path d="M12.5 19.5h7"/></svg>',
    debug: '<svg viewBox="0 0 24 24"><rect x="7.5" y="7.5" width="9" height="12" rx="4.5"/><path d="M12 11v8.5M9.5 4.5l1.5 2.5M14.5 4.5L13 7M7.5 11.5H4M20 11.5h-3.5M7.5 15.5H5M19 15.5h-2.5"/></svg>',
    dict: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M9 6.5v11l9-5.5z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 7l5 5-5 5"/></svg>',
  };

  /* 학습 흐름 = 학습 도구 (예전의 '흐름 띠'와 '도구 카드 4개'를 하나로 합쳤어요) */
  const STEPS = [
    { mode: 'read', no: '01', name: '코드 읽기', desc: '단어마다 색으로, 외울 것과 내 마음대로인 것' },
    { mode: 'practice', no: '02', name: '필사 연습', desc: '따라 쓰기 → 빈칸 → 바꿔 쓰기 → 혼자 쓰기' },
    { mode: 'debug', no: '03', name: '힌트 디버깅', desc: '정답 대신, 전공자의 디버깅 순서대로 힌트' },
    { mode: 'dict', no: '04', name: '언어 사전', desc: '모르는 단어를 찾아보는 Python·C 사전' },
  ];
  const COLORS = [
    { cat: 'syntax', label: '문법', ex: 'for', desc: '언어가 정해 둔 단어예요. 철자 그대로 외워요.' },
    { cat: 'tool', label: '도구', ex: 'print', desc: '누군가 미리 만들어 둔 도구예요. 이름을 정확히 불러요.' },
    { cat: 'name', label: '내 이름', ex: 'number', desc: '내가 지은 이름이에요. 마음대로 바꿔도 돼요.' },
    { cat: 'value', label: '값', ex: '10', desc: '숫자·글자 같은 실제 내용물이에요.' },
    { cat: 'comment', label: '메모', ex: '# 설명', desc: '사람을 위한 설명이에요. 컴퓨터는 안 읽어요.' },
  ];

  /* ---------- 시각 → "5분 전" ---------- */
  function ago(at) {
    if (!at) return '';
    const s = Math.max(0, (Date.now() - at) / 1000);
    if (s < 60) return '방금 전';
    if (s < 3600) return `${Math.floor(s / 60)}분 전`;
    if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
    if (s < 172800) return '어제';
    if (s < 604800) return `${Math.floor(s / 86400)}일 전`;
    const d = new Date(at);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  const langLabel = (id) => {
    if (B.languages[id]) return B.languages[id].label;
    const d = B.dictionary && B.dictionary.langs && B.dictionary.langs.find((l) => l.id === id);
    return d ? d.label : id;
  };

  /* ---------- [이어하기] 카드 ---------- */
  function resumeInfo(last) {
    const mode = MODE_LABEL[last.mode];
    const lang = langLabel(last.lang);
    const name = last.mine
      ? `내 코드${last.snip ? ` <code class="rs-snip">${esc(last.snip)}</code>` : ''}`
      : esc(last.title || '코드');
    let title = `${name} · ${mode}`;
    let sub = '';
    let bar = null; // { n, text }
    if (last.mode === 'read') {
      sub = `${esc(lang)} 코드를 색으로 나눠 읽고 있었어요.`;
    } else if (last.mode === 'practice') {
      const n = last.stage || 1;
      if (!last.stageDone) {
        sub = `${n}단계 ${STAGE_NAME[n]}를 하고 있었어요.`;
      } else if (n < 4) {
        sub = `${n}단계 ${STAGE_NAME[n]}까지 끝냈어요. 다음은 ${n + 1}단계 ${STAGE_NAME[n + 1]}예요.`;
      } else {
        sub = '필사 4단계를 모두 끝냈어요! 🏆 다른 예제로도 도전해 보세요.';
      }
      bar = { n, text: `${n} / 4단계` };
    } else if (last.mode === 'debug') {
      sub = last.solved ? '버그를 고쳤어요! 🎉 다른 버그 예제도 도전해 볼까요?' : '버그를 찾아 고치는 중이었어요.';
    } else if (last.mode === 'dict') {
      if (last.word) {
        title = `<code class="rs-word">${esc(last.word)}</code> · ${mode}`;
        sub = `${esc(lang)} 사전에서 이 단어를 펼쳐봤어요.`;
      } else {
        title = mode;
        sub = `${esc(lang)} 사전을 둘러보고 있었어요.`;
      }
    }
    return { title, sub, bar };
  }

  function resumeHtml() {
    const last = P.last();
    if (!last || !MODE_LABEL[last.mode]) {
      const L = App.get().lang;
      const ex = (L.examples || [])[0];
      const exName = ex ? ex.title.replace(/^[①-⑳\d.\s]+/, '').trim() : '';
      return `<section class="card resume is-empty" aria-label="첫 학습 시작">
        <span class="rs-ic" aria-hidden="true">${ICON.play}</span>
        <div class="rs-text">
          <p class="rs-label">처음 오셨군요</p>
          <h3 class="rs-title">첫 탈출을 시작해볼까요?</h3>
          <p class="rs-sub">${ex ? `${esc(L.label)} 예제 ① 「${esc(exName)}」${josa(exName, '을/를')} 색으로 나눠 읽는 것부터 시작해요.` : '코드 읽기에서 코드를 붙여넣어 보세요.'}</p>
        </div>
        <button type="button" class="btn-coral rs-go" data-start>코드 읽기부터 시작 ${ICON.arrow}</button>
      </section>`;
    }
    const r = resumeInfo(last);
    return `<section class="card resume" aria-label="마지막 학습">
      <span class="rs-ic" aria-hidden="true">${ICON.play}</span>
      <div class="rs-text">
        <p class="rs-label">마지막 학습 <span class="rs-when">· ${esc(ago(last.at))}</span></p>
        <h3 class="rs-title">${r.title}</h3>
        <p class="rs-sub">${r.sub}</p>
      </div>
      ${r.bar ? `<div class="rs-progress"><span class="rs-bar" role="progressbar" aria-valuemin="0" aria-valuemax="4" aria-valuenow="${r.bar.n}" aria-label="필사 진행도"><i style="width:${(r.bar.n / 4) * 100}%"></i></span><span class="rs-count">${r.bar.text}</span></div>` : '<div class="rs-progress is-none"></div>'}
      <button type="button" class="btn-coral rs-go" data-resume>이어서 하기 ${ICON.arrow}</button>
    </section>`;
  }

  /* ---------- 내 기록 + 배지 ---------- */
  function recordHtml() {
    const s = P.stats();
    const badges = P.badges();
    const got = badges.filter((b) => b.at).length;
    const fmt = (at) => { const d = new Date(at); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
    return `<section class="card home-card record-card" aria-labelledby="hmRecTitle">
      <div class="hc-head"><p class="eyebrow">내 기록</p><h3 class="hc-title" id="hmRecTitle">한 줄씩 쌓이고 있어요</h3></div>
      <div class="rec-tiles">
        <div class="rec-tile"><b>${s.stages}</b><span>필사 완료 단계</span></div>
        <div class="rec-tile"><b>${s.self}</b><span>스스로 해결한 버그</span></div>
        <div class="rec-tile"><b>${s.words}</b><span>사전에서 펼쳐본 단어</span></div>
      </div>
      <div class="badge-head"><span>받은 배지</span><span class="bh-count">${got} / ${badges.length}</span></div>
      <ul class="badge-row">${badges.map((b) => {
        const tip = b.at ? `${b.got} (${fmt(b.at)})` : `받는 방법: ${b.how}`;
        return `<li class="badge-item ${b.at ? 'got' : 'locked'}" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(b.name)} — ${b.at ? '받았어요' : '아직 못 받았어요'}. ${esc(tip)}">
          <span class="bi-ic" aria-hidden="true">${b.icon}</span><span class="bi-name">${esc(b.name)}</span></li>`;
      }).join('')}</ul>
    </section>`;
  }

  function colorHtml() {
    return `<section class="card home-card color-card" aria-labelledby="hmColTitle">
      <div class="hc-head"><p class="eyebrow">색 약속</p><h3 class="hc-title" id="hmColTitle">이 앱의 색 약속</h3></div>
      <ul class="color-list">${COLORS.map((c) => `
        <li><span class="cl-chip c-${c.cat}"><i class="cl-sw sw-${c.cat}" aria-hidden="true"></i>${esc(c.label)}</span>
          <code class="chip c-${c.cat}">${esc(c.ex)}</code><span class="cl-desc">${esc(c.desc)}</span></li>`).join('')}
      </ul>
    </section>`;
  }

  /* ---------- 학습 흐름 (카드 4개 = 4개 기능으로 가는 길) ---------- */
  function flowHtml() {
    const lp = P.lastPractice ? P.lastPractice() : null;
    // 필사 진행 중(4단계를 다 끝내지 않은) 코드가 있으면 02 카드에 작게 표시
    const doing = lp && !(lp.stage === 4 && lp.stageDone);
    const progHtml = doing
      ? `<span class="fc-prog" title="${esc(lp.title)} 필사 ${lp.stage}단계${lp.stageDone ? '까지 끝냄' : ' 하는 중'}">
          <span class="fc-prog-name">${esc(lp.title)}</span><span class="fc-prog-bar" aria-hidden="true"><i style="width:${(lp.stage / 4) * 100}%"></i></span><b>${lp.stage}/4</b></span>`
      : '';
    return `<section class="home-flow" aria-labelledby="hmFlowTitle">
      <div class="sec-head">
        <div><p class="eyebrow">학습 흐름</p><h2 class="sec-title" id="hmFlowTitle">읽고 → 따라 쓰고 → 고치면서 배워요</h2></div>
        <p class="sec-aside">순서대로 해도 좋고, 필요한 것부터 골라도 돼요.</p>
      </div>
      <ol class="flow-grid">${STEPS.map((t, i) => `
        <li class="flow-cell">
          ${i ? `<span class="flow-arrow" aria-hidden="true">${ICON.arrow}</span>` : ''}
          <button type="button" class="card flow-card" data-go="${t.mode}">
            <span class="fc-top"><span class="fc-no">${t.no}</span><span class="fc-ic" aria-hidden="true">${ICON[t.mode]}</span></span>
            <span class="fc-body"><span class="fc-name">${esc(t.name)}</span><span class="fc-desc">${esc(t.desc)}</span>
              ${t.mode === 'practice' ? progHtml : ''}</span>
            <span class="fc-go" aria-hidden="true">${ICON.arrow}</span>
          </button>
        </li>`).join('')}
      </ol>
    </section>`;
  }

  /* ---------- 그리기 ---------- */
  function render() {
    root.innerHTML = `<div class="home-wrap">
      <div class="home-top">
        <section class="hero">
          <div class="hero-text">
            <p class="eyebrow">오늘도 한 줄씩</p>
            <h2 class="hero-title">안녕하세요!<br>오늘은 어떤 코드에서 탈출해볼까요?</h2>
            <p class="hero-sub">외울 것과 내 마음대로 지어도 되는 것을 색으로 구별해드려요.</p>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="ha-float">
              <div class="ha-card"><span class="ha-dots"><i></i><i></i><i></i></span>
                <span class="ha-line"></span><span class="ha-line"></span><span class="ha-line"></span></div>
              <span class="ha-chip ha-for chip c-syntax">for</span>
              <span class="ha-chip ha-ten chip c-value">10</span>
              <span class="ha-chip ha-num chip c-name">number</span>
            </div>
          </div>
        </section>
        ${resumeHtml()}
      </div>

      ${flowHtml()}

      <div class="home-bottom">
        ${colorHtml()}
        ${recordHtml()}
      </div>
    </div>`;
  }

  /* ---------- [이어서 하기] ---------- */
  function resume() {
    const last = P.last();
    if (!last) return;
    if (last.mode === 'dict') {
      App.setMode('dict');
      if (last.dictKey && window.BaekjiDict) window.BaekjiDict.open(last.dictKey);
      return;
    }
    if (last.mode === 'practice' && window.BaekjiPractice && window.BaekjiPractice.resume) {
      let stage = last.stage || 1;
      if (last.stageDone && stage < 4) stage += 1; // 끝낸 단계 다음부터
      window.BaekjiPractice.resume({ stage, range: last.range });
    }
    App.openWith(last.lang, last.code, last.mode);
  }

  /* ---------- 클릭 (버튼만 잡아요) ---------- */
  root.addEventListener('click', (e) => {
    const go = e.target.closest('button[data-go]');
    if (go) { App.setMode(go.dataset.go); return; }
    if (e.target.closest('button[data-resume]')) { resume(); return; }
    if (e.target.closest('button[data-start]')) {
      const L = App.get().lang;
      const ex = (L.examples || [])[0];
      if (ex) App.loadCode(L.id, ex.code, ex.title); else App.setMode('read');
    }
  });

  const visible = () => App.getMode() === 'home';
  document.addEventListener('baekji:mode', (e) => { if (e.detail && e.detail.mode === 'home') render(); });
  // 홈에서 위쪽 언어를 바꾸면 '첫 탈출' 안내 예제도 그 언어로
  document.addEventListener('baekji:analyzed', () => { if (visible()) render(); });

  window.BaekjiHome = { render };
  if (visible()) render();
})();

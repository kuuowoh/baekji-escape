/* ==========================================================
 * 백지탈출 — dict-ui.js
 * 📚 언어 사전 화면 — 종이책 사전처럼 "단어 → 뜻"
 *  - 언어 탭: Python / C / C++ / C# (언어마다 사전이 따로)
 *      위쪽 언어 토글이 Python·C 면 그 언어로 열려요. C++·C# 은 사전에서만 골라요(확장 예정).
 *  - 검색: 단어(int, printf)든 한글 뜻(정수, 출력, 반복)이든
 *  - 분류: 전체 / 🟦 문법 / 🟪 미리 만들어진 도구 / 기호
 *  - 색인: A~Z + 기호 — 누르면 그 자리로. 단어가 없는 글자는 흐리게
 *  - 목록: 알파벳 순. 처음엔 단어 + 한 줄 뜻, 누르면 펼쳐져요
 *      뜻 · 비유 · 모양(🟨 내 이름 자리 / 🟩 값 자리) · 예 · 주의 · 다른 언어로는 · 관련 단어 · [📖 예제 코드 읽어보기]
 *
 * 데이터: languages/dictionary.js (공통) + languages/dict-*.js (언어별)
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const D = B && B.dictionary;
  const App = window.BaekjiApp;
  const root = document.getElementById('dictView');
  if (!B || !D || !App || !root) return;
  const { esc } = B.util;

  const KIND = {
    syntax: { label: '문법', icon: '🟦', cls: 'k-syntax' },
    tool: { label: '미리 만들어진 도구', icon: '🟪', cls: 'k-tool' },
    symbol: { label: '기호', icon: '⬛', cls: 'k-symbol' },
  };
  const SLOT = {
    N: { cls: 'slot-n', legend: '🟨 내가 지어도 되는 자리' },
    V: { cls: 'slot-v', legend: '🟩 값 자리' },
    T: { cls: 'slot-t', legend: '🟪 도구·종류 자리 (정해진 단어 중에서 골라요)' },
  };
  const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const st = {
    lang: null,       // 지금 펼친 사전 언어
    q: '',
    kind: 'all',
    open: new Set(),  // 펼친 항목 key
    auto: null,       // 검색 결과가 하나라서 저절로 펼친 항목 (검색을 바꾸면 다시 접어요)
    from: null,       // 코드 읽기 카드에서 넘어온 항목 { key, word } → 그 항목 안에 '돌아가기'를 보여줘요
    built: false,
  };

  const dictOf = (id) => D.dicts[id];
  const labelOf = (id) => (D.langs.find((l) => l.id === id) || { label: id }).label;
  const isPreview = (id) => !B.languages[id];
  const domId = (key) => 'dw-' + key.replace(/[^a-z0-9]/gi, '_');

  /* ---------- 코드 색 구분 (1단계 엔진, 눌러지지는 않게) ---------- */
  const hlCache = new Map();
  function highlight(code, langId) {
    const L = B.languages[langId];
    if (!L) return esc(code);
    const key = langId + '\u0000' + code;
    if (hlCache.has(key)) return hlCache.get(key);
    let html;
    try {
      html = B.analyze(code, L).tokens.map((t) => {
        if (t.type === 'ws' || t.type === 'nl' || !t.cat || t.cat === 'op') return esc(t.text);
        return `<span class="dtok c-${t.cat}">${esc(t.text)}</span>`;
      }).join('');
    } catch (e) {
      html = esc(code);
    }
    hlCache.set(key, html);
    return html;
  }

  /* ---------- 정렬·검색 ---------- */
  function sorted(entries) {
    const sec = (e) => { const i = D.indexOf(e); return i === '기호' ? 99 : LETTERS.indexOf(i); };
    return entries.slice().sort((a, b) => {
      const s = sec(a) - sec(b);
      if (s) return s;
      if (a.kind === 'symbol' && b.kind === 'symbol') return 0; // 기호는 데이터 순서 그대로
      return D.sortKey(a).localeCompare(D.sortKey(b)) || a.word.localeCompare(b.word);
    });
  }
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  /** 검색 점수 (0이면 안 맞음) */
  function score(e, q) {
    const qn = norm(q);
    if (!qn) return 1;
    const words = [e.word].concat(e.match || []).map(norm);
    let s = 0;
    if (words.includes(qn)) s = Math.max(s, 100);
    if (words.some((w) => w.startsWith(qn))) s = Math.max(s, 60);
    if (words.some((w) => w.includes(qn))) s = Math.max(s, 40);
    const al = (e.aliases || []).map(norm);
    if (al.includes(qn)) s = Math.max(s, 70);
    // 별칭 일부만 맞을 때: 두 글자 검색어는 띄어쓰기 단위로 딱 맞아야 해요 ('메모'가 '메모리'에 걸리지 않게)
    const alWords = (e.aliases || []).flatMap((a) => String(a).toLowerCase().split(/\s+/));
    const partial = qn.length >= 3 ? al.some((a) => a.includes(qn)) : alWords.includes(qn) || al.some((a) => a.startsWith(qn) && !/[가-힣]/.test(qn));
    if (partial || (qn.length >= 2 && al.some((a) => a.length >= 2 && qn.includes(a)))) s = Math.max(s, 35);
    // 분류 이름: 딱 맞으면(자료형·반복) 강하게, 일부만 맞으면(메모 ⊂ 메모리) 약하게
    const groups = norm(e.group).split('·');
    if (qn.length >= 2 && (groups.includes(qn) || norm(e.group) === qn)) s = Math.max(s, 40);
    else if (qn.length >= 2 && norm(e.group).includes(qn)) s = Math.max(s, 20);
    if (qn.length >= 2 && /[가-힣]/.test(qn) && norm(D.info(e).mean + ' ' + (e.analogy || '')).includes(qn)) s = Math.max(s, 10);
    return s;
  }
  function filtered() {
    const d = dictOf(st.lang);
    if (!d) return [];
    const byKind = d.entries.filter((e) => st.kind === 'all' || e.kind === st.kind);
    if (!st.q.trim()) return sorted(byKind);
    const scored = byKind.map((e) => ({ e, s: score(e, st.q) })).filter((x) => x.s > 0);
    // 단어·별칭으로 잘 맞는 게 있으면, 설명 속에 우연히 들어간 것(예: '메모' → '메모리')은 빼요
    const best = scored.reduce((m, x) => Math.max(m, x.s), 0);
    return scored
      .filter((x) => best < 35 || x.s > 20)
      .sort((a, b) => b.s - a.s || D.sortKey(a.e).localeCompare(D.sortKey(b.e)))
      .map((x) => x.e);
  }

  /* ---------- 화면 뼈대 ---------- */
  function shell() {
    root.innerHTML = `
      <div class="dict-wrap">
        <div class="page-head">
          <div><p class="eyebrow">언어 사전</p><h2 class="page-title">모르는 단어를 내 말로 이해해요</h2>
            <p class="page-sub">어려운 설명 대신, 모양과 비유로 기억해보세요. 코드를 읽다가 모르는 단어가 나오면 찾아보세요.</p></div>
        </div>
        <div class="dl-tabs" role="tablist" aria-label="사전 언어"></div>
        <p class="dl-note" hidden></p>
        <label class="dict-search">
          <svg class="ds-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
          <input type="search" class="dict-q" placeholder="단어나 뜻으로 찾아보세요: int, 출력, 반복" aria-label="사전 검색" autocomplete="off" spellcheck="false">
          <kbd class="ds-key" title="/ 를 누르면 검색창으로 가요">/</kbd>
        </label>
        <div class="dict-bar">
          <div class="dict-chips" role="group" aria-label="분류"></div>
          <nav class="dl-index" aria-label="색인"></nav>
        </div>
        <p class="dict-count pr-small" role="status" aria-live="polite"></p>
        <div class="dl-list"></div>
      </div>`;
    st.built = true;
  }
  const $ = (s) => root.querySelector(s);

  function renderTabs() {
    $('.dl-tabs').innerHTML = D.langs.filter((l) => dictOf(l.id)).map((l) => {
      const n = dictOf(l.id).entries.length;
      const pv = isPreview(l.id);
      return `<button type="button" role="tab" class="dl-tab${pv ? ' preview' : ''}" data-lang="${esc(l.id)}" aria-selected="${st.lang === l.id}" title="${esc(l.label)} 사전 ${n}개 단어${pv ? ' (확장 예정)' : ''}">
        ${esc(l.label)} <small class="dl-n">${n}</small>${pv ? '<span class="dl-soon">준비 중</span>' : ''}</button>`;
    }).join('');
    const note = $('.dl-note');
    const d = dictOf(st.lang);
    note.hidden = !(d && d.note);
    note.textContent = d && d.note ? '🚧 ' + d.note : '';
  }

  function renderChips() {
    const d = dictOf(st.lang);
    const count = (k) => (d ? d.entries.filter((e) => k === 'all' || e.kind === k).length : 0);
    const chips = [{ id: 'all', label: '전체' }].concat(Object.keys(KIND).map((k) => ({ id: k, label: k === 'tool' ? '도구' : KIND[k].label })));
    $('.dict-chips').innerHTML = chips.map((c) => `<button type="button" class="dict-chip" data-kind="${c.id}" aria-pressed="${st.kind === c.id}">${esc(c.label)} <small>${count(c.id)}</small></button>`).join('');
  }

  function renderIndex() {
    const d = dictOf(st.lang);
    const list = d ? d.entries.filter((e) => st.kind === 'all' || e.kind === st.kind) : [];
    const have = new Set(list.map((e) => D.indexOf(e)));
    const syms = sorted(list.filter((e) => D.indexOf(e) === '기호'));
    $('.dl-index').innerHTML = `
      <div class="dl-az">${LETTERS.map((ch) => `<button type="button" class="dl-ix" data-ix="${ch}"${have.has(ch) ? '' : ' disabled aria-disabled="true"'}>${ch}</button>`).join('')}</div>
      <div class="dl-sym"><span class="dl-sym-label">기호</span>${syms.length
        ? syms.map((e) => `<button type="button" class="dl-ix sym" data-jump="${esc(e.key)}" title="${esc(D.shortOf(e))}">${esc(e.word)}</button>`).join('')
        : '<span class="pr-small">이 분류에는 기호가 없어요</span>'}</div>`;
  }

  /* ---------- 항목 ---------- */
  function rowHtml(e) {
    const k = KIND[e.kind];
    const open = st.open.has(e.key);
    return `<li class="dl-item${open ? ' open' : ''}" id="${domId(e.key)}" data-key="${esc(e.key)}">
      <button type="button" class="dl-row" data-toggle="${esc(e.key)}" aria-expanded="${open}">
        <code class="dl-word ${k.cls}">${esc(e.word)}</code>
        <span class="dl-short">${esc(D.shortOf(e))}</span>
        <span class="dl-group">${esc(e.group || '')}</span>
        <span class="dl-kind ${k.cls}">${esc(k.label === '미리 만들어진 도구' ? '도구' : k.label)}</span>
        <svg class="dl-caret" viewBox="0 0 24 24" aria-hidden="true"><path d="${open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>
      </button>
      ${open ? bodyHtml(e) : ''}
    </li>`;
  }

  function shapeHtml(shape) {
    const parts = D.shapeParts(shape);
    const used = new Set();
    const html = parts.map((p) => {
      if (p.t === 'text') return esc(p.s);
      used.add(p.t);
      return `<span class="slot ${SLOT[p.t].cls}">${esc(p.s)}</span>`;
    }).join('');
    const legend = ['N', 'V', 'T'].filter((t) => used.has(t)).map((t) => SLOT[t].legend).join(' · ');
    return `<pre class="dl-shape">${html}</pre>${legend ? `<p class="dl-legend">${legend}</p>` : ''}`;
  }

  /** 관련 단어 → 같은 사전 안의 항목 */
  function findWord(langId, w) {
    const d = dictOf(langId);
    if (!d) return null;
    return d.entries.find((e) => e.word === w) || d.entries.find((e) => (e.match || []).includes(w)) || null;
  }

  function bodyHtml(e) {
    const inf = D.info(e);
    const engine = !isPreview(e.lang);
    const card = (cls, label, html) => `<div class="dl-card ${cls}"><p class="dl-card-label">${label}</p>${html}</div>`;
    const cards = [];
    cards.push(card('c-mean', '뜻', `${inf.badge ? `<span class="badge">${esc(inf.badge)}</span> ` : ''}<p>${esc(inf.mean)}</p>`));
    if (inf.analogy) cards.push(card('c-analogy', '쉬운 비유', `<p>${esc(inf.analogy)}</p>`));
    if (e.shape) cards.push(card('c-shape', '이렇게 생겼어요', shapeHtml(e.shape)));
    if (e.example) {
      const read = engine
        ? `<button type="button" class="dl-read" data-read="${esc(e.key)}"><span aria-hidden="true">📖</span> 예제 코드 읽어보기</button>`
        : '<span class="pr-small">미리보기 — 색 구분·읽어보기는 아직 안 돼요</span>';
      cards.push(card('c-example', '예제', `<pre class="dict-code${engine ? '' : ' plain'}" tabindex="0"><code>${engine ? highlight(e.example, e.lang) : esc(e.example)}</code></pre><div class="dl-actions">${read}</div>`));
    }
    if (e.caution) cards.push(card('c-caution', '주의', `<p>⚠️ ${esc(e.caution)}</p>`));
    const others = D.othersOf(e);
    if (others.length) {
      cards.push(card('c-others', '다른 언어로는', `<ul class="dl-others">${others.map((o) => {
        const txt = `<b>${esc(o.label)}</b> <code>${esc(o.text)}</code>`;
        return `<li>${o.target ? `<button type="button" class="dl-link" data-jump="${esc(o.target)}" title="${esc(o.label)} 사전에서 보기">${txt} <span aria-hidden="true">→</span></button>` : `<span class="dl-other">${txt}</span>`}</li>`;
      }).join('')}</ul>`));
    }
    if (e.related && e.related.length) {
      cards.push(card('c-related', '관련 단어', `<div class="dl-rel">${e.related.map((w) => {
        const t = findWord(e.lang, w);
        return t ? `<button type="button" class="dl-link" data-jump="${esc(t.key)}"><code>${esc(w)}</code></button>` : `<code class="dl-plain">${esc(w)}</code>`;
      }).join(' ')}</div>`));
    }
    const back = st.from && st.from.key === e.key
      ? `<p class="dl-from">↩️ 코드 읽기에서 누른 <code>${esc(st.from.word || e.word)}</code>의 사전 항목이에요. <button type="button" class="linkish" data-back>📖 코드 읽기로 돌아가기</button></p>`
      : '';
    return `<div class="dl-body">${back}<div class="dl-cards">${cards.join('')}</div></div>`;
  }

  function renderList() {
    if (st.auto) { st.open.delete(st.auto); st.auto = null; }
    $('.dl-list').style.paddingBottom = ''; // 색인 이동 때 덧댄 빈 공간은 다시 그릴 때 없애요
    const list = filtered();
    const searching = !!st.q.trim();
    const d = dictOf(st.lang);
    const total = d ? d.entries.length : 0;
    $('.dict-count').textContent = searching
      ? `'${st.q.trim()}' 검색 결과 ${list.length}개`
      : `${labelOf(st.lang)} 사전 · ${list.length}${list.length !== total ? ` / ${total}` : ''}개 단어`;
    if (!list.length) {
      $('.dl-list').innerHTML = `<div class="dict-empty"><p>${searching ? `<b>'${esc(st.q.trim())}'</b>에 맞는 단어가 없어요.` : '이 분류에는 단어가 없어요.'}</p>
        <p class="pr-small">다른 말로 찾아보세요. 예) ${st.lang === 'c' ? 'int · printf · 출력 · 반복 · ;' : 'print · for · 출력 · 반복 · :'}${st.kind !== 'all' ? ' · 또는 분류를 [전체]로 바꿔 보세요' : ''}</p></div>`;
      return;
    }
    if (searching) {
      // 검색 중: 잘 맞는 순서로, 결과가 하나면 바로 펼쳐요
      if (list.length === 1 && !st.open.has(list[0].key)) { st.open.add(list[0].key); st.auto = list[0].key; }
      $('.dl-list').innerHTML = `<ul class="dl-ul">${list.map(rowHtml).join('')}</ul>`;
      return;
    }
    // 평소: 책 사전처럼 글자별로
    const groups = new Map();
    list.forEach((e) => {
      const ix = D.indexOf(e);
      if (!groups.has(ix)) groups.set(ix, []);
      groups.get(ix).push(e);
    });
    $('.dl-list').innerHTML = [...groups.entries()].map(([ix, es]) => `
      <section class="dl-sec" id="dl-sec-${ix === '기호' ? 'sym' : ix}">
        <h3 class="dl-letter"><span>${esc(ix)}</span><small>${es.length}개</small></h3>
        <ul class="dl-ul">${es.map(rowHtml).join('')}</ul>
      </section>`).join('');
  }

  function render() {
    if (!st.built) shell();
    if (!st.lang || !dictOf(st.lang)) st.lang = defaultLang();
    renderTabs();
    renderChips();
    renderIndex();
    const qi = $('.dict-q');
    if (qi.value !== st.q) qi.value = st.q;
    renderList();
  }
  function defaultLang() {
    const app = App.get().lang.id;
    return dictOf(app) ? app : D.langs.find((l) => dictOf(l.id)).id;
  }

  /** 항목 하나만 다시 그리기 (펼치기/접기) */
  function rerenderItem(key) {
    const old = root.querySelector('#' + domId(key));
    const e = dictOf(key.split(':')[0]) && dictOf(key.split(':')[0]).byKey.get(key);
    if (!old || !e) return null;
    const tmp = document.createElement('div');
    tmp.innerHTML = rowHtml(e);
    const el = tmp.firstElementChild;
    old.replaceWith(el);
    return el;
  }

  /* ---------- 스크롤: 대상의 윗변을 화면 위(머리줄 바로 아래)에 맞춰요 ---------- */
  /** 지금 실제로 스크롤되는 상자 (데스크톱: 사전 화면 / 휴대폰: 페이지 전체) */
  function scroller() {
    const cs = getComputedStyle(root);
    if (/(auto|scroll)/.test(cs.overflowY) && root.scrollHeight > root.clientHeight + 1) return root;
    return document.scrollingElement || document.documentElement;
  }
  /**
   * el 의 윗변이 보이는 영역 맨 위 + 8px 에 오게 스크롤해요.
   * 목록 끝쪽 글자(W, Y …)는 아래 내용이 모자라서 위까지 못 올라가니, 목록 아래에 빈 공간을 그만큼만 덧대요.
   */
  function scrollToTop(el, smooth) {
    if (!el) return;
    const sc = scroller();
    const isPage = sc === document.scrollingElement || sc === document.documentElement;
    // 휴대폰: 위에 붙은 머리줄과 아래 탭 막대만큼 빼고 계산해요
    const bar = document.querySelector('.topbar');
    const nav = document.querySelector('.mode-tabs');
    const barB = isPage && bar && getComputedStyle(bar).position === 'sticky' ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    const navH = isPage && nav && getComputedStyle(nav).position === 'fixed' ? nav.getBoundingClientRect().height : 0;
    const viewTop = isPage ? barB : sc.getBoundingClientRect().top;
    const viewH = isPage ? window.innerHeight - barB - navH : sc.clientHeight;
    const list = $('.dl-list');
    list.style.paddingBottom = '';
    const below = list.getBoundingClientRect().bottom - el.getBoundingClientRect().top; // 대상부터 목록 끝까지 높이
    const lack = viewH - 8 - below;
    if (lack > 0) list.style.paddingBottom = Math.ceil(lack) + 'px';
    const top = sc.scrollTop + (el.getBoundingClientRect().top - viewTop) - 8;
    sc.scrollTo({ top: Math.max(0, top), behavior: smooth === false ? 'auto' : 'smooth' });
  }

  function flash(el) {
    if (!el) return;
    requestAnimationFrame(() => {
      scrollToTop(el);
      el.classList.remove('dict-flash');
      void el.offsetWidth;
      el.classList.add('dict-flash');
    });
  }

  /** 다른 항목으로 가기 (언어가 달라도) — 펼친 상태로 */
  function goTo(key, opts) {
    const langId = key.split(':')[0];
    const d = dictOf(langId);
    const e = d && d.byKey.get(key);
    if (!e) return;
    const changedLang = st.lang !== langId;
    st.lang = langId;
    // 검색·분류 때문에 안 보이면 풀어 줘요
    if (st.q.trim() || (st.kind !== 'all' && st.kind !== e.kind) || changedLang) {
      st.q = '';
      if (st.kind !== 'all' && st.kind !== e.kind) st.kind = 'all';
    }
    if (st.auto === key) st.auto = null;
    st.open.add(key);
    if (!opts || !opts.fromRead) st.from = null;
    render();
    flash(root.querySelector('#' + domId(key)));
    noteOpen(e);
  }

  /** 펼쳐본 단어를 알려요 (홈의 '내 기록'·이어하기용). 검색 결과가 하나라 저절로 펼친 건 세지 않아요. */
  function noteOpen(e) {
    if (!e) return;
    document.dispatchEvent(new CustomEvent('baekji:dict-open', { detail: { key: e.key, word: e.word, lang: e.lang || e.key.split(':')[0] } }));
  }

  /* ---------- 이벤트 ---------- */
  let qTimer = null;
  root.addEventListener('input', (ev) => {
    if (!ev.target.classList.contains('dict-q')) return;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      st.q = ev.target.value;
      renderList();
    }, 120);
  });
  // '/' 를 누르면 사전 검색창으로 (입력 중일 땐 제외)
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || !visible() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    ev.preventDefault();
    const q = $('.dict-q');
    if (q) q.focus();
  });
  root.addEventListener('keydown', (ev) => {
    if (ev.target.classList.contains('dict-q') && ev.key === 'Escape' && ev.target.value) {
      ev.preventDefault();
      ev.target.value = '';
      st.q = '';
      renderList();
    }
  });
  root.addEventListener('click', (ev) => {
    const tab = ev.target.closest('.dl-tab');
    if (tab) {
      st.lang = tab.dataset.lang;
      st.q = '';
      render();
      return;
    }
    const chip = ev.target.closest('.dict-chip');
    if (chip) {
      st.kind = chip.dataset.kind;
      renderChips();
      renderIndex();
      renderList();
      return;
    }
    const ix = ev.target.closest('[data-ix]');
    if (ix && !ix.disabled) {
      if (st.q.trim()) { st.q = ''; $('.dict-q').value = ''; renderList(); }
      scrollToTop(root.querySelector('#dl-sec-' + ix.dataset.ix));
      return;
    }
    const jump = ev.target.closest('[data-jump]');
    if (jump) { goTo(jump.dataset.jump); return; }
    const tg = ev.target.closest('[data-toggle]');
    if (tg) {
      const key = tg.dataset.toggle;
      if (st.auto === key) st.auto = null; // 직접 눌렀으면 이제 사용자가 연 항목
      if (st.open.has(key)) st.open.delete(key);
      else { st.open.add(key); noteOpen(dictOf(key.split(':')[0]).byKey.get(key)); }
      const el = rerenderItem(key);
      if (el) el.querySelector('.dl-row').focus();
      return;
    }
    const rd = ev.target.closest('[data-read]');
    if (rd) {
      const key = rd.dataset.read;
      const e = dictOf(key.split(':')[0]).byKey.get(key);
      const code = D.fullCode(e);
      if (code) App.loadCode(e.lang, code, e.word);
      return;
    }
    if (ev.target.closest('[data-back]')) App.setMode('read');
  });

  function visible() { return App.getMode() === 'dict'; }
  // 사전 탭에 들어올 때마다 위쪽 언어(Python·C)로 열어요
  document.addEventListener('baekji:mode', () => {
    if (!visible()) return;
    st.lang = defaultLang();
    render();
  });
  // 사전을 보는 중에 위쪽 언어를 바꾸면 따라가요 (코드를 칠 때마다 다시 그리진 않아요)
  let lastApp = null;
  document.addEventListener('baekji:analyzed', () => {
    const app = App.get().lang.id;
    if (visible() && lastApp && app !== lastApp && dictOf(app)) { st.lang = app; st.q = ''; render(); }
    lastApp = app;
  });
  // 코드 읽기 카드의 [📚 사전에서 보기]
  document.addEventListener('baekji:dict-focus', (ev) => {
    const { key, word } = ev.detail || {};
    if (!key) return;
    // 코드 읽기에서 넘어올 때는 전에 펼쳐 둔 항목은 접고 그 단어만 펼쳐요
    st.open.clear();
    st.auto = null;
    st.from = { key, word };
    goTo(key, { fromRead: true });
  });

  /** 홈 [이어서 하기]: 그 단어 하나만 펼쳐서 보여줘요 */
  window.BaekjiDict = {
    open: (key) => { st.open.clear(); st.auto = null; st.from = null; goTo(key); },
  };

  if (visible()) { st.lang = defaultLang(); render(); }
})();

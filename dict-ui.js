/* ==========================================================
 * 백지탈출 — dict-ui.js
 * 📚 언어 사전(라이트 버전) 화면
 *  - 검색: 한글이든 코드든 (예: 출력, print, printf, 반복, for)
 *  - 분류 칩: 전체 / 기본 / 입출력 / 조건·반복 / 함수 / 묶음
 *  - 항목 카드: 비유 한 줄 + 언어별 코드 나란히 + 차이 포인트 + [📖 이 코드 읽어보기]
 *  - 지금 고른 언어(Python 또는 C) 칸을 맨 앞에 두고 강조
 *  - 하이라이트 엔진이 있는 언어(Python·C)는 1단계와 같은 색 구분, 없는 언어(C++·C#)는 '미리보기'
 *
 * 데이터는 languages/dictionary.js 에 있어요.
 * ========================================================== */
(function () {
  'use strict';
  const B = window.Baekji;
  const D = B && B.dictionary;
  const App = window.BaekjiApp;
  const root = document.getElementById('dictView');
  if (!B || !D || !App || !root) return;
  const { esc, josa } = B.util;

  const st = { q: '', cat: 'all', built: false, langId: null };

  /* ---------- 코드 색 구분 (1단계 엔진 그대로, 눌러지지는 않게) ---------- */
  const hlCache = new Map();
  function highlight(code, langId) {
    const L = B.languages[langId];
    if (!L) return esc(code);
    const key = langId + '\u0000' + code;
    if (hlCache.has(key)) return hlCache.get(key);
    let html;
    try {
      const r = B.analyze(code, L);
      html = r.tokens.map((t) => {
        if (t.type === 'ws' || t.type === 'nl' || !t.cat || t.cat === 'op') return esc(t.text);
        return `<span class="dtok c-${t.cat}">${esc(t.text)}</span>`;
      }).join('');
    } catch (e) {
      html = esc(code);
    }
    hlCache.set(key, html);
    return html;
  }

  /* ---------- 검색 ---------- */
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  const hasHangul = (s) => /[가-힣]/.test(s);
  function codeText(item) {
    return D.langs.map((l) => { const c = D.cell(item, l.id); return c ? c.code + '\n' + c.note : ''; }).join('\n');
  }
  /** 강한 일치(검색어·이름) 점수와 약한 일치(코드·설명) 점수 */
  function score(item, q) {
    const qn = norm(q);
    const raw = q.trim().toLowerCase();
    let strong = 0;
    let weak = 0;
    for (const kw of item.keywords) {
      const k = norm(kw);
      if (k === qn) strong = Math.max(strong, 10);
      else if ((hasHangul(qn) || qn.length >= 4) && k.startsWith(qn)) strong = Math.max(strong, 6);
      else if (qn.length >= 2 && hasHangul(qn) && k.includes(qn)) strong = Math.max(strong, 5);
    }
    if (norm(item.name).includes(qn)) strong = Math.max(strong, hasHangul(qn) || qn.length >= 2 ? 8 : 0);
    const code = codeText(item).toLowerCase();
    const words = new Set(code.split(/[^a-z0-9_]+/).filter(Boolean));
    if (words.has(raw)) weak = Math.max(weak, 4);
    else if (/[^a-z0-9_가-힣\s]/.test(raw) && code.includes(raw)) weak = Math.max(weak, 4);
    if (qn.length >= 2 && (norm(item.analogy).includes(qn) || norm(item.diff.join(' ')).includes(qn))) weak = Math.max(weak, 2);
    return { strong, weak };
  }
  function visibleItems() {
    let list = D.items.filter((it) => st.cat === 'all' || it.cat === st.cat);
    const q = st.q.trim();
    if (!q) return list;
    const scored = list.map((it, i) => ({ it, i, s: score(it, q) }));
    const anyStrong = scored.some((x) => x.s.strong > 0);
    list = scored
      .filter((x) => (anyStrong ? x.s.strong > 0 : x.s.weak > 0))
      .sort((a, b) => (anyStrong ? b.s.strong - a.s.strong : b.s.weak - a.s.weak) || a.i - b.i)
      .map((x) => x.it);
    return list;
  }

  /* ---------- 화면 뼈대 ---------- */
  function shell() {
    root.innerHTML = `
      <section class="panel dict-panel">
        <div class="pr-head">
          <h2>📚 언어 사전 <span class="pr-lang">라이트</span></h2>
          <span class="pr-small dict-sub">같은 기능, 다른 언어</span>
        </div>
        <p class="pr-intro">print · printf · cout · Console.WriteLine, 이름은 달라도 <b>모두 같은 일(화면에 출력)</b>을 해요.
          한 언어를 배웠다면, 다음 언어는 <b>같은 기능의 다른 철자</b>를 익히면 돼요. 지금 고른 언어 칸이 맨 앞에 나와요.</p>
        <div class="dict-tools">
          <label class="dict-search"><span aria-hidden="true">🔎</span>
            <input type="search" class="dict-q" placeholder="한글이나 코드로 찾아보세요 (예: 출력, printf, 반복, for)" aria-label="언어 사전 검색" autocomplete="off" spellcheck="false"></label>
          <div class="dict-chips" role="group" aria-label="분류"></div>
        </div>
        <p class="dict-count pr-small" role="status" aria-live="polite"></p>
        <div class="dict-focus" hidden></div>
        <div class="dict-list"></div>
      </section>`;
    st.built = true;
  }
  const $ = (s) => root.querySelector(s);

  function renderChips() {
    const all = [{ id: 'all', label: '전체' }].concat(D.cats);
    $('.dict-chips').innerHTML = all.map((c) => {
      const n = c.id === 'all' ? D.items.length : D.items.filter((it) => it.cat === c.id).length;
      return `<button type="button" class="dict-chip" data-cat="${c.id}" aria-pressed="${st.cat === c.id}">${esc(c.label)} <small>${n}</small></button>`;
    }).join('');
  }

  function cellOrder() {
    const cur = App.get().lang.id;
    const ids = D.langs.map((l) => l.id);
    return [cur].concat(ids.filter((id) => id !== cur)).filter((id) => ids.includes(id));
  }

  function cardHtml(item, order) {
    const cur = App.get().lang.id;
    const catLabel = (D.cats.find((c) => c.id === item.cat) || {}).label || '';
    const cells = order.map((id) => {
      const meta = D.langs.find((l) => l.id === id);
      const c = D.cell(item, id);
      const engine = !!B.languages[id];
      const preview = !engine; // 하이라이트 엔진이 없는 언어 = 확장 예정 미리보기
      const isCur = id === cur;
      const code = c && c.code ? `<pre class="dict-code${engine ? '' : ' plain'}"><code>${engine ? highlight(c.code, id) : esc(c.code)}</code></pre>` : '';
      const note = c && c.note ? `<p class="dc-note">💬 ${esc(c.note)}</p>` : '';
      const empty = !c ? '<p class="dc-note">이 언어 칸은 아직 준비 중이에요.</p>' : '';
      const read = engine && c && c.code
        ? `<button type="button" class="${isCur ? 'btn-primary' : 'btn-ghost'} dc-read" data-read="${esc(item.id)}" data-lang="${esc(id)}">📖 이 코드 읽어보기</button>`
        : '';
      return `<div class="dict-cell${isCur ? ' cur' : ''}${preview ? ' preview' : ''}">
        <div class="dc-head"><b>${esc(meta.label)}</b>${isCur ? '<span class="dc-now">지금 언어</span>' : ''}${preview ? '<span class="dc-preview">미리보기 · 확장 예정</span>' : ''}</div>
        ${code}${note}${empty}
        ${read ? `<div class="dc-actions">${read}</div>` : ''}
      </div>`;
    }).join('');
    return `<article class="dict-card" id="dict-${esc(item.id)}" data-id="${esc(item.id)}">
      <header class="dict-card-head">
        <h3><span class="dict-icon" aria-hidden="true">${esc(item.icon)}</span> ${esc(item.name)}</h3>
        <span class="dict-cat">${esc(catLabel)}</span>
      </header>
      <p class="dict-analogy">${esc(item.analogy)}</p>
      <div class="dict-cells">${cells}</div>
      <div class="dict-diff"><b>🔍 차이 포인트</b><ul>${item.diff.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>
    </article>`;
  }

  function renderList() {
    const list = visibleItems();
    const order = cellOrder();
    const q = st.q.trim();
    $('.dict-count').textContent = q || st.cat !== 'all'
      ? `${D.items.length}개 중 ${list.length}개${q ? ` · '${q}' 검색` : ''}`
      : `모두 ${D.items.length}개 항목`;
    $('.dict-list').innerHTML = list.length
      ? list.map((it) => cardHtml(it, order)).join('')
      : `<div class="dict-empty"><p><b>'${esc(q)}'</b>에 맞는 항목이 없어요.</p>
          <p class="pr-small">다른 말로 찾아보세요. 예) 출력 · 입력 · 반복 · if · 함수 · 길이${st.cat !== 'all' ? ' · 또는 분류를 [전체]로 바꿔 보세요' : ''}</p></div>`;
  }

  function render() {
    if (!st.built) shell();
    st.langId = App.get().lang.id;
    renderChips();
    const qi = $('.dict-q');
    if (qi.value !== st.q) qi.value = st.q;
    renderList();
  }

  /* ---------- 코드 읽기 카드에서 [📚 다른 언어로는?]로 왔을 때 ---------- */
  function focusItem(id, word) {
    const item = D.byId.get(id);
    if (!item) return;
    st.q = '';
    st.cat = 'all';
    render();
    const box = $('.dict-focus');
    box.hidden = false;
    box.innerHTML = `📚 ${word ? `<code>${esc(word)}</code>${josa(word, '과/와')} 같은 일을 하는 다른 언어 코드예요.` : '다른 언어로는 이렇게 써요.'} → <b>${esc(item.icon)} ${esc(item.name)}</b>
      <button type="button" class="linkish" data-back>📖 코드 읽기로 돌아가기</button>`;
    const card = root.querySelector(`#dict-${CSS.escape(id)}`);
    if (!card) return;
    // 화면이 그려진 다음에 스크롤해요
    requestAnimationFrame(() => {
      card.scrollIntoView({ block: 'start', behavior: 'smooth' });
      card.classList.remove('dict-flash');
      void card.offsetWidth;
      card.classList.add('dict-flash');
    });
  }

  /* ---------- 이벤트 ---------- */
  let qTimer = null;
  root.addEventListener('input', (e) => {
    if (!e.target.classList.contains('dict-q')) return;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => {
      st.q = e.target.value;
      $('.dict-focus').hidden = true;
      renderList();
    }, 120);
  });
  root.addEventListener('keydown', (e) => {
    if (e.target.classList.contains('dict-q') && e.key === 'Escape' && e.target.value) {
      e.preventDefault();
      e.target.value = '';
      st.q = '';
      renderList();
    }
  });
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('.dict-chip');
    if (chip) {
      st.cat = chip.dataset.cat;
      $('.dict-focus').hidden = true;
      renderChips();
      renderList();
      return;
    }
    const rd = e.target.closest('[data-read]');
    if (rd) {
      const item = D.byId.get(rd.dataset.read);
      const code = D.fullCode(item, rd.dataset.lang);
      if (code) App.loadCode(rd.dataset.lang, code, item.name);
      return;
    }
    if (e.target.closest('[data-back]')) App.setMode('read');
  });

  function visible() { return App.getMode() === 'dict'; }
  document.addEventListener('baekji:mode', () => { if (visible()) render(); });
  // 위에서 언어를 바꾸면 칸 순서를 다시 정해요 (코드를 칠 때마다 다시 그리진 않아요)
  document.addEventListener('baekji:analyzed', () => {
    if (visible() && st.langId !== App.get().lang.id) render();
  });
  document.addEventListener('baekji:dict-focus', (e) => focusItem(e.detail.id, e.detail.word));

  if (visible()) render();
})();

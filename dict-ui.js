/* ==========================================================
 * 백지탈출 — dict-ui.js
 * 📚 언어 사전(라이트 버전) 화면 — "두 언어 비교" 방식
 *  - 비교 선택줄: [왼쪽 언어] ⇄ [오른쪽 언어 ▾]
 *      왼쪽 = 위에서 고른 언어(자동), 오른쪽 = 드롭다운, ⇄ = 좌우 바꾸기
 *      고른 비교 언어는 localStorage 에 기억해요
 *  - 카드: 아이콘 + 이름 + 분류 배지 / 비유 한 줄 / 두 언어 코드 나란히 / 차이 포인트(두 언어에 맞게)
 *  - [네 언어 모두 보기 ▾] : 그 카드만 2×2로 네 언어 펼치기
 *  - 검색(한글·코드), 분류 칩, [📖 읽어보기](Python·C 칸), 코드 읽기 카드에서 온 [📚 다른 언어로는?]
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

  const STORE = 'baekji-escape:dict:v1';
  const st = {
    q: '',
    cat: 'all',
    built: false,
    appLang: null,     // 위에서 고른 언어 (바뀌면 왼쪽을 다시 맞춰요)
    left: null,
    right: null,
    open: new Set(),   // [네 언어 모두 보기]를 펼친 카드 id
  };

  const langIds = () => D.langs.map((l) => l.id);
  const labelOf = (id) => (D.langs.find((l) => l.id === id) || { label: id }).label;
  const hasEngine = (id) => !!B.languages[id];

  /* ---------- 비교 언어 고르기 + 기억하기 ---------- */
  function loadPair() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; }
  }
  function savePair() {
    try { localStorage.setItem(STORE, JSON.stringify({ appLang: st.appLang, left: st.left, right: st.right })); } catch (e) { /* 저장 못 해도 괜찮아요 */ }
  }
  /** 기본 짝: Python ↔ C, C ↔ Python, 그 밖엔 첫 번째 다른 언어 */
  function defaultRight(left) {
    if (left === 'python') return 'c';
    if (left === 'c') return 'python';
    return langIds().find((id) => id !== left);
  }
  /** 위에서 고른 언어에 맞춰 왼쪽·오른쪽을 정해요 */
  function syncPair() {
    const app = App.get().lang.id;
    const saved = loadPair();
    const ok = (id) => langIds().includes(id);
    if (saved.appLang === app && ok(saved.left) && ok(saved.right) && saved.left !== saved.right) {
      // 같은 언어로 다시 왔으면 ⇄ 한 상태까지 그대로
      st.left = saved.left;
      st.right = saved.right;
    } else {
      st.left = app;
      // 오른쪽은 사용자가 골랐던 비교 언어를 우선 (왼쪽과 같으면 기본값)
      const want = ok(saved.right) && saved.right !== app ? saved.right : null;
      st.right = want || defaultRight(app);
    }
    st.appLang = app;
    savePair();
  }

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
    const diffText = item.diff.map((x) => x.text).join(' ');
    if (qn.length >= 2 && (norm(item.analogy).includes(qn) || norm(diffText).includes(qn))) weak = Math.max(weak, 2);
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
          한 언어를 배웠다면, 다음 언어는 <b>같은 기능의 다른 철자</b>를 익히면 돼요.</p>
        <div class="dict-pair" role="group" aria-label="비교할 두 언어">
          <span class="dp-label">비교</span>
          <span class="dp-left" aria-live="polite"></span>
          <button type="button" class="btn-ghost dp-swap" title="왼쪽·오른쪽 바꾸기" aria-label="왼쪽 언어와 오른쪽 언어 바꾸기">⇄</button>
          <label class="dp-right-wrap"><span class="sr-only">오른쪽 언어</span><select class="dp-right"></select></label>
        </div>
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

  function renderPair() {
    const app = App.get().lang.id;
    const leftNote = st.left === app ? '<small>위에서 고른 언어</small>' : (hasEngine(st.left) ? '' : '<small>미리보기</small>');
    $('.dp-left').innerHTML = `<b>${esc(labelOf(st.left))}</b>${leftNote}`;
    $('.dp-right').innerHTML = D.langs
      .filter((l) => l.id !== st.left)
      .map((l) => `<option value="${esc(l.id)}"${l.id === st.right ? ' selected' : ''}>${esc(l.label)}${hasEngine(l.id) ? '' : ' (미리보기)'}</option>`)
      .join('');
  }

  function renderChips() {
    const all = [{ id: 'all', label: '전체' }].concat(D.cats);
    $('.dict-chips').innerHTML = all.map((c) => {
      const n = c.id === 'all' ? D.items.length : D.items.filter((it) => it.cat === c.id).length;
      return `<button type="button" class="dict-chip" data-cat="${c.id}" aria-pressed="${st.cat === c.id}">${esc(c.label)} <small>${n}</small></button>`;
    }).join('');
  }

  /** 언어 칸 하나 */
  function cellHtml(item, id, side) {
    const c = D.cell(item, id);
    const engine = hasEngine(id);
    const app = App.get().lang.id;
    const read = engine && c && c.code
      ? `<button type="button" class="dc-read${id === app ? ' cur' : ''}" data-read="${esc(item.id)}" data-lang="${esc(id)}" title="이 코드를 코드 읽기 탭으로 보내요">📖 읽어보기</button>`
      : '';
    const tag = id === app ? '<span class="dc-now">지금 언어</span>' : (engine ? '' : '<span class="dc-preview">미리보기 · 확장 예정</span>');
    const code = c && c.code
      ? `<pre class="dict-code${engine ? '' : ' plain'}" tabindex="0"><code>${engine ? highlight(c.code, id) : esc(c.code)}</code></pre>`
      : '';
    const note = c && c.note ? `<p class="dc-note">💬 ${esc(c.note)}</p>` : '';
    const empty = !c ? '<p class="dc-note">이 언어 칸은 아직 준비 중이에요.</p>' : '';
    return `<div class="dict-cell${side ? ' ' + side : ''}${id === app ? ' cur' : ''}${engine ? '' : ' preview'}">
      <div class="dc-head"><b>${esc(labelOf(id))}</b>${tag}${read}</div>
      ${code}${note}${empty}
    </div>`;
  }

  function cardHtml(item) {
    const catLabel = (D.cats.find((c) => c.id === item.cat) || {}).label || '';
    const open = st.open.has(item.id);
    const pair = [st.left, st.right];
    const ids = open ? pair.concat(langIds().filter((id) => !pair.includes(id))) : pair;
    const cells = ids.map((id, i) => cellHtml(item, id, !open ? (i === 0 ? 'left' : 'right') : '')).join('');
    const diffs = D.diffFor(item, open ? langIds() : pair);
    return `<article class="dict-card${open ? ' all4' : ''}" id="dict-${esc(item.id)}" data-id="${esc(item.id)}">
      <header class="dict-card-head">
        <h3><span class="dict-icon" aria-hidden="true">${esc(item.icon)}</span> ${esc(item.name)}</h3>
        <span class="dict-cat">${esc(catLabel)}</span>
      </header>
      <p class="dict-analogy">${esc(item.analogy)}</p>
      <div class="dict-cells">${cells}</div>
      <div class="dict-diff"><b>🔍 차이 포인트</b><ul>${diffs.map((x) => `<li>${esc(x.text)}</li>`).join('')}</ul></div>
      <div class="dict-more"><button type="button" class="linkish" data-all="${esc(item.id)}" aria-expanded="${open}">${open ? '두 언어만 보기 ▴' : '네 언어 모두 보기 ▾'}</button></div>
    </article>`;
  }

  function renderList() {
    const list = visibleItems();
    const q = st.q.trim();
    $('.dict-count').textContent = q || st.cat !== 'all'
      ? `${D.items.length}개 중 ${list.length}개${q ? ` · '${q}' 검색` : ''}`
      : `모두 ${D.items.length}개 항목 · ${labelOf(st.left)} ⇄ ${labelOf(st.right)}`;
    $('.dict-list').innerHTML = list.length
      ? list.map((it) => cardHtml(it)).join('')
      : `<div class="dict-empty"><p><b>'${esc(q)}'</b>에 맞는 항목이 없어요.</p>
          <p class="pr-small">다른 말로 찾아보세요. 예) 출력 · 입력 · 반복 · if · 함수 · 길이${st.cat !== 'all' ? ' · 또는 분류를 [전체]로 바꿔 보세요' : ''}</p></div>`;
  }

  function render() {
    if (!st.built) shell();
    if (st.appLang !== App.get().lang.id || !st.left) syncPair();
    renderPair();
    renderChips();
    const qi = $('.dict-q');
    if (qi.value !== st.q) qi.value = st.q;
    renderList();
  }

  /** 카드 하나만 다시 그리기 (펼치기/접기) */
  function rerenderCard(id) {
    const old = root.querySelector(`#dict-${CSS.escape(id)}`);
    const item = D.byId.get(id);
    if (!old || !item) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = cardHtml(item);
    old.replaceWith(tmp.firstElementChild);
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
  root.addEventListener('change', (e) => {
    if (!e.target.classList.contains('dp-right')) return;
    st.right = e.target.value;
    savePair();
    renderPair();
    renderList();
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
    if (e.target.closest('.dp-swap')) {
      [st.left, st.right] = [st.right, st.left];
      savePair();
      renderPair();
      renderList();
      return;
    }
    const chip = e.target.closest('.dict-chip');
    if (chip) {
      st.cat = chip.dataset.cat;
      $('.dict-focus').hidden = true;
      renderChips();
      renderList();
      return;
    }
    const all = e.target.closest('[data-all]');
    if (all) {
      const id = all.dataset.all;
      if (st.open.has(id)) st.open.delete(id); else st.open.add(id);
      rerenderCard(id);
      const btn = root.querySelector(`#dict-${CSS.escape(id)} [data-all]`);
      if (btn) btn.focus();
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
  // 위에서 언어를 바꾸면 왼쪽 언어를 다시 맞춰요 (코드를 칠 때마다 다시 그리진 않아요)
  document.addEventListener('baekji:analyzed', () => {
    if (visible() && st.appLang !== App.get().lang.id) render();
  });
  document.addEventListener('baekji:dict-focus', (e) => focusItem(e.detail.id, e.detail.word));

  if (visible()) render();
})();

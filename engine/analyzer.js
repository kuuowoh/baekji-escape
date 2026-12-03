/* ==========================================================
 * 백지탈출 — engine/analyzer.js
 * 토큰을 받아서 ① 괄호 짝 맞추기 ② 문장 나누기 ③ 색 분류(언어 파일에 맡김)
 * ④ 이름표(내가 지은 이름) 정리 ⑤ 줄별 비유 주석·경고 모으기 를 하는 공통 엔진
 *
 * 언어 파일이 꼭 가져야 하는 것
 *   lexer            토크나이저 설정
 *   classify(X)      토큰마다 cat(색 종류)과 role(역할)을 붙이기
 *   explain(st, X)   문장 하나의 비유 주석(HTML 문자열 배열) 만들기
 *   check(X)         초보 실수 알림 붙이기 (선택)
 *   info(tok, X)     단어 카드에 보여줄 설명 (app.js 에서 사용)
 *
 * 색 종류(cat): syntax 문법 / tool 미리 만들어진 도구 / name 내가 지은 이름
 *               value 값 / comment 메모 / op 설명이 있는 기호
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;
  const { esc, josa, levenshtein } = B.util;

  const CATS = ['syntax', 'tool', 'name', 'value', 'comment'];

  /* ---------- 비유 주석 안에서 쓰는 HTML 조각 ---------- */
  const H = {
    esc,
    name: (s) => `<span class="chip c-name">${esc(s)}</span>`,
    tool: (s) => `<span class="chip c-tool">${esc(s)}</span>`,
    syn: (s) => `<span class="chip c-syntax">${esc(s)}</span>`,
    val: (s) => `<span class="chip c-value">${esc(s)}</span>`,
    code: (s) => `<code class="frag">${esc(s)}</code>`,
    b: (s) => `<b>${esc(s)}</b>`,
  };

  function analyze(srcRaw, lang) {
    const src = String(srcRaw == null ? '' : srcRaw).replace(/\r\n?/g, '\n');
    const { tokens, lineStarts } = B.tokenize(src, lang.lexer);

    const sig = [];
    for (const t of tokens) {
      if (t.type !== 'ws' && t.type !== 'nl' && t.type !== 'comment') {
        t.k = sig.length;
        sig.push(t);
      }
    }

    const lines = lineStarts.map((start, i) => {
      const end = i + 1 < lineStarts.length ? lineStarts[i + 1] - 1 : src.length;
      const text = src.slice(start, end);
      const lead = /^[ \t]*/.exec(text)[0];
      let indent = 0;
      for (const ch of lead) indent += ch === '\t' ? 4 : 1;
      return { index: i, start, end, text, indent, notes: [], warns: [], warnInfo: [], hasCode: false, hasComment: false };
    });
    for (const t of sig) for (let l = t.line; l <= t.endLine; l++) lines[l].hasCode = true;
    for (const t of tokens) if (t.type === 'comment') lines[t.line].hasComment = true;

    const X = makeContext(src, lang, tokens, sig, lines, lineStarts);

    // 다른 언어 코드처럼 보이면 → 화면에 안내 배너, 엉뚱한 실수 알림은 끄기
    const guess = B.guessLanguage ? B.guessLanguage(src) : null;
    X.wrongLang = guess && guess.id !== lang.id ? guess.id : null;

    X.stmts = splitStatements(X); // 괄호를 안 닫고 새 문장이 시작되면 여기서 끊어요
    matchBrackets(X);

    safe(() => lang.classify(X), 'classify');
    fallbackClassify(X);
    buildNames(X);

    for (const st of X.stmts) {
      if (st.toks.some((t) => t.smartQuoted)) continue; // 모양 따옴표 줄은 경고만
      const notes = safe(() => lang.explain(st, X), 'explain');
      if (notes) [].concat(notes).filter(Boolean).forEach((n) => X.note(st.firstLine, n));
    }
    commentNotes(X);
    if (lang.check && !X.wrongLang) safe(() => lang.check(X), 'check');
    genericWarnings(X);

    return {
      src, lang, tokens, sig, lines, stmts: X.stmts, names: X.names,
      counts: countCats(X), uniq: uniqueWords(X), wrongLang: X.wrongLang, X,
    };
  }

  /** 이름표 구분 열쇠: 칸 이름(self.name, p.x 의 name·x)은 일반 이름과 따로 세요 */
  function nameKey(t) {
    return t.role === 'field' || t.role === 'method' ? '.' + t.text : t.text;
  }

  function safe(fn, where) {
    try { return fn(); } catch (e) {
      // 규칙 하나가 실패해도 앱 전체가 멈추지 않게
      if (typeof console !== 'undefined') console.warn('[백지탈출] ' + where + ' 처리 중 문제:', e);
      return null;
    }
  }

  /* ---------- 언어 파일에 넘겨줄 도우미 묶음 ---------- */
  function makeContext(src, lang, tokens, sig, lines, lineStarts) {
    const X = {
      src, lang, tokens, sig, lines, lineStarts, h: H, util: B.util,
      names: new Map(),
      warnKeys: new Set(),

      prev(t, n = 1) { if (!t) return null; const k = t.k - n; return k >= 0 ? sig[k] : null; },
      next(t, n = 1) { if (!t) return null; const k = t.k + n; return k < sig.length ? sig[k] : null; },
      isOp(t, ...ops) { return !!t && t.type === 'op' && ops.includes(t.text); },
      isWord(t, ...words) { return !!t && t.type === 'ident' && words.includes(t.text); },

      /** 토큰 a~b 사이 코드를 색이 들어간 작은 코드 조각으로 */
      frag(a, b, max = 42) { return frag(tokens, a, b, max); },
      fragOf(arr, max) { return arr && arr.length ? frag(tokens, arr[0], arr[arr.length - 1], max) : ''; },
      /** 토큰 a~b 사이의 원래 글자 (공백 정리) */
      text(a, b) {
        if (!a) return '';
        b = b || a;
        return src.slice(a.start, b.end).replace(/\s+/g, ' ').trim();
      },
      textOf(arr) { return arr && arr.length ? X.text(arr[0], arr[arr.length - 1]) : ''; },

      /** 이름 칩 + 알맞은 조사.  nj('score','이/가') → [score]가 */
      nj(name, pair) { return H.name(name) + josa(name, pair); },
      /** 코드 조각 + 알맞은 조사 */
      fj(arr, pair, max) { return X.fragOf(arr, max) + josa(X.textOf(arr), pair); },
      josa,

      /** 여는 괄호 토큰 → 그 안의 인자들을 쉼표로 나눈 배열 */
      args(open) {
        if (!open || !open.match) return [];
        const inner = sig.slice(open.k + 1, open.match.k);
        if (!inner.length) return [];
        const parts = X.splitTop(inner, ',');
        // max(1, 2,) 처럼 끝에 쉼표가 있으면 마지막 빈칸은 빼요
        if (parts.length > 1 && !parts[parts.length - 1].length) parts.pop();
        return parts;
      },
      /** 토큰 배열을 맨 바깥 깊이의 sep 기호로 나누기 */
      splitTop(arr, sep) {
        if (!arr.length) return [];
        const base = Math.min(...arr.map((t) => t.depth));
        const parts = [[]];
        for (const t of arr) {
          if (t.type === 'op' && t.text === sep && t.depth === base) parts.push([]);
          else parts[parts.length - 1].push(t);
        }
        return parts;
      },
      /** 맨 바깥 깊이에서 처음 나오는 기호의 위치 (배열 안 index) */
      findTop(arr, ...ops) {
        if (!arr.length) return -1;
        const base = Math.min(...arr.map((t) => t.depth));
        return arr.findIndex((t) => t.type === 'op' && ops.includes(t.text) && t.depth === base);
      },

      /** 명사 HTML 뒤에 알맞은 조사 붙이기:  obj(...) → ~을/를,  to(...) → ~(으)로 */
      obj(html) { return html + josa(plain(html), '을/를'); },
      to(html) { return html + josa(plain(html), '으로/로'); },
      subj(html) { return html + josa(plain(html), '이/가'); },

      /** 조건을 우리말로:  mode 'if' → "~이면",  'while' → "~인 동안" */
      cond(toks, mode) { return describeCond(X, toks, mode); },

      note(line, html) { if (lines[line]) lines[line].notes.push(html); },
      /** code: 경고 종류 (힌트 디버깅이 다시 써요), meta: 고친 모습을 만들 때 필요한 정보 */
      warn(line, html, key, code, meta) {
        const k = key || line + ':' + html;
        if (X.warnKeys.has(k) || !lines[line]) return;
        X.warnKeys.add(k);
        lines[line].warns.push(html);
        lines[line].warnInfo.push({ code: code || 'other', html, meta: meta || {}, line });
      },
      nameInfo(text) { return X.names.get(text) || null; },
      nameKey,
    };
    return X;
  }

  /** HTML 에서 태그를 빼고 맨 끝 글자만 보기 위한 글자 (조사 고르기용) */
  function plain(html) {
    return String(html).replace(/<[^>]+>/g, '').replace(/&quot;|&#39;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s*…\s*$/, '');
  }

  const CMP = {
    '==': { p: '과/와', ifw: '같으면', whw: '같은 동안' },
    '!=': { p: '과/와', ifw: '다르면', whw: '다른 동안' },
    '>': { p: '보다', ifw: '크면', whw: '큰 동안' },
    '<': { p: '보다', ifw: '작으면', whw: '작은 동안' },
    '>=': { p: '', ifw: '이상이면', whw: '이상인 동안' },
    '<=': { p: '', ifw: '이하이면', whw: '이하인 동안' },
  };
  function describeCond(X, toks, mode) {
    const tail = mode === 'while' ? '조건이 맞는 동안' : '조건이 맞으면';
    if (!toks || !toks.length) return '';
    const base = Math.min(...toks.map((t) => t.depth));
    const logic = toks.some((t) => t.depth === base && ((t.type === 'op' && (t.text === '&&' || t.text === '||')) || (t.type === 'ident' && (t.text === 'and' || t.text === 'or'))));
    const cmpIdx = toks.map((t, i) => (t.type === 'op' && CMP[t.text] && t.depth === base ? i : -1)).filter((i) => i >= 0);
    if (!logic && cmpIdx.length === 1 && cmpIdx[0] > 0 && cmpIdx[0] < toks.length - 1) {
      const i = cmpIdx[0];
      const L = toks.slice(0, i);
      const R = toks.slice(i + 1);
      const c = CMP[toks[i].text];
      const rLast = R[R.length - 1].text;
      const right = c.p === '보다' ? X.fragOf(R) + '보다' : c.p ? X.fragOf(R) + josa(rLast, c.p) : X.fragOf(R);
      return `${X.fragOf(L)} 값이 ${right} ${mode === 'while' ? c.whw : c.ifw}`;
    }
    if (toks.length === 1) {
      const truth = X.lang.truthWord || '참';
      return `${X.fragOf(toks)} 값이 ${truth}${mode === 'while' ? '인 동안' : '이면'}`;
    }
    return `${X.fragOf(toks, 50)} ${tail}`;
  }

  function frag(tokens, a, b, max) {
    if (!a) return '';
    b = b || a;
    let html = '';
    let len = 0;
    let space = false;
    let cut = false;
    for (let i = a.i; i <= b.i; i++) {
      const t = tokens[i];
      if (t.type === 'ws' || t.type === 'nl' || t.type === 'comment') { if (html) space = true; continue; }
      const txt = t.text.replace(/\s*\n\s*/g, ' ');
      if (len > 0 && len + txt.length > max) { cut = true; break; }
      if (space) { html += ' '; len++; space = false; }
      html += t.cat && t.cat !== 'op' ? `<span class="c-${t.cat}">${esc(txt)}</span>` : esc(txt);
      len += txt.length;
    }
    if (cut) html += ' …';
    return `<code class="frag">${html}</code>`;
  }

  /* ---------- 괄호 짝 맞추기 ---------- */
  function matchBrackets(X) {
    const PAIR = { ')': '(', ']': '[', '}': '{' };
    const stack = [];
    for (const t of X.sig) {
      // 괄호가 열린 채로 문장이 강제로 끊긴 곳: 이전 괄호들은 '안 닫힘'으로 정리하고 새로 시작
      if (t.stmt && t.stmt.forced && t === t.stmt.toks[0]) {
        for (const s of stack) s.bad = 'unclosed-split';
        stack.length = 0;
      }
      t.depth = stack.length;
      t.encl = stack.length ? stack[stack.length - 1] : null;
      if (t.type !== 'op') continue;
      if (t.text === '(' || t.text === '[' || t.text === '{') {
        stack.push(t);
      } else if (PAIR[t.text]) {
        let idx = -1;
        for (let j = stack.length - 1; j >= 0; j--) if (stack[j].text === PAIR[t.text]) { idx = j; break; }
        if (idx < 0) { t.bad = 'extra-close'; continue; }
        // 사이에 끼어 있던 여는 괄호들은 닫히지 않은 것
        for (let j = stack.length - 1; j > idx; j--) stack[j].bad = 'unclosed';
        const open = stack[idx];
        if (idx !== stack.length - 1) t.badMix = true;
        stack.length = idx;
        open.match = t;
        t.match = open;
        t.depth = stack.length;
        t.encl = stack.length ? stack[stack.length - 1] : null;
      }
    }
    for (const s of stack) s.bad = 'unclosed';
  }

  /* ---------- 문장(논리적인 한 줄) 나누기 ---------- */
  function splitStatements(X) {
    const cont = X.lang.lexer.continuationBrackets || '([{';
    const CLOSE = { '(': ')', '[': ']', '{': '}' };
    const closers = cont.split('').map((c) => CLOSE[c]).join('');
    const stmts = [];
    let cur = null;
    let depth = 0;
    let lastSig = null;
    let forcedNext = false;
    const toks = X.tokens;
    const isSkip = (t) => t.type === 'ws' || t.type === 'nl' || t.type === 'comment';
    const nextSig = (from) => { for (let j = from; j < toks.length; j++) if (!isSkip(toks[j])) return j; return -1; };
    // 줄 끝이 '이어지는 중'인 기호(쉼표, 여는 괄호, + 등)면 일부러 줄을 나눈 거예요
    const CONTINUES = [',', '(', '[', '{', '+', '-', '*', '/', '%', '=', '==', '!=', '<', '>', '<=', '>=', 'and', 'or', '.', ':', '\\', '&&', '||'];

    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.type === 'nl') {
        const backslash = lastSig && lastSig.type === 'op' && lastSig.text === '\\';
        // 괄호가 열린 채인데 다음 줄이 '새 문장'처럼 보이면 끊기 (언어가 원할 때만)
        if (cur && depth > 0 && !backslash && !cur.directive && X.lang.startsStatement && lastSig && !CONTINUES.includes(lastSig.text)) {
          const j = nextSig(i + 1);
          if (j >= 0) {
            const nx = toks[j];
            const k = nextSig(j + 1);
            const after = k >= 0 && toks[k].line === nx.line ? toks[k] : null;
            if (X.lines[nx.line].indent <= cur.indent && X.lang.startsStatement(nx, after)) {
              cur.unclosedBreak = true;
              depth = 0;
              cur = null;
              forcedNext = true;
              continue;
            }
          }
        }
        if (cur && (backslash ? false : depth === 0 || cur.directive)) {
          if (cur.directive) depth = 0;
          cur = null;
        }
        continue;
      }
      if (t.type === 'ws' || t.type === 'comment') continue;
      if (!cur) {
        cur = { index: stmts.length, toks: [], firstLine: t.line, lastLine: t.endLine, directive: t.type === 'directive' };
        cur.indent = X.lines[t.line].indent;
        if (forcedNext) { cur.forced = true; forcedNext = false; }
        stmts.push(cur);
      }
      cur.toks.push(t);
      cur.lastLine = Math.max(cur.lastLine, t.endLine);
      t.stmt = cur;
      if (t.type === 'op') {
        if (cont.includes(t.text)) depth++;
        else if (closers.includes(t.text)) depth = Math.max(0, depth - 1);
      }
      lastSig = t;
    }
    return stmts;
  }

  /* ---------- 언어 규칙이 색을 못 정한 토큰 마무리 ---------- */
  function fallbackClassify(X) {
    for (const t of X.tokens) {
      if (t.cat) continue;
      if (t.type === 'comment') t.cat = 'comment';
      else if (t.type === 'string' || t.type === 'number') t.cat = 'value';
      else if (t.type === 'ident') t.cat = 'name';
      else if (t.type === 'directive') t.cat = 'syntax';
      else if (t.type === 'header') t.cat = 'tool';
      else if (t.type === 'op' && X.lang.dict && X.lang.dict.ops && X.lang.dict.ops[t.text]) t.cat = 'op';
    }
  }

  /* ---------- 이름표 정리: 어디서 처음 생겼고 몇 번 쓰였나 ---------- */
  function buildNames(X) {
    const names = X.names;
    for (const t of X.sig) {
      if (t.cat !== 'name' || t.type !== 'ident') continue;
      const key = nameKey(t);
      let e = names.get(key);
      if (!e) { e = { key, name: t.text, isField: key[0] === '.', toks: [], defs: [] }; names.set(key, e); }
      e.toks.push(t);
      if (t.def) e.defs.push(t);
    }
    for (const e of names.values()) {
      e.first = e.defs[0] || e.toks[0];
      e.defined = e.defs.length > 0;
      const withRole = e.defs[0] || e.toks.find((t) => t.role);
      e.role = (withRole && withRole.role) || 'unknown';
      e.isArray = e.defs.some((d) => d.arr);
      e.isPointer = e.defs.some((d) => d.ptr);
      e.count = e.toks.length;
    }
  }

  /* ---------- 메모(주석)만 있는 줄 설명 ---------- */
  function commentNotes(X) {
    const note = X.lang.commentNote;
    if (!note) return;
    // 여러 줄 메모의 중간 줄들도 '이어지는 메모'로 봐요
    const inBlock = new Set();
    for (const t of X.tokens) {
      if (t.type === 'comment' || (t.cat === 'comment' && t.triple)) {
        for (let l = t.line + 1; l <= t.endLine; l++) inBlock.add(l);
      }
    }
    let prevWasComment = false;
    X.lines.forEach((ln) => {
      const commentOnly = ln.hasComment && !ln.hasCode;
      if (commentOnly && !prevWasComment) X.note(ln.index, note);
      prevWasComment = commentOnly || (inBlock.has(ln.index) && !ln.hasCode);
    });
  }

  /* ---------- 언어와 상관없는 공통 경고 ---------- */
  function unknownMessage(ch) {
    if ('“”„‟'.includes(ch)) return `모양 따옴표 <b>${esc(ch)}</b>가 있어요. 워드·한글·카톡에서 복사하면 생기는 글자라 컴퓨터가 못 알아봐요. 키보드의 곧은 따옴표인지 확인해 보세요.`;
    if ('‘’‚‛'.includes(ch)) return `모양 작은따옴표 <b>${esc(ch)}</b>가 있어요. 문서에서 복사하면 생기는 글자예요. 키보드의 곧은 따옴표인지 확인해 보세요.`;
    if (' 　​﻿   '.includes(ch)) return '눈에 안 보이는 <b>특수 공백</b>이 섞여 있어요. 웹이나 문서에서 복사할 때 자주 생겨요. 이 줄의 띄어쓰기를 지우고 다시 쳐보세요.';
    if (/[！-～]/.test(ch)) return `전각 기호 <b>${esc(ch)}</b>가 있어요. 한글 입력 상태에서 기호를 치면 생겨요. 영문 입력 상태에서 다시 쳐보세요.`;
    if (/[ㄱ-ㆎ、-】·…※]/.test(ch)) return `코드에서 쓰지 않는 글자 <b>${esc(ch)}</b>가 있어요. 한글 입력 상태로 친 기호인지 확인해 보세요.`;
    return `코드에서 쓰지 않는 글자 <b>${esc(ch)}</b>가 있어요.`;
  }

  function genericWarnings(X) {
    const { lang } = X;
    for (const t of X.tokens) {
      if (t.type === 'unknown') {
        // 언어를 잘못 고른 상태면 #, $ 같은 평범한 기호 경고는 생략 (배너가 먼저 알려줘요)
        if (X.wrongLang && /^[\x21-\x7e]$/.test(t.text)) continue;
        t.warn = true;
        X.warn(t.line, unknownMessage(t.text[0]), 'unknown:' + t.line + ':' + t.text[0], 'unknown-char', { ch: t.text[0] });
      } else if (t.type === 'string' && t.unterminated) {
        if (t.fPiece && t !== lastPiece(X, t)) continue; // f-문자열은 마지막 조각에서 한 번만
        t.warn = true;
        X.warn(t.line, '따옴표가 닫히지 않았어요. 글자(문자열)를 시작한 따옴표와 같은 따옴표로 끝났는지 확인해 보세요.', 'unterm:' + t.line, 'unterminated', { quote: t.quote });
      } else if (t.type === 'comment' && t.unterminated) {
        t.warn = true;
        X.warn(t.line, '여러 줄 메모가 시작됐는데 끝나는 표시가 없어요. 메모를 닫는 기호가 있는지 확인해 보세요.', undefined, 'unterminated-comment');
      }
    }
    for (const st of X.stmts) {
      if (!st.unclosedBreak) continue;
      st.toks.forEach((t) => { if (t.bad === 'unclosed-split') t.warn = true; });
      X.warn(st.lastLine, '괄호를 연 채로 줄이 끝난 것 같아요. 다음 줄이 새 문장처럼 보여서 따로 읽었어요. 이 줄에서 연 괄호를 닫았는지 확인해 보세요.', 'split:' + st.index, 'split-unclosed');
    }
    for (const t of X.sig) {
      if (t.bad === 'unclosed') {
        t.warn = true;
        X.warn(t.line, `여는 괄호 <b>${esc(t.text)}</b>의 짝(닫는 괄호)이 안 보여요. 괄호를 연 만큼 닫았는지 세어 보세요.`, 'br:' + t.line + t.text, 'bracket-unclosed', { ch: t.text });
      } else if (t.bad === 'extra-close' || t.badMix) {
        t.warn = true;
        X.warn(t.line, `닫는 괄호 <b>${esc(t.text)}</b>의 짝이 맞지 않아요. 앞에서 어떤 괄호를 열었는지 확인해 보세요.`, 'br:' + t.line + t.text, 'bracket-extra', { ch: t.text });
      }
    }

    // 만든 적 없는 이름인데 도구·문법 단어와 철자가 비슷하면 → 오타일 수 있어요
    if (!X.skipUndefinedCheck && !X.wrongLang && lang.typoWords) {
      for (const e of X.names.values()) {
        if (e.defined || e.isField || e.name.length < 3) continue;
        const limit = e.name.length <= 4 ? 1 : 2;
        let best = null;
        for (const w of lang.typoWords) {
          if (w.length < 3) continue;
          const d = levenshtein(e.name.toLowerCase(), w.toLowerCase());
          if (d > 0 && d <= limit && (!best || d < best.d)) best = { w, d };
        }
        if (best) {
          e.toks.forEach((t) => { t.warn = true; });
          X.warn(e.first.line, `${X.nj(e.name, '은/는')} 이 코드 어디에서도 이름표를 붙인 적이 없는데, 미리 만들어진 단어와 철자가 비슷해요. 한 글자씩 철자를 확인해 보세요.`, 'typo:' + e.name, 'typo', { name: e.name, word: best.w });
        }
      }
    }
  }

  function lastPiece(X, t) {
    let last = t;
    for (const u of X.tokens) if (u.fGroup === t.fGroup) last = u;
    return last;
  }

  /* ---------- 범례 숫자 세기 ---------- */
  function countCats(X) {
    const counts = { syntax: 0, tool: 0, name: 0, value: 0, comment: 0 };
    const seenGroups = new Set();
    for (const t of X.tokens) {
      if (!CATS.includes(t.cat)) continue;
      if (t.fGroup) {
        if (t.type === 'string') {
          if (seenGroups.has(t.fGroup)) continue;
          seenGroups.add(t.fGroup);
        }
      }
      counts[t.cat]++;
    }
    return counts;
  }

  /** 범례 집중 모드에서 보여줄 '종류별 단어 목록' */
  function uniqueWords(X) {
    const res = { syntax: new Map(), tool: new Map(), name: new Map() };
    for (const t of X.tokens) {
      if (!res[t.cat]) continue;
      const key = t.type === 'directive' ? t.word : t.text;
      if (!res[t.cat].has(key)) res[t.cat].set(key, t);
    }
    // 이름은 '처음 이름표를 붙인 곳'을 대표로
    for (const e of X.names.values()) res.name.set(e.isField ? '.' + e.name : e.name, e.first);
    return res;
  }

  /* ---------- 이름 바꿔보기 ---------- */
  /** 바꿀 수 없으면 이유(문장)를, 바꿀 수 있으면 null 을 돌려줘요 */
  function checkRename(result, oldKey, newName) {
    const { X, lang } = result;
    const old = X.names.get(oldKey);
    const oldName = old ? old.name : oldKey;
    if (!newName) return '새 이름을 입력해 주세요.';
    if (newName === oldName) return '지금 이름과 같아요. 다른 이름을 지어보세요.';
    const msg = lang.validateName ? lang.validateName(newName) : null;
    if (msg) return msg;
    if (X.names.has((old && old.isField ? '.' : '') + newName)) {
      return `이 코드에 이미 '${esc(newName)}'${josa(newName, '이라는/라는')} 이름이 있어요. 같은 이름이 되면 두 상자가 섞여버려요.`;
    }
    if (X.sig.some((t) => t.type === 'ident' && t.text === newName)) {
      return `'${esc(newName)}'${josa(newName, '은/는')} 이 코드에서 이미 다른 뜻으로 쓰이고 있어요.`;
    }
    return null;
  }

  /** 문자열·주석 안의 글자는 건드리지 않고, '내가 지은 이름' 토큰만 바꿔요 */
  function applyRename(result, oldKey, newName) {
    const toks = result.sig.filter((t) => t.type === 'ident' && t.cat === 'name' && nameKey(t) === oldKey);
    let out = result.src;
    for (let i = toks.length - 1; i >= 0; i--) out = out.slice(0, toks[i].start) + newName + out.slice(toks[i].end);
    return { src: out, count: toks.length, starts: toks.map((t) => t.start) };
  }

  B.analyze = analyze;
  B.checkRename = checkRename;
  B.nameKey = nameKey;
  B.applyRename = applyRename;
  B.CATS = CATS;
})(typeof window !== 'undefined' ? window : globalThis);

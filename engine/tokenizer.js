/* ==========================================================
 * 백지탈출 — engine/tokenizer.js
 * 코드를 '토큰(단어 조각)'으로 자르는 공통 토크나이저
 *
 * 정규식으로 한 번에 바꾸는 방식이 아니라, 앞에서부터 한 글자씩 읽으며
 * "지금 문자열 안인가? 주석 안인가?"를 따져서 자릅니다.
 * 그래서 문자열이나 주석 안의 for, print 같은 글자는 문법으로 착각하지 않아요.
 *
 * 언어마다 다른 점은 languages/*.js 의 lexer 설정으로 받습니다.
 *   lineComment     : 한 줄 주석 시작 기호 ('#' 또는 '//')
 *   blockComment    : 여러 줄 주석 ['/*', '*\/'] 또는 null
 *   tripleQuotes    : 삼중따옴표 문자열 지원 (Python)
 *   stringPrefixes  : f"", r"" 같은 문자열 앞 글자 지원 (Python)
 *   preprocessor    : 줄 맨 앞 #include 같은 전처리 지시어 지원 (C)
 *
 * 토큰 종류(type)
 *   ws 공백 / nl 줄바꿈 / comment 주석 / string 문자열 / number 숫자
 *   ident 이름 / op 기호 / directive 전처리 지시어 / header <헤더이름> / unknown 이상한 글자
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;

  // 긴 기호부터 검사해야 '+=' 를 '+' 와 '=' 로 잘못 자르지 않아요
  const MULTI_OPS = [
    '>>=', '<<=', '**=', '//=', '...',
    '->', '++', '--', '==', '!=', '<=', '>=', '&&', '||',
    '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**', '//', ':=', '::',
  ];
  const SINGLE_OPS = '+-*/%=<>!&|^~?:;,.()[]{}@\\';

  const RE_IDENT = /[\p{L}_][\p{L}\p{N}\p{Mn}\p{Mc}_]*/uy; // 한글 이름도 '이름'으로 읽어요
  const RE_NUM = /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)[uUlLfFjJ]*/y;
  const RE_WS = /[ \t\f\v\r]+/y;
  const RE_PY_PREFIX = /(?:[rR][bBfF]?|[bBfF][rR]?|[uU])(?=['"])/y;
  const RE_DIRECTIVE = /#[ \t]*[A-Za-z_]+/y;

  function stickyMatch(re, src, pos) {
    re.lastIndex = pos;
    const m = re.exec(src);
    return m ? m[0] : null;
  }

  /**
   * src 를 토큰 배열로 바꿔요.
   * @returns {{tokens: object[], lineStarts: number[]}}
   */
  function tokenize(src, cfg) {
    const out = [];
    const state = { fGroup: 0 };
    lexRange(src, 0, src.length, cfg, out, state);

    const lineStarts = [0];
    for (let i = 0; i < src.length; i++) if (src[i] === '\n') lineStarts.push(i + 1);
    const lineOf = (pos) => {
      let lo = 0, hi = lineStarts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (lineStarts[mid] <= pos) lo = mid; else hi = mid - 1;
      }
      return lo;
    };
    out.forEach((t, i) => {
      t.i = i;
      t.line = lineOf(t.start);
      t.endLine = lineOf(Math.max(t.start, t.end - 1));
      t.col = t.start - lineStarts[t.line];
    });
    return { tokens: out, lineStarts };
  }

  function lexRange(src, from, to, cfg, out, state) {
    let p = from;
    let atLineStart = from === 0 || src[from - 1] === '\n';
    let afterInclude = false;

    const push = (type, start, end, extra) => {
      const tok = { type, text: src.slice(start, end), start, end };
      if (extra) Object.assign(tok, extra);
      out.push(tok);
      return tok;
    };

    while (p < to) {
      const c = src[p];

      // 줄바꿈
      if (c === '\n') {
        push('nl', p, p + 1);
        p++;
        atLineStart = true;
        afterInclude = false;
        continue;
      }

      // 공백
      const ws = stickyMatch(RE_WS, src, p);
      if (ws) {
        const e = Math.min(p + ws.length, to);
        push('ws', p, e);
        p = e;
        continue;
      }

      // 한 줄 주석
      if (cfg.lineComment && src.startsWith(cfg.lineComment, p)) {
        let e = src.indexOf('\n', p);
        if (e < 0 || e > to) e = to;
        push('comment', p, e);
        p = e;
        atLineStart = false;
        continue;
      }

      // 여러 줄 주석 /* ... */
      if (cfg.blockComment && src.startsWith(cfg.blockComment[0], p)) {
        const [open, close] = cfg.blockComment;
        let e = src.indexOf(close, p + open.length);
        let unterminated = false;
        if (e < 0 || e + close.length > to) { e = to; unterminated = true; } else e += close.length;
        push('comment', p, e, { block: true, unterminated });
        p = e;
        atLineStart = false;
        continue;
      }

      // 전처리 지시어 (#include, #define …) — 줄 맨 앞에서만
      if (cfg.preprocessor && c === '#' && atLineStart) {
        const d = stickyMatch(RE_DIRECTIVE, src, p);
        if (d) {
          const word = '#' + d.replace(/^#[ \t]*/, '');
          push('directive', p, p + d.length, { word });
          afterInclude = word === '#include';
          p += d.length;
          atLineStart = false;
          continue;
        }
      }

      // #include 뒤의 <헤더이름>
      if (afterInclude && c === '<') {
        let e = p + 1;
        while (e < to && src[e] !== '>' && src[e] !== '\n') e++;
        if (src[e] === '>') {
          push('header', p, e + 1);
          p = e + 1;
          afterInclude = false;
          continue;
        }
      }

      // 문자열 (Python 은 f"", r"" 같은 앞 글자 포함)
      let prefix = '';
      if (cfg.stringPrefixes) prefix = stickyMatch(RE_PY_PREFIX, src, p) || '';
      const q = src[p + prefix.length];
      if (q === '"' || q === "'") {
        p = lexString(src, p, prefix, q, to, cfg, out, state);
        atLineStart = false;
        afterInclude = false;
        continue;
      }

      // 숫자
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[p + 1] || ''))) {
        const n = stickyMatch(RE_NUM, src, p);
        if (n) {
          const e = Math.min(p + n.length, to);
          push('number', p, e);
          p = e;
          atLineStart = false;
          continue;
        }
      }

      // 이름 (영어, 한글, _)
      const id = stickyMatch(RE_IDENT, src, p);
      if (id) {
        const e = Math.min(p + id.length, to);
        push('ident', p, e);
        p = e;
        atLineStart = false;
        continue;
      }

      // 기호
      let op = null;
      for (const m of MULTI_OPS) {
        if (src.startsWith(m, p) && p + m.length <= to) { op = m; break; }
      }
      if (!op && SINGLE_OPS.includes(c)) op = c;
      if (op) {
        // C 에서 '//' 는 위에서 주석으로 이미 처리됐어요
        push('op', p, p + op.length);
        p += op.length;
        atLineStart = false;
        continue;
      }

      // 모양 따옴표 “철수” ‘a’ : 사이 글자까지 한 덩어리로 묶어서 '경고만' 띄워요 (색 분류 안 함)
      if (c === '“' || c === '‘') {
        const closer = c === '“' ? '”' : '’';
        let e = p + 1;
        while (e < to && src[e] !== '\n' && src[e] !== closer && src[e] !== c) e++;
        if (e < to && src[e] === closer) {
          push('unknown', p, e + 1, { smartQuoted: true });
          p = e + 1;
          atLineStart = false;
          continue;
        }
      }

      // 그 밖의 이상한 글자 (모양 따옴표, 전각 기호, 특수 공백 등)
      const cp = src.codePointAt(p);
      const len = cp > 0xffff ? 2 : 1;
      push('unknown', p, p + len);
      p += len;
      atLineStart = false;
    }
  }

  /** 문자열 하나를 읽어요. f-문자열이면 { } 안의 코드도 다시 토큰으로 잘라요. */
  function lexString(src, start, prefix, q, to, cfg, out, state) {
    let p = start + prefix.length;
    const triple = !!cfg.tripleQuotes && src.startsWith(q + q + q, p);
    const delim = triple ? q + q + q : q;
    const isF = /[fF]/.test(prefix);
    p += delim.length;
    const bodyStart = p;
    let bodyEnd = -1;
    let end = -1;

    while (p < to) {
      const ch = src[p];
      if (ch === '\\') { p += 2; continue; }
      if (!triple && ch === '\n') break;
      if (src.startsWith(delim, p)) { bodyEnd = p; end = p + delim.length; break; }
      p++;
    }
    let unterminated = false;
    if (bodyEnd < 0) {
      unterminated = true;
      bodyEnd = Math.min(p, to);
      end = bodyEnd;
    }

    const base = { triple, prefix, quote: q, unterminated, char: !cfg.tripleQuotes && q === "'" };

    if (!isF) {
      out.push(Object.assign({ type: 'string', text: src.slice(start, end), start, end }, base));
      return end;
    }

    // ---- f-문자열: "글자 {코드} 글자" 를 조각내기 ----
    const group = ++state.fGroup;
    const pushPiece = (s, e) => {
      if (e > s) out.push(Object.assign({ type: 'string', text: src.slice(s, e), start: s, end: e, fGroup: group, fPiece: true }, base));
    };
    let segStart = start;
    let i = bodyStart;
    while (i < bodyEnd) {
      const ch = src[i];
      if (ch === '\\') { i += 2; continue; }
      if (ch === '{') {
        if (src[i + 1] === '{') { i += 2; continue; }
        pushPiece(segStart, i + 1);
        const exprStart = i + 1;
        const r = findFExprEnd(src, exprStart, bodyEnd);
        lexRange(src, exprStart, r.exprEnd, cfg, out, state);
        segStart = r.exprEnd;
        i = r.close + 1;
        continue;
      }
      i++;
    }
    pushPiece(segStart, end);
    return end;
  }

  /** f-문자열의 { 안쪽 코드가 어디서 끝나는지 찾기 ( :형식 이나 !변환 앞까지 ) */
  function findFExprEnd(src, s, limit) {
    let depth = 0;
    let j = s;
    while (j < limit) {
      const ch = src[j];
      if (ch === '"' || ch === "'") {
        const k = src.indexOf(ch, j + 1);
        j = k < 0 || k >= limit ? limit : k + 1;
        continue;
      }
      if ('([{'.includes(ch)) depth++;
      else if (')]'.includes(ch)) depth--;
      else if (ch === '}') {
        if (depth === 0) return { exprEnd: j, close: j };
        depth--;
      } else if (depth === 0 && (ch === ':' || (ch === '!' && src[j + 1] !== '='))) {
        const k = src.indexOf('}', j);
        const close = k < 0 || k >= limit ? limit : k;
        return { exprEnd: j, close };
      }
      j++;
    }
    return { exprEnd: limit, close: limit };
  }

  B.tokenize = tokenize;
})(typeof window !== 'undefined' ? window : globalThis);

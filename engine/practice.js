/* ==========================================================
 * 백지탈출 — engine/practice.js
 * 필사 연습용 비교·채점 엔진 (화면과 상관없는 순수 로직)
 *
 *   material(result, from, to)   연습 재료: 고른 줄 범위를 줄 단위로 정리
 *   typingTarget(mat)            ① 따라 쓰기 목표 글자 + 글자마다 종류(색)
 *   pickBlanks(mat, level, seed) ② 빈칸으로 만들 토큰 고르기
 *   makeMissions(mat)            ③ 바꿔 쓰기 미션 카드 만들기
 *   cleanInput(text)             전각 글자·안 보이는 글자 정리 (+ 어디를 고쳤는지)
 *   fixIssues(fixes)             정리한 글자가 있던 줄마다 지적 1개씩
 *   userTokens(text, lang)       사용자가 쓴 코드를 토큰으로
 *   grade(groups, lang, mode)    ③④ 채점: 토큰 정렬 비교 + 이름 1:1 매핑 검사
 *   indentIssues(mat, userRes)   ③ Python 들여쓰기 비교
 *
 * 나중에 힌트 디버깅에서도 grade / align 을 그대로 재사용할 수 있어요.
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;
  const { esc, josa } = B.util;

  const ICON = { syntax: '🟦', tool: '🟪', name: '🟨', value: '🟩', sym: '🔣' };
  const LABEL = { syntax: '문법', tool: '도구', name: '이름', value: '값', sym: '기호' };
  // ② 어려움 단계에서 빈칸으로 만들 기호
  const PUNCT = new Set(['(', ')', '[', ']', '{', '}', ':', ';', ',', '.', '->']);

  /** 토큰의 '자리 종류': 문법 / 도구 / 이름 / 값 / 기호 */
  function slotCat(t) {
    if (t.cat === 'syntax' || t.cat === 'tool' || t.cat === 'name' || t.cat === 'value') return t.cat;
    return 'sym';
  }

  /* ---------- 연습 재료 ---------- */
  function tokensByLine(result) {
    if (result._byLine) return result._byLine;
    const by = result.lines.map(() => []);
    for (const t of result.tokens) {
      if (t.type === 'nl') continue;
      for (let l = t.line; l <= t.endLine; l++) if (by[l]) by[l].push(t);
    }
    result._byLine = by;
    return by;
  }

  /**
   * 고른 줄 범위(0부터 세는 from~to)를 줄마다 정리해요.
   * kind: code 코드 줄 / comment 메모만 있는 줄 / blank 빈 줄 / given 여러 줄짜리 글자·메모가 걸친 줄
   */
  function material(result, from, to) {
    const last = result.lines.length - 1;
    from = Math.max(0, Math.min(from, last));
    to = Math.max(from, Math.min(to, last));
    const by = tokensByLine(result);
    const lines = [];
    const seen = new Set();
    const sig = [];
    for (let i = from; i <= to; i++) {
      const L = result.lines[i];
      const toks = by[i] || [];
      const code = toks.filter((t) => t.k != null && t.cat !== 'comment');
      const multi = toks.some((t) => t.type !== 'ws' && (t.start < L.start || t.end > L.end));
      let kind;
      if (!L.text.trim()) kind = 'blank';
      else if (!code.length) kind = 'comment';
      else if (multi) kind = 'given';
      else kind = 'code';
      lines.push({ idx: i, no: i + 1, text: L.text, kind, toks, sig: code, notes: L.notes, warns: L.warns, indent: L.indent, start: L.start, end: L.end });
      code.forEach((t) => { if (!seen.has(t.i)) { seen.add(t.i); sig.push(t); } });
    }
    return { result, lang: result.lang, from, to, lines, text: lines.map((l) => l.text).join('\n'), sig };
  }

  /* ---------- ① 따라 쓰기 목표 ---------- */
  /**
   * 코드 줄만 골라서 [{ no, text, cats[], words[] }] 로 만들어요.
   * - 줄 끝 메모(주석)와 줄 끝 공백은 빼요
   * - 탭은 스페이스 4칸으로 바꿔요 (Tab 키 = 4칸)
   * - cats[c]: 그 글자의 종류 (syntax/tool/name/value/sym/indent/space)
   */
  function typingTarget(mat) {
    const out = [];
    for (const L of mat.lines) {
      if (L.kind !== 'code' && L.kind !== 'given') continue;
      const src = mat.result.src;
      let text = '';
      const cats = [];
      const words = [];
      let indentPhase = true;
      for (let pos = L.start; pos < L.end; pos++) {
        const tok = L.toks.find((t) => t.start <= pos && pos < t.end);
        if (tok && tok.type === 'comment') break; // 줄 끝 메모는 따라 쓰지 않아요
        const ch = src[pos];
        let cat;
        if (!tok || tok.type === 'ws') cat = indentPhase ? 'indent' : 'space';
        else { cat = slotCat(tok); indentPhase = false; }
        const word = tok && tok.type !== 'ws' ? tok.text : '';
        if (ch === '\t') {
          for (let k = 0; k < 4; k++) { text += ' '; cats.push(cat); words.push(word); }
        } else {
          text += ch;
          cats.push(cat);
          words.push(word);
        }
      }
      const trimmed = text.replace(/\s+$/, '');
      if (!trimmed) continue;
      out.push({ no: L.no, idx: L.idx, text: trimmed, cats: cats.slice(0, trimmed.length), words: words.slice(0, trimmed.length), notes: L.notes });
    }
    return out;
  }

  /* ---------- ② 빈칸 고르기 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h >>> 0;
  }
  function pickSome(arr, ratio, min, max, rng) {
    const pool = arr.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const n = Math.min(pool.length, Math.max(min, Math.min(max, Math.ceil(pool.length * ratio))));
    return pool.slice(0, n);
  }

  /** level: easy(🟪 일부) / normal(🟦+🟪 절반) / hard(🟦+🟪 전부 + 기호) → 빈칸 토큰 index 의 Set */
  function pickBlanks(mat, level, seed) {
    const rng = mulberry32(hashStr(String(seed)));
    const single = mat.sig.filter((t) => t.line === t.endLine && mat.lines.some((l) => l.idx === t.line && (l.kind === 'code' || l.kind === 'given')));
    const kw = single.filter((t) => t.cat === 'syntax' || t.cat === 'tool');
    const tools = kw.filter((t) => t.cat === 'tool');
    let chosen;
    if (level === 'easy') chosen = pickSome(tools.length ? tools : kw, 0.5, 1, 8, rng);
    else if (level === 'hard') chosen = kw.concat(single.filter((t) => t.type === 'op' && PUNCT.has(t.text)));
    else chosen = pickSome(kw, 0.5, 1, 14, rng);
    return new Set(chosen.map((t) => t.i));
  }

  /* ---------- ③ 바꿔 쓰기 미션 ---------- */
  function makeMissions(mat) {
    const { result } = mat;
    const missions = [];
    // 🟨 이름: 이 범위 안에서 많이 쓰인, 코드 안에서 만든 이름
    const counts = new Map();
    for (const t of mat.sig) {
      if (t.cat !== 'name' || t.type !== 'ident') continue;
      const key = B.nameKey(t);
      const e = result.names.get(key);
      if (!e || !e.defined) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    // 한 글자 이름(i, n …)보다 뜻이 있는 이름을 먼저, 그다음 많이 쓰인 순서
    const names = [...counts.entries()].sort((a, b) => {
      const la = a[0].replace('.', '').length > 1 ? 1 : 0;
      const lb = b[0].replace('.', '').length > 1 ? 1 : 0;
      return lb - la || b[1] - a[1] || (a[0] > b[0] ? 1 : -1);
    });
    names.slice(0, 2).forEach(([key, n]) => {
      const e = result.names.get(key);
      missions.push({ type: 'name', key, name: e.name, count: n, field: e.isField });
    });
    // 🟩 값: 숫자 하나 (range(…) 안의 숫자를 먼저), 이름 미션이 적으면 글자도 하나
    // 바꿔보기 좋은 숫자 고르기: range 끝값 → for 조건의 숫자 → = 로 넣는 숫자 → 도구에 넣는 숫자
    // (return 0 같은 '보고용' 숫자는 빼요)
    const X = result.X;
    const callee = (t) => (t.encl && t.encl.text === '(' ? X.prev(t.encl) : null);
    const score = (t) => {
      const p = X.prev(t);
      const c = callee(t);
      if (X.isWord(p, 'return') || (p && p.text === '-' && X.isWord(X.prev(p), 'return'))) return -1;
      if (c && c.text === 'range') return 50 + t.k / 1e6;
      if (c && c.text === 'for' && p && ['<', '<=', '>', '>=', '!='].includes(p.text)) return 40;
      if (p && p.text === '=' && t.text !== '0') return 30; // total = 0 같은 '세기 시작 값'은 뒤로
      if (c && c.type === 'ident') return 20 + t.k / 1e6;
      return 10 + t.k / 1e6;
    };
    const nums = mat.sig.filter((t) => t.type === 'number' && score(t) > 0).sort((a, b) => score(b) - score(a));
    const num = nums[0];
    if (num) missions.push({ type: 'value', kind: 'number', tok: num, context: callContext(num, result) });
    if (missions.length < 3) {
      const str = mat.sig.find((t) => t.type === 'string' && !t.fPiece && t.text.length > 2 && !(t.role === 'userheader'));
      if (str) missions.push({ type: 'value', kind: 'string', tok: str });
    }
    return missions.map((m, i) => Object.assign(m, { id: i + 1 }));
  }

  function callContext(t, result) {
    const open = t.encl;
    if (!open || open.text !== '(' || !open.match) return null;
    const fn = result.X.prev(open);
    if (!fn || fn.type !== 'ident') return null;
    const text = result.src.slice(fn.start, open.match.end).replace(/\s+/g, ' ');
    return text.length > 30 ? null : text;
  }

  /* ---------- 사용자 입력 정리: 전각 글자 · 안 보이는 글자 ---------- */
  // 폭 0 글자(눈에 안 보임): 지워요
  const ZERO_WIDTH = /[\u200B\u200C\u200D\u2060\uFEFF]/;
  /** 한 글자가 '고쳐야 하는 글자'면 { to: 바꿀 글자, kind } 를, 아니면 null */
  function cleanChar(ch) {
    const c = ch.charCodeAt(0);
    if (c >= 0xff01 && c <= 0xff5e) return { to: String.fromCharCode(c - 0xfee0), kind: 'fullwidth' }; // ＃ → #
    if (c === 0x3000) return { to: ' ', kind: 'fullspace' };   // 전각 공백
    if (c === 0x00a0) return { to: ' ', kind: 'invisible' };   // 줄바꿈 없는 공백(웹에서 복사)
    if (ZERO_WIDTH.test(ch)) return { to: '', kind: 'invisible' };
    return null;
  }
  /**
   * 채점 전에 사용자 입력을 정리해요.
   * 결과: { text: 정리된 글자, fixes: [{ kind, ch, to, line }] }  (line: 0부터 센 줄 번호)
   */
  function cleanInput(text) {
    let out = '';
    let line = 0;
    const fixes = [];
    for (const ch of String(text)) {
      if (ch === '\n') line++;
      const f = cleanChar(ch);
      if (!f) { out += ch; continue; }
      fixes.push({ kind: f.kind, ch, to: f.to, line });
      out += f.to;
    }
    return { text: out, fixes };
  }
  /** 고친 글자 안내 문장 (한 글자 기준) */
  function fixMessage(f) {
    if (f.kind === 'fullwidth') {
      return `<b>${esc(f.ch)}</b>는 한글 자판의 전각 글자예요. 컴퓨터는 <b>${esc(f.to)}</b> 와 다른 글자로 봐요. 한/영 키로 영문 상태에서 다시 쳐보세요.`;
    }
    if (f.kind === 'fullspace') {
      return '전각 공백(한글 자판의 넓은 띄어쓰기)이 있어요. 컴퓨터는 일반 띄어쓰기와 다른 글자로 봐요. 한/영 키로 영문 상태에서 다시 쳐보세요.';
    }
    return '눈에 안 보이는 글자가 섞여 있어요. 복사해온 글자일 수 있어요. 이 줄을 지우고 직접 다시 쳐보세요.';
  }
  /** 정리한 글자가 있던 줄마다 지적을 딱 1개씩 (줄 번호에 baseLine 을 더해요) */
  function fixIssues(fixes, baseLine) {
    // 한 줄에 여러 종류가 섞여 있으면 전각 글자 안내를 먼저 (가장 고치기 쉬운 원인이라서)
    const RANK = { fullwidth: 0, fullspace: 1, invisible: 2 };
    const best = new Map();
    for (const f of fixes) {
      const cur = best.get(f.line);
      if (!cur || RANK[f.kind] < RANK[cur.kind]) best.set(f.line, f);
    }
    return [...best.values()].sort((a, b) => a.line - b.line)
      .map((f) => ({ kind: 'cleaned', line: f.line + (baseLine || 0), cat: 'sym', html: '⌨️ ' + fixMessage(f) }));
  }

  /* ---------- 사용자 코드 → 토큰 ---------- */
  function userTokens(text, lang) {
    const res = B.analyze(text, lang);
    return { res, toks: res.sig.filter((t) => t.cat !== 'comment') };
  }

  /* ---------- 토큰 줄 맞추기 (편집 거리) ---------- */
  /** O(원본) 와 U(사용자) 를 가장 적게 고치는 방향으로 짝지어요 → [{op:'ok'|'sub'|'del'|'ins', o, u}] */
  function align(O, U, match) {
    const n = O.length;
    const m = U.length;
    const dp = [];
    for (let i = 0; i <= n; i++) { dp.push(new Int32Array(m + 1)); dp[i][0] = i; }
    for (let j = 0; j <= m; j++) dp[0][j] = j;
    const ok = [];
    for (let i = 1; i <= n; i++) {
      ok.push(new Uint8Array(m + 1));
      for (let j = 1; j <= m; j++) {
        const same = match(O[i - 1], U[j - 1]);
        ok[i - 1][j] = same ? 1 : 0;
        dp[i][j] = Math.min(dp[i - 1][j - 1] + (same ? 0 : 1), dp[i - 1][j] + 1, dp[i][j - 1] + 1);
      }
    }
    const ops = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0) {
        const same = ok[i - 1][j] === 1;
        if (dp[i][j] === dp[i - 1][j - 1] + (same ? 0 : 1)) {
          ops.push({ op: same ? 'ok' : 'sub', o: O[i - 1], u: U[j - 1] });
          i--; j--;
          continue;
        }
      }
      if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) { ops.push({ op: 'del', o: O[i - 1] }); i--; continue; }
      ops.push({ op: 'ins', u: U[j - 1] });
      j--;
    }
    return ops.reverse();
  }

  /**
   * 자리마다 '맞다'고 볼 조건
   *  rewrite(③): 🟨 이름은 아무 이름이나(일관성은 따로 검사), 🟩 값은 같은 종류면 OK
   *  solo(④)   : 🟨 이름은 아무 이름이나, 🟩 숫자는 똑같이, 글자(따옴표 안)는 자유
   *  exact     : 전부 똑같이
   */
  function slotMatch(o, u, mode) {
    const sc = slotCat(o);
    if (sc === 'name' && o.type === 'ident') return u.type === 'ident' && (mode === 'exact' ? o.text === u.text : true);
    // C 에선 'A'(글자 하나 char) 와 "A"(문자열) 가 다른 종류예요. (Python 은 둘 다 문자열이라 o.char 가 없어요)
    if (o.type === 'string') return u.type === 'string' && !!o.char === !!u.char && (mode === 'exact' ? o.text === u.text : true);
    if (o.type === 'number') return u.type === 'number' && (mode === 'rewrite' ? true : o.text === u.text);
    if (o.type === 'directive') return u.type === 'directive' && u.word === o.word;
    if (o.type === 'header') return u.type === 'header' && u.text.replace(/\s/g, '') === o.text.replace(/\s/g, '');
    return o.text === u.text && u.type !== 'string';
  }

  const H = {
    chip: (cat, s) => `<span class="chip c-${cat === 'sym' ? 'op' : cat}">${esc(s)}</span>`,
    code: (s) => `<code class="frag">${esc(s)}</code>`,
  };
  const shown = (t) => (t.type === 'directive' ? t.word : t.text.length > 24 ? t.text.slice(0, 22) + '…' : t.text);

  function issueFromOp(op) {
    const { o, u } = op;
    if (op.op === 'sub') {
      const sc = slotCat(o);
      if (o.type === 'string' && u.type === 'string' && !!o.char !== !!u.char) {
        const html = o.char
          ? `🟩 ${H.chip('value', shown(o))}는 작은따옴표 <b>글자(char)</b> 자리예요. C에선 큰따옴표 ${H.code(shown(u))}는 문자열이라 다른 종류예요.`
          : `🟩 ${H.chip('value', shown(o))}는 큰따옴표 <b>문자열</b> 자리예요. C에선 작은따옴표 ${H.code(shown(u))}는 글자 하나(char)라 다른 종류예요.`;
        return { kind: 'wrong', o, u, cat: 'value', html };
      }
      const where = sc === 'name' ? `🟨 이름 자리(${H.chip('name', shown(o))})` : sc === 'value' ? `🟩 값 ${H.chip('value', shown(o))} 자리` : `${ICON[sc]} ${H.chip(sc, shown(o))} 자리`;
      return { kind: 'wrong', o, u, cat: sc, html: `${where}에 ${H.code(shown(u))}${josa(shown(u), '이라고/라고')} 썼어요.` };
    }
    if (op.op === 'del') {
      const sc = slotCat(o);
      return { kind: 'missing', o, cat: sc, html: `${ICON[sc]} ${H.chip(sc, shown(o))}${josa(shown(o), '이/가')} 빠졌어요.` };
    }
    return { kind: 'extra', u, cat: 'extra', html: `원본에 없는 ${H.code(shown(u))}${josa(shown(u), '이/가')} 들어 있어요.` };
  }

  /**
   * 채점
   * groups: [{ orig: 원본 토큰[], user: 사용자 토큰[] }]  (④는 줄마다 한 묶음, ③은 통째로 한 묶음)
   * 결과: { ok, issues[{gi, kind, html, o?, u?, anchor?}], mapping[{key, old, now, uses}], valueChanges[{o,u}] }
   */
  function grade(groups, lang, mode) {
    const issues = [];
    const nameUses = new Map();
    const valueChanges = [];

    groups.forEach((g, gi) => {
      const ops = align(g.orig, g.user, (o, u) => slotMatch(o, u, mode));
      g.ops = ops;
      ops.forEach((op, oi) => {
        if (op.op === 'ok') {
          const { o, u } = op;
          if (slotCat(o) === 'name' && o.type === 'ident') {
            const key = B.nameKey(o);
            if (!nameUses.has(key)) nameUses.set(key, []);
            nameUses.get(key).push({ o, u, gi });
          } else if (o.cat === 'value' && (o.type === 'number' || o.type === 'string') && u.text !== o.text) {
            valueChanges.push({ o, u, gi });
          }
          return;
        }
        const is = issueFromOp(op);
        is.gi = gi;
        // 빠진 자리는 사용자 코드에서 바로 옆 토큰을 기준으로 위치를 알려줘요
        is.anchor = op.u || nearestUser(ops, oi);
        issues.push(is);
      });
    });

    // 🟨 이름이 1:1 로 일관되게 바뀌었는지
    const mapping = [];
    for (const [key, uses] of nameUses) {
      const old = uses[0].o.text;
      const freq = new Map();
      uses.forEach((x) => freq.set(x.u.text, (freq.get(x.u.text) || 0) + 1));
      let now = old;
      let best = 0;
      for (const [txt, n] of freq) if (txt !== old && n > best) { now = txt; best = n; }
      uses.forEach((x) => {
        if (x.u.text === now) return;
        const html = x.u.text === old
          ? `🟨 여기도 ${H.chip('name', now)}${josa(now, '으로/로')} 같이 바꿔야 해요. (원래 이름 ${H.chip('name', old)} — 같은 이름은 전부 똑같이!)`
          : `🟨 ${H.chip('name', old)}의 새 이름은 ${H.chip('name', now)}인데, 여기는 ${H.code(x.u.text)}${josa(x.u.text, '이라고/라고')} 썼어요. 같은 이름은 전부 똑같이 바꿔야 해요.`;
        issues.push({ kind: 'name-inconsistent', gi: x.gi, o: x.o, u: x.u, anchor: x.u, cat: 'name', html });
      });
      if (now !== old) {
        const msg = lang.validateName ? lang.validateName(now) : null;
        const first = uses.find((x) => x.u.text === now);
        if (msg) issues.push({ kind: 'name-invalid', gi: first.gi, u: first.u, anchor: first.u, cat: 'name', html: `🟨 새 이름 ${H.code(now)}: ${esc(msg)}` });
      }
      mapping.push({ key, old, now, uses: uses.length, field: key[0] === '.' });
    }

    // 서로 다른 이름이 같은 새 이름이 되면 상자가 섞여요
    const byNow = new Map();
    mapping.forEach((m) => { if (!byNow.has(m.now)) byNow.set(m.now, []); byNow.get(m.now).push(m); });
    for (const [now, list] of byNow) {
      const olds = [...new Set(list.map((m) => m.old))];
      if (olds.length < 2) continue;
      const use = nameUses.get(list[1].key)[0];
      issues.push({
        kind: 'name-collision', gi: use.gi, u: use.u, anchor: use.u, cat: 'name',
        html: `🟨 서로 다른 이름 ${olds.map((o) => H.chip('name', o)).join(', ')}${josa(olds[olds.length - 1], '이/가')} 모두 ${H.code(now)}${josa(now, '이/가')} 됐어요. 그러면 두 상자가 섞여버려요!`,
      });
    }

    return { ok: issues.length === 0, issues, mapping, valueChanges, groups };
  }

  function nearestUser(ops, oi) {
    for (let k = oi + 1; k < ops.length; k++) if (ops[k].u) return ops[k].u;
    for (let k = oi - 1; k >= 0; k--) if (ops[k].u) return ops[k].u;
    return null;
  }

  /* ---------- ③ Python 들여쓰기 비교 ---------- */
  function indentIssues(mat, userRes) {
    if (mat.lang.id !== 'python') return [];
    const orig = mat.lines.filter((l) => l.kind === 'code').map((l) => l.indent);
    const user = userRes.lines.filter((l) => l.hasCode && l.text.trim()).map((l) => ({ indent: l.indent, index: l.index }));
    if (orig.length !== user.length) return [];
    const rank = (arr) => { const u = [...new Set(arr)].sort((a, b) => a - b); return arr.map((v) => u.indexOf(v)); };
    const ro = rank(orig);
    const ru = rank(user.map((x) => x.indent));
    for (let k = 0; k < ro.length; k++) {
      if (ro[k] !== ru[k]) {
        return [{ kind: 'indent', line: user[k].index, cat: 'sym', html: '🔣 들여쓰기 칸이 원본과 달라졌어요. Python에선 들여쓰기도 문법이라 프로그램의 뼈대에 들어가요.' }];
      }
    }
    return [];
  }

  B.practice = { material, typingTarget, pickBlanks, makeMissions, cleanInput, cleanChar, fixMessage, fixIssues, userTokens, align, slotMatch, grade, indentIssues, slotCat, hashStr, ICON, LABEL };
})(typeof window !== 'undefined' ? window : globalThis);

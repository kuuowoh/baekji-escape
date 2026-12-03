/* ==========================================================
 * 백지탈출 — engine/debug.js
 * 🧩 힌트 디버깅: 에러를 분류하고 '힌트 사다리'(4단계)를 만드는 엔진
 *
 * 정답 코드를 통째로 주지 않고, 전공자의 디버깅 순서를 한 칸씩 따라가게 해요.
 *   힌트1 어디를 볼지 → 힌트2 무슨 종류의 문제인지(비유) → 힌트3 스스로 해볼 질문 → 힌트4 고칠 줄만 공개
 *
 *   pythonLadder(err, src, inputs)   Python 실행 에러 → 사다리
 *   timeoutLadder(src)               3초 넘게 안 끝남(무한 루프) → 사다리
 *   wrongResultLadder(src, exp, act) 에러는 없는데 결과가 다름 → 사다리
 *   diffOutput(expected, actual)     기대 결과와 실제 결과 비교
 *   addTrace(src)                    반복문 안에 print 를 임시로 넣은 코드 만들기
 *   staticProblems(result)           실행 없이 코드만 보고 찾은 문제들 (C, 또는 Python 오프라인)
 *   translate(type, msg)             에러 메시지 한국어 풀이
 *   examples                         버그 예제
 *
 * 1단계 analyzer 의 경고(warnInfo)를 그대로 재사용해요.
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;
  const { esc, josa, levenshtein } = B.util;

  const H = {
    name: (s) => `<span class="chip c-name">${esc(s)}</span>`,
    tool: (s) => `<span class="chip c-tool">${esc(s)}</span>`,
    syn: (s) => `<span class="chip c-syntax">${esc(s)}</span>`,
    val: (s) => `<span class="chip c-value">${esc(s)}</span>`,
    code: (s) => `<code class="frag">${esc(s)}</code>`,
    err: (s) => `<span class="chip c-err">${esc(s)}</span>`,
  };
  const LABELS = ['어디를 볼까?', '무슨 종류의 문제일까?', '스스로 물어보기', '답 공개'];
  const TYPE_KO = { int: '정수', float: '소수', str: '글자', list: '리스트(줄 세운 상자들)', dict: '사전', bool: '참/거짓', NoneType: '없음(None)', tuple: '튜플', set: '집합', function: '레시피(함수)', type: '틀(클래스)' };

  /* ---------- 작은 도우미 ---------- */
  const lineOf = (src, n) => (String(src).split('\n')[n - 1] || '');
  const indentOf = (text) => (/^[ \t]*/.exec(text) || [''])[0];
  const lineToks = (res, n) => res.sig.filter((t) => t.line === n - 1);
  const isOp = (t, ...ops) => !!t && t.type === 'op' && ops.includes(t.text);

  /** 줄의 '코드 끝'(줄 끝 메모 앞) 위치에 글자 넣기 */
  function appendAtCodeEnd(res, n, add) {
    const text = lineOf(res.src, n);
    const toks = lineToks(res, n);
    if (!toks.length) return text + add;
    const last = toks[toks.length - 1];
    const col = last.end - res.lines[n - 1].start;
    return text.slice(0, col) + add + text.slice(col);
  }
  /** 줄 안의 이름 토큰(문자열·메모 밖)만 바꾸기 */
  function replaceIdentInLine(res, n, from, to) {
    const L = res.lines[n - 1];
    let text = L.text;
    const toks = lineToks(res, n).filter((t) => t.type === 'ident' && t.text === from).reverse();
    toks.forEach((t) => { const c = t.start - L.start; text = text.slice(0, c) + to + text.slice(c + from.length); });
    return text;
  }
  function closest(word, list, limit) {
    let best = null;
    for (const w of list) {
      if (!w || w === word) continue;
      const d = levenshtein(word.toLowerCase(), w.toLowerCase());
      const lim = limit != null ? limit : word.length <= 4 ? 1 : 2;
      if (d <= lim && (!best || d < best.d)) best = { w, d };
    }
    return best && best.w;
  }
  const typeKo = (t) => (TYPE_KO[t] ? `${TYPE_KO[t]}(${t})` : t);

  /** 고칠 줄 정보 → 힌트4 HTML */
  /** 줄 앞 공백을 눈에 보이게: Tab → ⇥, 스페이스 → · */
  function showWs(text) {
    const m = /^[ \t]*/.exec(text);
    const lead = [...m[0]].map((ch) => (ch === '\t' ? '<span class="ws-tab">⇥</span>' : '<span class="ws-sp">·</span>')).join('');
    return lead + esc(text.slice(m[0].length));
  }
  function fixLineHtml(l, cls, sign, ws) {
    const o = typeof l === 'string' ? { text: l } : l;
    const body = ws ? showWs(o.text) : esc(o.text);
    const tag = o.tag ? `<span class="fix-tag">${esc(o.tag)}</span>` : '';
    return `<div class="fix-line ${o.ctx ? 'ctx' : cls}"><span class="sg">${o.ctx ? ' ' : sign}</span>${tag}<code>${body || ' '}</code></div>`;
  }
  function fixHtml(fix, verb) {
    const v = verb || '실행';
    if (!fix) return '정답 줄을 정해 드리기 어려운 경우예요. 위 힌트를 따라 직접 찾아보세요.';
    let html = '';
    if (fix.line) html += `<div class="fix-head">고칠 줄: <b>${fix.line}번째 줄</b>${fix.where ? ' ' + esc(fix.where) : ''}</div>`;
    if ((fix.before && fix.before.length) || (fix.after && fix.after.length)) {
      html += '<div class="fix-box">';
      (fix.before || []).forEach((l) => { html += fixLineHtml(l, 'del', '−', fix.showWs); });
      (fix.after || []).forEach((l) => { html += fixLineHtml(l, 'add', '+', fix.showWs); });
      html += '</div>';
      if (fix.showWs) html += '<p class="pr-small">⇥ = Tab, · = 스페이스 한 칸 (눈에 보이게 표시만 한 거예요)</p>';
    }
    if (fix.note) html += `<p class="fix-note">${fix.note}</p>`;
    html += `<p class="pr-small">코드 전체를 대신 고치지 않아요. 이 부분만 직접 고친 뒤 다시 ${v}해 보세요.</p>`;
    return html;
  }

  function ladder(o) {
    return {
      kind: o.kind, type: o.type, title: o.title, line: o.line || null, focus: o.focus || [],
      msgKo: o.msgKo || '', compiler: o.compiler || '', compilerNote: o.compilerNote || '',
      fix: o.fix || null,
      verb: o.verb || '실행',
      hints: [o.h1, o.h2, o.h3, fixHtml(o.fix, o.verb)].map((html, i) => ({ label: LABELS[i], html })),
    };
  }

  /* ---------- 에러 메시지 한국어 풀이 ---------- */
  const TR = [
    [/^name '(.+)' is not defined/, (m) => `'${m[1]}'라는 이름은 만든 적이 없어요`],
    [/^cannot access local variable '(.+)'/, (m) => `레시피 안의 '${m[1]}' 상자에 값을 넣기 전에 꺼내 쓰려 했어요`],
    [/^expected ':'/, () => '여기에 콜론(:)이 있어야 해요'],
    [/^'(.)' was never closed/, (m) => `'${m[1]}'를 열고 닫지 않았어요`],
    [/^unmatched '(.)'/, (m) => `닫는 '${m[1]}'의 짝(여는 괄호)이 없어요`],
    [/Maybe you meant '==' or ':=' instead of '='/, () => '문법이 틀렸어요. 같은지 비교하려면 = 대신 == 를 써요'],
    [/^unterminated (triple-quoted )?string literal/, () => '글자(문자열)의 따옴표가 닫히지 않았어요'],
    [/^expected an indented block after '(\w+)' statement on line (\d+)/, (m) => `${m[2]}번째 줄 ${m[1]} 문장 다음에는 들여쓴 줄이 있어야 해요`],
    [/^expected an indented block/, () => '여기에 들여쓴 줄이 있어야 해요'],
    [/^unexpected indent/, () => '여기서 갑자기 들여쓰기가 생겼어요'],
    [/^unindent does not match any outer indentation level/, () => '내어쓰기 위치가 바깥 줄들과 맞지 않아요'],
    [/^invalid character '(.)'/, (m) => `'${m[1]}'는 코드에 쓸 수 없는 글자예요 (한글 자판의 전각 기호일 수 있어요)`],
    [/^invalid non-printable character/, () => '눈에 안 보이는 특수 글자가 섞여 있어요'],
    [/^Missing parentheses in call to 'print'/, () => 'print 뒤에 괄호 ( )가 빠졌어요'],
    [/^invalid syntax/, () => '문법(맞춤법)이 틀렸어요'],
    [/^can only concatenate str \(not "(\w+)"\) to str/, (m) => `글자(str)에는 글자만 이어 붙일 수 있어요. ${m[1]}는 안 돼요`],
    [/^unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'/, (m) => `${typeKo(m[2])}와 ${typeKo(m[3])}는 ${m[1]} 로 계산할 수 없어요`],
    [/^'(.+)' not supported between instances of '(\w+)' and '(\w+)'/, (m) => `${typeKo(m[2])}와 ${typeKo(m[3])}는 ${m[1]} 로 비교할 수 없어요`],
    [/^(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/, (m) => `${m[1]} 레시피의 재료는 ${m[2]}개인데 ${m[3]}개를 넣었어요`],
    [/^'(\w+)' object is not subscriptable/, (m) => `${typeKo(m[1])}에는 칸 번호 [ ]를 쓸 수 없어요`],
    [/^'(\w+)' object is not iterable/, (m) => `${typeKo(m[1])}는 for로 하나씩 꺼낼 수 없어요`],
    [/^'(\w+)' object is not callable/, (m) => `${typeKo(m[1])}는 레시피가 아니라서 ( )로 부를 수 없어요`],
    [/^object of type '(\w+)' has no len\(\)/, (m) => `${typeKo(m[1])}는 길이(len)를 잴 수 없어요`],
    [/index out of range/, () => '칸 번호가 범위를 벗어났어요 (없는 칸을 불렀어요)'],
    [/division by zero|division or modulo by zero/, () => '0으로 나눴어요'],
    [/^invalid literal for int\(\) with base 10: (.+)/, (m) => `${m[1]}는 정수로 바꿀 수 없는 글자예요`],
    [/^could not convert string to float: (.+)/, (m) => `${m[1]}는 소수로 바꿀 수 없는 글자예요`],
    [/^'(\w+)' object has no attribute '(\w+)'/, (m) => `${typeKo(m[1])}에는 ${m[2]}라는 도구(속성)가 없어요`],
    [/maximum recursion depth exceeded/, () => '레시피가 자기 자신을 너무 많이 불렀어요'],
  ];
  function translate(type, msg) {
    if (type === 'KeyError') return `사전에 ${msg}라는 열쇠(key)가 없어요`;
    if (type === 'InputEnd') return 'input()이 읽을 입력값이 더 없어요';
    for (const [re, fn] of TR) { const m = re.exec(msg || ''); if (m) return fn(m); }
    return '';
  }

  /* ---------- 문제 종류별 비유 (1단계 비유와 같게) ---------- */
  const KIND = {
    NameError: '🟨 <b>NameError</b> = 이름표가 안 붙은 상자를 부른 거예요. 컴퓨터는 그런 이름의 상자를 본 적이 없대요.',
    UnboundLocalError: '🟨 <b>UnboundLocalError</b> = 레시피(함수) 안에서 상자에 값을 넣기 전에 먼저 꺼내 쓰려 한 거예요.',
    SyntaxError: '📏 <b>SyntaxError</b> = 문법(맞춤법)을 어긴 거예요. 컴퓨터는 코드를 읽다가 멈춰서, <b>한 줄도 실행하지 않았어요.</b>',
    IndentationError: '📏 <b>IndentationError</b> = 들여쓰기(줄 앞 칸)가 맞지 않는 거예요. 파이썬은 들여쓰기로 "어느 묶음에 속한 줄인지"를 구분해요.',
    TabError: '📏 <b>TabError</b> = 들여쓰기에 탭과 스페이스가 섞였어요. 파이썬 눈에는 칸 수가 달라 보여요.',
    TypeError: '🧪 <b>TypeError</b> = 종류가 다른 것끼리 계산하려 한 거예요. 글자 상자와 숫자 상자는 그냥 더할 수 없어요. ("사과" + 3 = ?)',
    ValueError: '🔢 <b>ValueError</b> = 종류는 맞는데 값이 이상한 거예요. int()는 글자를 숫자로 바꾸는 변환기인데, 숫자 모양이 아닌 글자는 바꿀 수 없어요.',
    IndexError: '🎫 <b>IndexError</b> = 없는 칸 번호를 부른 거예요. 줄 세운 상자들(리스트)의 칸 번호는 <b>0번부터</b>라서, N칸짜리면 0번부터 N-1번까지만 있어요.',
    ZeroDivisionError: '🍬 <b>ZeroDivisionError</b> = 0으로 나누려 한 거예요. 사탕 10개를 0명에게 나눠줄 수는 없죠.',
    KeyError: '🗝️ <b>KeyError</b> = 사전에 없는 열쇠로 사물함을 열려고 한 거예요.',
    AttributeError: '🔧 <b>AttributeError</b> = 상자에 없는 도구를 점(.)으로 꺼내려 한 거예요. 상자 종류마다 가진 도구가 달라요.',
    RecursionError: '🪞 <b>RecursionError</b> = 레시피가 자기 자신을 끝없이 불렀어요. 거울 속의 거울처럼요.',
    Timeout: '🔁 <b>끝나지 않는 반복(무한 루프)</b>일 수 있어요. "배고픈 동안 계속 먹기"인데 배가 영원히 안 부른 거예요 — 조건이 계속 참이라 반복이 안 끝나요.',
    InputEnd: '🪟 input()은 질문하고 대답을 기다리는 창구예요. 그런데 미리 적어둔 대답이 다 떨어졌어요.',
    other: '📜 에러 메시지 <b>마지막 줄의 영어 단어</b>가 문제 종류예요. 처음 보는 에러여도 그 줄을 그대로 읽어 보면 힌트가 들어 있어요.',
  };

  function whereHint(err, typeChip) {
    if (!err.line) return `에러 메시지 마지막 줄을 보세요. ${typeChip}라고 적혀 있어요.`;
    let s = `<b>${err.line}번째 줄</b>을 보세요. 에러 메시지 마지막 줄에 ${typeChip}라고 적혀 있어요.`;
    if (err.frames && err.frames.length > 1) s += ' (File 줄이 여러 개면 <b>맨 아래 File 줄</b>이 진짜 문제가 난 곳이에요. 위쪽은 "여기서 불렀더니 → 거기로 갔다"는 길 안내예요.)';
    return s;
  }

  /* =====================================================
   * Python 실행 에러 → 힌트 사다리
   * err: py-runner 결과 { type, msg, line, func, frames, locals }
   * ===================================================== */
  function pythonLadder(err, src) {
    const lang = B.languages.python;
    const res = B.analyze(src, lang);
    const type = err.type || 'Error';
    const msg = err.msg || '';
    const n = err.line;
    const text = n ? lineOf(src, n) : '';
    const typeChip = H.err(type === 'InputEnd' ? 'EOFError' : type);
    const loc = (name) => (err.locals || []).find((l) => l.name === name);
    const usedHere = n ? [...new Set(lineToks(res, n).filter((t) => t.type === 'ident' && t.cat === 'name').map((t) => t.text))] : [];
    const base = { type, line: n, msgKo: translate(type, msg), focus: usedHere, h1: whereHint(err, typeChip), h2: KIND[type] || KIND.other };

    /* --- 문법 에러들 --- */
    if (type === 'SyntaxError' || type === 'IndentationError' || type === 'TabError') {
      const allLines = String(src).split('\n');
      const tabLines = allLines.map((t, i) => ({ t, n: i + 1 })).filter((x) => /^[ \t]*\t/.test(x.t) && x.t.trim());
      const spaceLines = allLines.filter((t) => /^ +\S/.test(t));
      if (type === 'TabError' || /inconsistent use of tabs and spaces/.test(msg) || (type === 'IndentationError' && /unindent does not match|unexpected indent/.test(msg) && spaceLines.length && tabLines.some((x) => n && Math.abs(x.n - n) <= 3))) {
        const toSpaces = (t) => t.replace(/^[ \t]+/, (ws) => ws.replace(/\t/g, '    '));
        // 고칠 줄: 에러 줄 + 그 근처(앞뒤 3줄)의 Tab 줄들
        const near = tabLines.filter((x) => n && Math.abs(x.n - n) <= 3).slice(0, 3).map((x) => x.n);
        const fixLines = near.length ? near : (n ? [n] : []);
        const ctxLine = n && !fixLines.includes(n) ? n : null; // 에러 줄이 스페이스 줄이면 '그대로'로 같이 보여줘요
        return ladder(Object.assign(base, {
          kind: 'tab-mix', title: 'Tab과 스페이스 섞임',
          h2: KIND.TabError + '<br>Tab 한 번과 스페이스 4칸은 화면에선 똑같아 보여도, 파이썬에게는 서로 다른 글자예요. 자로 잰 칸과 눈대중 칸을 섞어 쓴 셈이에요.',
          h3: `${n ? `${n}번째 줄과 위 줄` : '이 줄과 위 줄'}의 들여쓰기, 하나는 <b>Tab</b>이고 하나는 <b>스페이스</b> 아닐까요? 눈으로는 똑같아 보여요.`,
          fix: {
            line: fixLines.join('·'), showWs: true,
            before: fixLines.map((k) => ({ text: allLines[k - 1], tag: `${k}번째 줄` })),
            after: fixLines.map((k) => ({ text: toSpaces(allLines[k - 1]), tag: `${k}번째 줄` }))
              .concat(ctxLine ? [{ text: allLines[ctxLine - 1], tag: `${ctxLine}번째 줄 (그대로)`, ctx: true }] : []),
            note: `들여쓰기를 전부 <b>스페이스 4칸</b>으로 통일해요.${tabLines.length > fixLines.length ? ` (Tab이 든 줄이 ${tabLines.length}줄 더 있어요: ${tabLines.filter((x) => !fixLines.includes(x.n)).map((x) => x.n).slice(0, 8).join(', ')}번째 줄)` : ''} 이 편집기에서는 Tab 키를 누르면 스페이스 4칸이 들어가요.`,
          },
        }));
      }
      if (/expected ':'/.test(msg)) {
        return ladder(Object.assign(base, {
          kind: 'colon', title: '콜론(:) 빠짐',
          h2: KIND.SyntaxError + '<br>콜론(:)은 "여기부터 아래 들여쓴 줄이 이 문장에 속해요"라는 표시예요. 갈림길 표지판 뒤에 "이쪽 길로" 안내가 빠진 셈이에요.',
          h3: `${n}번째 줄은 if·for·while·def처럼 <b>아래에 들여쓴 줄을 거느리는 문장</b>이죠? 이런 문장의 끝에는 무엇이 있어야 할까요?`,
          fix: { line: n, before: [text], after: [appendAtCodeEnd(res, n, ':')] },
        }));
      }
      const neverClosed = /'(.)' was never closed/.exec(msg);
      if (neverClosed) {
        const close = { '(': ')', '[': ']', '{': '}' }[neverClosed[1]] || ')';
        return ladder(Object.assign(base, {
          kind: 'paren', title: '괄호 짝 안 맞음',
          h2: KIND.SyntaxError + `<br>괄호는 열었으면 꼭 닫아야 해요. 상자 뚜껑(${esc(neverClosed[1])})을 열어 두고 다음 일을 시작한 셈이에요.`,
          h3: `${n}번째 줄에서 여는 괄호 ${H.code(neverClosed[1])}와 닫는 괄호 ${H.code(close)}의 개수를 손가락으로 세어 보세요. 몇 개씩인가요?`,
          fix: { line: n, before: [text], after: [appendAtCodeEnd(res, n, close)], note: '보통은 줄 끝에서 닫지만, 어디서 닫아야 뜻이 맞는지도 한 번 생각해 보세요.' },
        }));
      }
      if (/unmatched '(.)'/.test(msg)) {
        return ladder(Object.assign(base, {
          kind: 'paren-extra', title: '닫는 괄호가 남음',
          h2: KIND.SyntaxError + '<br>닫는 괄호가 여는 괄호보다 많아요. 열지도 않은 상자 뚜껑을 닫으려는 셈이에요.',
          h3: `${n}번째 줄의 여는 괄호와 닫는 괄호 개수를 세어 보세요. 어느 쪽이 더 많은가요?`,
          fix: { line: n, note: '남는 닫는 괄호 하나를 지워요. (어느 괄호가 남는지는 짝을 맞춰 보며 찾아보세요)' },
        }));
      }
      if (/Maybe you meant '==' or ':='/.test(msg) || (/invalid syntax/.test(msg) && /^\s*(if|elif|while)\b[^=]*[^=!<>]=[^=]/.test(text))) {
        const fixed = text.replace(/([^=!<>])=([^=])/, '$1==$2');
        return ladder(Object.assign(base, {
          kind: 'eq', title: '= 와 == 헷갈림',
          h2: KIND.SyntaxError + '<br><b>=</b> 는 "상자에 넣기", <b>==</b> 는 "같은지 비교하기"예요. 갈림길 표지판에서 비교해야 하는데 상자에 넣으려고 한 거예요.',
          h3: `${n}번째 줄은 상자에 값을 <b>넣고</b> 싶은 걸까요, 같은지 <b>물어보고</b> 싶은 걸까요? 물어볼 때 쓰는 기호는 무엇이었죠?`,
          fix: { line: n, before: [text], after: [fixed] },
        }));
      }
      if (/unterminated (triple-quoted )?string literal/.test(msg)) {
        const qm = /(["'])(?:(?!\1).)*$/.exec(text);
        const q = qm ? qm[1] : '"';
        const before = text.replace(/\s+$/, '');
        const after = /\)$/.test(before) ? before.replace(/\)$/, q + ')') : before + q;
        return ladder(Object.assign(base, {
          kind: 'quote', title: '따옴표 안 닫힘',
          h2: KIND.SyntaxError + '<br>따옴표는 "여기부터 여기까지가 글자예요"라고 감싸는 포장지예요. 포장지를 열기만 하고 닫지 않았어요.',
          h3: `${n}번째 줄에서 글자를 시작한 따옴표 ${H.code(q)}를 찾아보세요. 글자가 끝나는 곳에도 똑같은 따옴표가 있나요?`,
          fix: { line: n, before: [text], after: [after] },
        }));
      }
      const badChar = /invalid character '(.)'/.exec(msg);
      if (badChar || /invalid non-printable character/.test(msg)) {
        const cleaned = B.practice ? B.practice.cleanInput(text).text : text;
        return ladder(Object.assign(base, {
          kind: 'fullwidth', title: '쓸 수 없는 글자',
          h2: KIND.SyntaxError + '<br>한글 자판으로 친 전각 기호나 눈에 안 보이는 글자는, 사람 눈엔 비슷해도 컴퓨터 눈에는 전혀 다른 글자예요.',
          h3: badChar
            ? `${n}번째 줄의 ${H.code(badChar[1])}, 키보드의 영문 기호와 모양이 살짝 다르지 않나요? 한/영 키가 한글 상태였을 수 있어요.`
            : `${n}번째 줄을 다른 곳에서 복사해 왔나요? 눈에 안 보이는 글자가 섞였을 수 있어요.`,
          fix: { line: n, before: [text], after: [cleaned], note: '한/영 키로 영문 상태에서 그 기호를 다시 쳐요.' },
        }));
      }
      if (/Missing parentheses in call to 'print'/.test(msg)) {
        const after = text.replace(/print\s+(.+?)\s*$/, 'print($1)');
        return ladder(Object.assign(base, {
          kind: 'print-paren', title: 'print 괄호 빠짐',
          h3: '확성기(print)로 보여줄 내용은 어디에 넣어야 했죠? 1단계 예제의 print 줄과 비교해 보세요.',
          fix: { line: n, before: [text], after: [after] },
        }));
      }
      if (/expected an indented block/.test(msg)) {
        const head = /on line (\d+)/.exec(msg);
        const headLine = head ? Number(head[1]) : n - 1;
        const headIndent = indentOf(lineOf(src, headLine));
        const want = headIndent + '    ';
        return ladder(Object.assign(base, {
          kind: 'indent-missing', title: '들여쓰기 빠짐',
          h3: `${headLine}번째 줄이 콜론(:)으로 끝났죠? 그 문장에 속한 ${n}번째 줄은 어디서부터 시작해야 할까요? 두 줄의 시작 위치를 비교해 보세요.`,
          fix: { line: n, before: [text], after: [want + text.trimStart()], note: '콜론(:) 다음 줄은 한 단계(스페이스 4칸) 안쪽에서 시작해요.' },
        }));
      }
      if (/unexpected indent/.test(msg)) {
        const prev = n > 1 ? indentOf(lineOf(src, n - 1)) : '';
        return ladder(Object.assign(base, {
          kind: 'indent-unexpected', title: '갑자기 들여쓰기',
          h3: `${n}번째 줄 위의 줄은 콜론(:)으로 끝났나요? 아니라면 ${n}번째 줄은 위 줄과 같은 위치에서 시작해야 해요.`,
          fix: { line: n, before: [text], after: [prev + text.trimStart()] },
        }));
      }
      if (/unindent does not match/.test(msg)) {
        return ladder(Object.assign(base, {
          kind: 'indent-mismatch', title: '내어쓰기 위치 어긋남',
          h3: `${n}번째 줄은 어느 묶음에 속한 줄인가요? 그 묶음의 다른 줄들과 시작 위치(스페이스 개수)가 똑같나요?`,
          fix: { line: n, note: '같은 묶음의 줄들과 스페이스 개수를 똑같이 맞춰요. (보통 4칸 단위)' },
        }));
      }
      return ladder(Object.assign(base, {
        kind: 'syntax', title: '문법 오류',
        h3: `${n}번째 줄(또는 바로 위 줄)에서 콜론·괄호·따옴표·쉼표가 빠지거나 남은 곳이 없나요? 1단계 코드 읽기 탭의 ⚠️ 알림도 참고해 보세요.`,
        fix: { line: n, note: `에러 메시지 풀이: ${esc(translate(type, msg) || msg)}` },
      }));
    }

    /* --- NameError / UnboundLocalError --- */
    if (type === 'NameError' || type === 'UnboundLocalError') {
      const m = /name '([^']+)' is not defined/.exec(msg) || /local variable '([^']+)'/.exec(msg);
      const name = m ? m[1] : '';
      const defined = [...res.names.values()].filter((e) => e.defined && !e.isField).map((e) => e.name);
      const locals = (err.locals || []).map((l) => l.name);
      if (type === 'UnboundLocalError') {
        return ladder(Object.assign(base, {
          kind: 'unbound', title: '값을 넣기 전에 사용',
          h3: `레시피(함수) 안에서 ${H.name(name)}에 값을 넣는(=) 줄이 ${n}번째 줄보다 위에 있나요? 바깥에 있는 상자를 쓰려던 거라면 그 상자를 재료(매개변수)로 넘겨줬나요?`,
          fix: { line: n, note: `${H.name(name)}에 처음 값을 넣는 줄을 이 줄보다 먼저 오게 하거나, 레시피 재료(매개변수)로 받아요.` },
        }));
      }
      if (lang.dict.modules[name]) {
        return ladder(Object.assign(base, {
          kind: 'missing-import', title: '공구함을 안 가져옴',
          h2: KIND.NameError + `<br>${H.tool(name)}는 공구함(모듈) 이름이에요. 공구함은 쓰기 전에 꺼내와야(import) 해요.`,
          h3: `맨 위에 ${H.tool(name)} 공구함을 가져오는 줄이 있나요?`,
          fix: { line: 1, where: '(맨 위에 한 줄 추가)', after: [`import ${name}`] },
        }));
      }
      const best = closest(name, defined.concat(locals)) || closest(name, Object.keys(lang.dict.builtins));
      if (best) {
        return ladder(Object.assign(base, {
          kind: 'name-typo', title: '이름 오타', focus: usedHere.concat(best),
          h3: `이 줄에서 쓴 ${H.name(name)}라는 이름, 위에서 만든 적이 있나요? 비슷한 이름으로 ${H.name(best)}${josa(best, '이/가')} 있어요. 한 글자씩 비교해 보세요.`,
          fix: { line: n, before: [text], after: [replaceIdentInLine(res, n, name, best)] },
        }));
      }
      const e = res.names.get(name);
      if (e && e.defined && e.first.line + 1 > n) {
        const defLine = e.first.line + 1;
        return ladder(Object.assign(base, {
          kind: 'name-later', title: '만들기 전에 사용',
          h3: `${H.name(name)} 상자는 <b>${defLine}번째 줄</b>에서 만들어져요. 그런데 ${n}번째 줄이 그보다 먼저 실행돼요. 상자를 만들기 전에 꺼내 쓸 수 있을까요?`,
          fix: { line: defLine, where: `→ ${n}번째 줄보다 위로 옮기기`,
            before: [{ text: lineOf(src, defLine), tag: `${defLine}번째 줄에서 빼기` }],
            after: [{ text: indentOf(lineOf(src, n)) + lineOf(src, defLine).trim(), tag: `${n}번째 줄 위에 넣기` }, { text: lineOf(src, n), tag: `${n}번째 줄 (그대로)`, ctx: true }],
            note: `${defLine}번째 줄을 지우는 게 아니라 <b>${n}번째 줄보다 위로 옮겨요</b>. 코드는 위에서 아래로 차례로 실행돼요.` },
        }));
      }
      return ladder(Object.assign(base, {
        kind: 'name-missing', title: '없는 이름',
        h3: `${H.name(name)}에 값을 넣는 줄(이름표를 붙이는 곳)이 어디 있나요? 아직 없다면 쓰기 전에 먼저 만들어야 해요. 혹시 따옴표로 감싸야 하는 <b>글자</b>는 아닌가요?`,
        fix: { line: n, note: `${n}번째 줄보다 위에 ${H.code(name + ' = 값')}처럼 상자를 먼저 만들어요. 글자를 쓰려던 거라면 ${H.code('"' + name + '"')}처럼 따옴표로 감싸요.` },
      }));
    }

    /* --- TypeError --- */
    if (type === 'TypeError') {
      const strNum = /can only concatenate str|unsupported operand type\(s\) for [+\-*/]+: '(int|float|str)' and '(int|float|str)'|not supported between instances of '(str|int)' and '(str|int)'/.test(msg);
      if (strNum) {
        // 이 줄에서 쓴 이름 중 input() 으로 받은 상자 찾기
        const inputVar = usedHere.map((v) => ({ v, d: inputDef(res, v) })).find((x) => x.d);
        if (inputVar) {
          const d = inputVar.d;
          const l = loc(inputVar.v);
          return ladder(Object.assign(base, {
            kind: 'input-str', title: 'input은 항상 글자', focus: [inputVar.v],
            h3: `${H.name(inputVar.v)}${josa(inputVar.v, '은/는')} <b>${d.line}번째 줄</b>에서 input()으로 받은 값이에요. ${l ? `아래 상자 값 표를 보면 ${H.code(l.repr)}처럼 따옴표가 붙어 있죠? ` : ''}input으로 받은 건 숫자처럼 보여도 항상 <b>글자</b>예요. 글자에 숫자를 바로 더할 수 있을까요?`,
            fix: { line: d.line, before: [d.text], after: [d.wrapped], note: '받은 글자를 int()로 숫자로 바꿔서 상자에 넣어요.' },
          }));
        }
        return ladder(Object.assign(base, {
          kind: 'type-mix', title: '글자와 숫자 섞임',
          h3: `${n}번째 줄에서 계산하는 것들 중 무엇이 <b>글자</b>이고 무엇이 <b>숫자</b>인가요? 아래 상자 값 표에서 따옴표가 붙은 값(글자)을 찾아보세요.`,
          fix: { line: n, note: '글자를 숫자로 바꾸려면 int(…), 숫자를 글자로 바꾸려면 str(…)로 감싸서 종류를 맞춰요.' },
        }));
      }
      if (/is not iterable/.test(msg)) {
        return ladder(Object.assign(base, {
          kind: 'not-iterable', title: 'for로 꺼낼 수 없는 값',
          h3: `${n}번째 줄의 for가 하나씩 꺼내려는 것은 숫자 하나인가요? "0번부터 n-1번까지 번호표"를 뽑으려면 어떤 기계(도구)가 필요했죠?`,
          fix: { line: n, note: `숫자만큼 반복하려면 ${H.code('for i in range(숫자):')}처럼 range로 번호표를 뽑아요.` },
        }));
      }
      if (/positional argument/.test(msg)) {
        return ladder(Object.assign(base, {
          kind: 'args', title: '재료 개수 안 맞음',
          h3: '레시피를 만들 때(def 줄) 재료(매개변수)를 몇 개로 정했나요? 지금 부를 때는 재료를 몇 개 넣었나요?',
          fix: { line: n, note: 'def 줄의 재료 개수와 부를 때 넣는 재료 개수를 맞춰요.' },
        }));
      }
      return ladder(Object.assign(base, {
        kind: 'type', title: '종류가 안 맞음',
        h3: `에러 메시지 풀이: <b>${esc(translate(type, msg) || msg)}</b>. 아래 상자 값 표에서 이 줄에 쓰인 상자들의 <b>종류</b>를 확인해 보세요. 예상한 종류와 같은가요?`,
        fix: { line: n, note: '상자의 종류를 맞추거나(int(), str()), 그 종류가 할 수 있는 일로 바꿔요.' },
      }));
    }

    /* --- ValueError --- */
    if (type === 'ValueError') {
      const lit = /invalid literal for int\(\) with base 10: (.+)$|could not convert string to float: (.+)$/.exec(msg);
      if (lit) {
        const val = lit[1] || lit[2];
        const fromInput = /\binput\s*\(/.test(text);
        return ladder(Object.assign(base, {
          kind: 'bad-number', title: '숫자로 못 바꾸는 글자',
          h3: `int()에 들어간 값이 ${H.code(val)}이었어요. 숫자 모양인가요? ${fromInput ? '입력값 미리 적기 칸에 무엇을 적었는지 확인해 보세요.' : '어디서 온 글자인지 따라가 보세요.'}`,
          fix: fromInput
            ? { note: `코드는 그대로 두고, <b>입력값 칸</b>의 ${H.code(val)}를 숫자(예: 17)로 바꿔서 다시 실행해 보세요. 코드에 문제가 없을 수도 있어요!` }
            : { line: n, note: `${H.code(val)} 대신 숫자 모양의 글자(예: "17")가 들어가게 고쳐요.` },
        }));
      }
      return ladder(Object.assign(base, {
        kind: 'value', title: '값이 이상함',
        h3: `에러 메시지 풀이: <b>${esc(translate(type, msg) || msg)}</b>. 아래 상자 값 표에서 이 줄에 쓰인 값이 예상과 같은지 확인해 보세요.`,
        fix: { line: n, note: '이상한 값이 어디서 왔는지 거꾸로 따라가서 고쳐요.' },
      }));
    }

    /* --- IndexError --- */
    if (type === 'IndexError') {
      const toks = lineToks(res, n);
      const sub = toks.find((t, i) => t.type === 'ident' && isOp(toks[i + 1], '[') && toks[i + 1].match);
      const cname = sub ? sub.text : '';
      const open = sub ? toks[toks.indexOf(sub) + 1] : null;
      const idxToks = open ? res.sig.slice(open.k + 1, open.match.k) : [];
      const idxText = idxToks.map((t) => t.text).join(' ');
      const idxVar = idxToks.length === 1 && idxToks[0].type === 'ident' ? idxToks[0].text : null;
      const C = loc(cname);
      const I = idxVar ? loc(idxVar) : null;
      const loop = enclosingLoop(res, n);
      let fix = C && C.len === 0
        ? { line: n, note: `꺼내기 전에 ${H.code(`if len(${cname}) > 0:`)}처럼 비어 있지 않은지 먼저 확인하거나, 꺼내기 전에 값을 넣어 둬요.` }
        : { line: n, note: `칸 번호는 0번부터 ${C && C.len != null ? `${C.len - 1}번` : '(칸 수 - 1)번'}까지만 써요.` };
      if (loop && /range\s*\(.*\+\s*1\s*\)/.test(loop.text)) {
        fix = { line: loop.line, before: [loop.text], after: [loop.text.replace(/\s*\+\s*1(\s*\))/, '$1')], note: 'range(n)은 0번부터 n-1번까지 번호표를 뽑아요. 이미 칸 수만큼 뽑으니 +1이 필요 없어요.' };
      } else if (loop && C && C.len > 0 && idxVar && new RegExp(`^\\s*for\\s+${idxVar}\\s+in\\s+range\\(\\s*\\d+\\s*\\)`).test(loop.text)) {
        fix = { line: loop.line, before: [loop.text], after: [loop.text.replace(/range\(\s*\d+\s*\)/, `range(len(${cname}))`)], note: `${H.name(cname)}${josa(cname, '은/는')} ${C.len}칸이에요. 숫자를 직접 쓰는 대신 ${H.code(`len(${cname})`)}으로 칸 수만큼만 돌게 해요.` };
      } else if (loop && /<=/.test(loop.text) && /^\s*while\b/.test(loop.text)) {
        fix = { line: loop.line, before: [loop.text], after: [loop.text.replace('<=', '<')], note: '"작거나 같다(<=)"면 마지막에 칸 수와 같은 번호까지 가요. "작다(<)"로 바꿔요.' };
      }
      const what = C && C.type === 'str' ? '글자(str)의 글자 번호' : C && C.type === 'tuple' ? '묶음(tuple)의 칸 번호' : '줄 세운 상자들(리스트)의 칸 번호';
      let h2 = `🎫 <b>IndexError</b> = 없는 칸 번호를 부른 거예요. ${what}는 <b>0번부터</b> 시작해요.`;
      if (C && C.len != null) {
        const nm = H.name(cname);
        if (C.len === 0) h2 += ` 그런데 ${nm}${josa(cname, '은/는')} <b>빈 줄(0칸)</b>이라 꺼낼 칸이 하나도 없어요.`;
        else if (C.len <= 6) h2 += ` ${nm}${josa(cname, '은/는')} <b>${C.len}칸</b>짜리라서 <b>${Array.from({ length: C.len }, (_, i) => i).join('·')}번</b>까지만 있어요.`;
        else h2 += ` ${nm}${josa(cname, '은/는')} <b>${C.len}칸</b>짜리라서 <b>0번부터 ${C.len - 1}번</b>까지만 있어요.`;
      } else {
        h2 += ' N칸짜리면 0번부터 N-1번까지만 있어요. (칸이 3개면 0·1·2번)';
      }
      const nums = C && C.len === 0 ? `${H.name(cname)}${josa(cname, '이/가')} 비어 있어요(0칸). 비어 있는데 꺼내려 하진 않았나요? ` : C && C.len != null ? `${H.name(cname)}${josa(cname, '은/는')} <b>${C.len}칸</b>이라 칸 번호는 0번부터 <b>${C.len - 1}번</b>까지예요. ` : '';
      const at = I ? `${H.name(idxVar)}${josa(idxVar, '이/가')} <b>${esc(I.repr)}</b>일 때 멈췄어요. ` : idxText ? `칸 번호 ${H.code(idxText)}의 값을 아래 표에서 확인해 보세요. ` : '';
      return ladder(Object.assign(base, {
        kind: 'index', title: '없는 칸 번호', focus: [cname, idxVar].filter(Boolean), h2,
        h3: `${at}${nums}${loop ? `${loop.line}번째 줄의 반복이 번호를 몇 번까지 만드나요?` : C && C.len === 0 ? `${H.name(cname)}에 값을 넣는 줄이 이 줄보다 먼저 실행되나요?` : '이 번호가 왜 그렇게 커졌는지 따라가 보세요.'}`,
        fix,
      }));
    }

    /* --- ZeroDivisionError --- */
    if (type === 'ZeroDivisionError') {
      const toks = lineToks(res, n);
      const opIdx = toks.findIndex((t) => isOp(t, '/', '//', '%'));
      let denom = '';
      if (opIdx >= 0) {
        const a = toks[opIdx + 1];
        if (a && a.type === 'ident' && isOp(toks[opIdx + 2], '(') && toks[opIdx + 2].match) denom = res.src.slice(a.start, toks[opIdx + 2].match.end);
        else if (a && isOp(a, '(') && a.match) denom = res.src.slice(a.start, a.match.end);
        else if (a) denom = a.text;
      }
      const lenOf = /^len\((\w+)\)$/.exec(denom);
      const L = lenOf ? loc(lenOf[1]) : loc(denom);
      const why = lenOf && L
        ? `아래 표를 보면 ${H.name(lenOf[1])} = ${H.code(L.repr)}, 빈 줄(리스트)이라 ${H.code(denom)}은 0이에요.`
        : L ? `아래 표를 보면 ${H.name(denom)} = ${H.code(L.repr)}이에요.` : '아래 상자 값 표에서 확인해 보세요.';
      const ind = indentOf(text);
      const inFunc = err.func && err.func !== '<module>';
      const fix = denom
        ? (inFunc
          ? { line: n, before: [text], after: [`${ind}if ${denom} == 0:`, `${ind}    return 0`, text], note: '나누기 전에 0인지 확인하는 갈림길(if)을 넣어요. 0일 때 무엇을 돌려줄지는 직접 정해도 돼요.' }
          : { line: n, before: [text], after: [`${ind}if ${denom} != 0:`, `${ind}    ${text.trim()}`], note: '0이 아닐 때만 나누도록 갈림길(if) 안에 넣어요.' })
        : { line: n, note: '나누기 전에 나누는 수가 0인지 확인해요.' };
      return ladder(Object.assign(base, {
        kind: 'zero', title: '0으로 나눔', focus: lenOf ? [lenOf[1]] : [denom],
        h3: `나누는 쪽 ${denom ? H.code(denom) : '값'}이 0이 된 건 아닐까요? ${why}${err.frames && err.frames.length > 1 ? ' 이 레시피를 부를 때 어떤 재료를 넣었는지도 보세요.' : ''}`,
        fix,
      }));
    }

    /* --- KeyError --- */
    if (type === 'KeyError') {
      const toks = lineToks(res, n);
      const sub = toks.find((t, i) => t.type === 'ident' && isOp(toks[i + 1], '[') && toks[i + 1].match);
      let after = text;
      if (sub) {
        const open = toks[toks.indexOf(sub) + 1];
        const L0 = res.lines[n - 1].start;
        const inner = res.src.slice(open.start + 1, open.match.start);
        after = text.slice(0, open.start - L0) + `.get(${inner}, 0)` + text.slice(open.match.end - L0);
      }
      return ladder(Object.assign(base, {
        kind: 'key', title: '사전에 없는 열쇠', focus: sub ? [sub.text] : [],
        h3: `사전 ${sub ? H.name(sub.text) : ''}에 ${H.code(msg)}라는 열쇠가 있나요? 아래 상자 값 표에서 사전에 든 열쇠들을 확인해 보세요. (대소문자·띄어쓰기까지 똑같아야 해요)`,
        fix: sub ? { line: n, before: [text], after: [after], note: '열쇠가 없을 수도 있다면 .get(열쇠, 기본값)으로 꺼내요. 또는 열쇠 철자를 고쳐요.' } : { line: n, note: '열쇠 철자를 확인하거나, 먼저 사전에 그 열쇠를 넣어요.' },
      }));
    }

    /* --- AttributeError --- */
    if (type === 'AttributeError') {
      const m = /'(\w+)' object has no attribute '(\w+)'/.exec(msg);
      const t = m ? m[1] : '';
      const a = m ? m[2] : '';
      if (t === 'NoneType') {
        return ladder(Object.assign(base, {
          kind: 'none-attr', title: '없음(None)에서 도구 꺼냄',
          h3: '점(.) 앞의 상자에 <b>None(아무것도 없음)</b>이 들어 있어요. 앞에서 레시피가 결과를 돌려주지(return) 않았거나, sort()처럼 결과 없이 원래 것을 바꾸는 도구의 결과를 상자에 넣은 건 아닐까요?',
          fix: { line: n, note: '그 상자에 값을 넣은 줄로 거슬러 올라가서, 정말 값을 돌려받는지 확인해요.' },
        }));
      }
      const ALIAS = { push: 'append', add: 'append', length: 'len', size: 'len', toUpperCase: 'upper', toLowerCase: 'lower', contains: 'in', trim: 'strip' };
      const best = ALIAS[a] || closest(a, Object.keys(lang.dict.methods));
      const replaced = best && best !== 'len' && best !== 'in' ? text.replace('.' + a, '.' + best) : null;
      return ladder(Object.assign(base, {
        kind: 'attr', title: '없는 도구 꺼냄',
        h3: `${esc(typeKo(t))} 상자에는 ${H.code(a)}라는 도구가 없어요.${best ? ` ${esc(typeKo(t))}가 가진 도구 중 비슷한 일을 하는 건 ${H.tool(best === 'len' ? 'len()' : best)}이에요.` : ' 이 상자의 종류가 예상한 종류가 맞는지 아래 표에서 확인해 보세요.'}`,
        fix: replaced ? { line: n, before: [text], after: [replaced] } : { line: n, note: best === 'len' ? `길이는 ${H.code('len(상자)')}처럼 도구에 넣어서 재요.` : '상자 종류에 맞는 도구 이름으로 바꿔요.' },
      }));
    }

    /* --- input 모자람 --- */
    if (type === 'InputEnd') {
      const count = (src.match(/\binput\s*\(/g) || []).length;
      return ladder(Object.assign(base, {
        kind: 'input-end', title: '입력값이 모자람',
        h1: `${n}번째 줄의 input()이 대답을 기다리는데, <b>입력값 미리 적기</b> 칸의 값이 다 떨어졌어요.`,
        h3: `코드에 input()이 몇 번 나오나요? (지금 코드: ${count}번) 반복문 안에 있다면 반복하는 만큼 필요해요. 입력값은 몇 줄 적었나요? (지금 ${err.inputsUsed || 0}줄 사용)`,
        fix: { note: '코드는 그대로 두고, 입력값 미리 적기 칸에 <b>한 줄에 하나씩</b> 값을 더 적어요.' },
      }));
    }

    if (type === 'RecursionError') {
      return ladder(Object.assign(base, {
        kind: 'recursion', title: '끝없는 자기 호출',
        h3: '이 레시피는 언제 자기 자신 부르기를 멈추나요? 멈추는 조건(if … return)이 있나요?',
        fix: { line: n, note: '레시피 맨 앞에 "더 이상 부르지 않고 끝내는" 조건을 넣어요.' },
      }));
    }

    return ladder(Object.assign(base, {
      kind: 'other', title: '처음 보는 에러',
      h3: `마지막 줄을 그대로 읽어 보세요: ${H.code(type + (msg ? ': ' + msg : ''))}${translate(type, msg) ? ` → ${esc(translate(type, msg))}` : ''}. 그 단어로 검색해 보는 것도 전공자의 방법이에요.`,
      fix: { line: n, note: '에러가 난 줄과 바로 위 줄을 천천히 다시 읽어 보세요.' },
    }));
  }

  /** v = input(...) 로 만든(숫자로 안 바꾼) 상자면 그 줄 정보 */
  function inputDef(res, v) {
    for (const st of res.stmts) {
      const t = st.toks;
      if (t.length >= 4 && t[0].text === v && isOp(t[1], '=') && t[2].text === 'input' && isOp(t[3], '(') && t[3].match) {
        const n = t[0].line + 1;
        const text = lineOf(res.src, n);
        const L0 = res.lines[n - 1].start;
        const a = t[2].start - L0;
        const b = t[3].match.end - L0;
        return { line: n, text, wrapped: text.slice(0, a) + 'int(' + text.slice(a, b) + ')' + text.slice(b) };
      }
    }
    return null;
  }

  /** n번째 줄을 감싼 가장 가까운 for/while 줄 */
  function enclosingLoop(res, n) {
    const ind = res.lines[n - 1].indent;
    for (let i = n - 2; i >= 0; i--) {
      const L = res.lines[i];
      if (!L.text.trim() || L.indent >= ind) continue;
      if (/^\s*(for|while)\b/.test(L.text)) return { line: i + 1, text: L.text };
      if (L.indent === 0) break;
    }
    return null;
  }

  /** 반복문(for/while) 정보: 머리 줄, 몸통 줄들 */
  function loops(res) {
    const out = [];
    res.stmts.forEach((st, si) => {
      const f = st.toks[0];
      if (!f || !(f.text === 'for' || f.text === 'while') || f.cat !== 'syntax') return;
      const body = [];
      for (let j = si + 1; j < res.stmts.length && res.stmts[j].indent > st.indent; j++) body.push(res.stmts[j]);
      out.push({ st, kw: f.text, line: st.firstLine + 1, text: res.lines[st.firstLine].text, body, bodyIndent: body.length ? indentOf(res.lines[body[0].firstLine].text) : indentOf(res.lines[st.firstLine].text) + '    ' });
    });
    return out;
  }
  const assignedIn = (stmts) => {
    const s = new Set();
    stmts.forEach((st) => st.toks.forEach((t, i) => {
      if (t.type === 'ident' && isOp(st.toks[i + 1], '=', '+=', '-=', '*=', '/=', '//=', '%=')) s.add(t.text);
    }));
    return s;
  };

  /* =====================================================
   * 3초 넘게 안 끝남 (무한 루프)
   * ===================================================== */
  function timeoutLadder(src) {
    const res = B.analyze(src, B.languages.python);
    const ws = loops(res).filter((l) => l.kw === 'while');
    const base = { type: 'Timeout', kind: 'timeout', title: '끝나지 않는 반복', msgKo: '3초가 지나도 끝나지 않아서 멈췄어요', h2: KIND.Timeout };
    if (!ws.length) {
      return ladder(Object.assign(base, {
        h1: '3초가 지나도 프로그램이 끝나지 않아 멈췄어요. <b>반복문</b>이나 레시피가 자기 자신을 부르는 곳부터 보세요.',
        h3: '반복할 때마다 상자 값이 어떻게 변하는지 🔎 print로 찍어보세요. 같은 값만 계속 나오지 않나요?',
        fix: { note: '반복이 끝나는 조건이 언젠가 거짓이 되도록 고쳐요.' },
      }));
    }
    const w = ws[0];
    const condToks = w.st.toks.slice(1, w.st.toks.findIndex((t) => isOp(t, ':') && t.depth === w.st.toks[0].depth));
    const cond = condToks.map((t) => t.text).join(' ');
    const isTrue = condToks.length === 1 && (condToks[0].text === 'True' || condToks[0].text === '1');
    const h1 = `3초가 지나도 끝나지 않아 멈췄어요. <b>${w.line}번째 줄의 while</b>부터 보세요. 아래 출력에 같은 내용이 계속 반복되진 않나요?`;
    if (isTrue) {
      const hasBreak = w.body.some((st) => st.toks.some((t) => t.text === 'break'));
      return ladder(Object.assign(base, {
        line: w.line, h1,
        h3: hasBreak
          ? '반복 안에 비상구(break)는 있는데, 그 break가 실행되는 조건이 한 번이라도 참이 되나요? 🔎 print로 조건에 쓰인 상자 값을 찍어보세요.'
          : '조건이 True라서 스스로는 절대 안 끝나요. 반복 안에 <b>비상구(break)</b>가 있나요?',
        fix: hasBreak ? { line: w.line, note: 'break 위의 if 조건이 언젠가 참이 되도록 상자 값을 바꿔요.' }
          : { line: w.body.length ? w.body[w.body.length - 1].lastLine + 1 : w.line, where: '(반복 안 마지막에 추가)', after: [`${w.bodyIndent}if 끝낼_조건:`, `${w.bodyIndent}    break`], note: '언제 멈출지 조건을 정해서 비상구(break)를 넣어요.' },
      }));
    }
    const names = [...new Set(condToks.filter((t) => t.type === 'ident' && t.cat === 'name').map((t) => t.text))];
    const changed = assignedIn(w.body);
    const still = names.filter((v) => !changed.has(v));
    if (names.length && still.length === names.length) {
      const v = still[0];
      const lastSt = w.body[w.body.length - 1];
      return ladder(Object.assign(base, {
        line: w.line, focus: names, h1,
        h3: `반복 조건 ${H.code(cond)}에 쓰인 ${H.name(v)}, 반복 안에서 값이 바뀌나요? 안 바뀌면 조건이 영원히 참이에요.`,
        fix: { line: lastSt ? lastSt.lastLine + 1 : w.line, where: '(반복 안 마지막에 추가)', after: [`${w.bodyIndent}${v} += 1`], note: `반복할 때마다 ${H.name(v)}${josa(v, '이/가')} 바뀌어야 언젠가 조건이 거짓이 돼요. (+1이 맞는지는 코드 뜻에 맞게 정해요)` },
      }));
    }
    return ladder(Object.assign(base, {
      line: w.line, focus: names, h1,
      h3: `조건 ${H.code(cond)}에 쓰인 상자 값이 반복할 때마다 <b>어느 쪽으로</b> 변하나요? 🔎 print로 찍어보면 끝에 가까워지는지 멀어지는지 보여요.`,
      fix: { line: w.line, note: '조건에 쓰인 상자가 끝 쪽으로 가까워지게(예: 더하기↔빼기) 바꿔요.' },
    }));
  }

  /* =====================================================
   * 에러는 없는데 결과가 기대와 다름
   * ===================================================== */
  function diffOutput(expected, actual) {
    const norm = (s) => String(s || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, ''));
    const e = norm(expected);
    const a = norm(actual);
    while (e.length && !e[e.length - 1]) e.pop();
    while (a.length && !a[a.length - 1]) a.pop();
    const rows = [];
    const n = Math.max(e.length, a.length);
    let first = -1;
    for (let i = 0; i < n; i++) {
      const same = e[i] === a[i];
      if (!same && first < 0) first = i;
      rows.push({ n: i + 1, exp: e[i] == null ? null : e[i], act: a[i] == null ? null : a[i], same });
    }
    return { same: first < 0, first, rows };
  }

  function wrongResultLadder(src, expected, actual) {
    const res = B.analyze(src, B.languages.python);
    const d = diffOutput(expected, actual);
    const r = d.rows[d.first] || { n: 1, exp: '', act: '' };
    const show = (s) => (s == null ? '(없음)' : s === '' ? '(빈 줄)' : s);
    const base = {
      type: 'Wrong', kind: 'wrong-result', title: '결과가 기대와 다름', msgKo: '에러는 없지만 결과가 달라요',
      h1: `결과의 <b>${r.n}번째 줄</b>이 달라요. 기대: ${H.code(show(r.exp))} / 실제: ${H.code(show(r.act))}. 이 줄을 출력한 print가 어디 있는지 찾아보세요.`,
      h2: '🤖 에러가 없다고 맞는 건 아니에요. 컴퓨터는 <b>시킨 대로만</b> 해요. 이럴 땐 반복할 때마다 상자 값이 어떻게 변하는지 <b>print로 중간 값을 찍어보는 것</b>이 제일 빨라요.',
    };
    // 반복문 안에서 '처음 값 넣기'를 다시 하는 실수 (total = 0 이 반복 안에)
    for (const lp of loops(res)) {
      for (const st of lp.body) {
        const t = st.toks;
        if (t.length === 3 && t[0].type === 'ident' && isOp(t[1], '=') && t[2].type === 'number') {
          const v = t[0].text;
          const grows = lp.body.some((s2) => s2 !== st && s2.toks.some((x, i) => x.text === v && isOp(s2.toks[i + 1], '+=', '-=', '*=') || (x.text === v && isOp(s2.toks[i + 1], '=') && s2.toks.slice(i + 2).some((y) => y.text === v))));
          if (grows) {
            const n = st.firstLine + 1;
            const text = lineOf(src, n);
            const headInd = indentOf(lp.text);
            return ladder(Object.assign(base, {
              line: n, focus: [v],
              h3: `반복할 때마다 ${H.name(v)}${josa(v, '이/가')} 어떻게 변하나요? 아래 🔎 버튼으로 print를 넣어 실행해 보세요. 그리고 ${H.code(text.trim())} 줄은 반복문 <b>안</b>에 있나요, <b>밖</b>에 있나요? 반복 안에 있으면 매번 무슨 일이 생길까요?`,
              fix: { line: n, where: `→ ${lp.line}번째 줄(반복 시작)보다 위로`, before: [lp.text, text], after: [headInd + text.trim(), lp.text], note: `처음 값 넣기는 반복 <b>전에 한 번만</b> 해요. 반복 안에 있으면 매번 ${esc(t[2].text)}부터 다시 시작해요.` },
            }));
          }
        }
      }
    }
    return ladder(Object.assign(base, {
      line: null,
      h3: '🔎 반복문 안에 print를 넣어 실행해 보고, 상자 값이 <b>처음으로 이상해지는 순간</b>을 찾아보세요. 그 순간 바로 앞 줄이 범인일 때가 많아요.',
      fix: { note: '이 경우는 "정답 줄"을 정해 드리기 어려워요. print로 찾은 순간의 줄을 직접 고쳐 보세요.' },
    }));
  }

  /** 첫 반복문 몸통 끝에 print 를 임시로 넣은 코드 (사용자 코드는 바꾸지 않아요) */
  function addTrace(src) {
    const res = B.analyze(src, B.languages.python);
    const lp = loops(res)[0];
    if (!lp || !lp.body.length) return null;
    const vars = [];
    if (lp.kw === 'for') {
      const inIdx = lp.st.toks.findIndex((t) => t.text === 'in');
      lp.st.toks.slice(1, inIdx).forEach((t) => { if (t.type === 'ident') vars.push(t.text); });
    } else {
      lp.st.toks.forEach((t) => { if (t.type === 'ident' && t.cat === 'name') vars.push(t.text); });
    }
    assignedIn(lp.body).forEach((v) => vars.push(v));
    const uniq = [...new Set(vars)].slice(0, 4);
    if (!uniq.length) return null;
    const last = lp.body[lp.body.length - 1];
    const lines = src.split('\n');
    const at = last.lastLine + 1; // 0부터 센 위치 = 몸통 다음 줄
    const printLine = `${lp.bodyIndent}print("🔎", ${uniq.map((v) => `"${v} =", ${v}`).join(', ')})`;
    lines.splice(at, 0, printLine);
    return { src: lines.join('\n'), line: at + 1, vars: uniq, loopLine: lp.line, printLine: printLine.trim() };
  }

  /* =====================================================
   * 실행 없이 코드만 보고 찾은 문제들 (C, 또는 Python 오프라인)
   * analyzer 의 warnInfo 를 사다리로 바꾸고, C 는 몇 가지를 더 찾아요.
   * ===================================================== */
  const WARN = {
    semicolon: {
      title: '세미콜론(;) 빠짐',
      h2: '🔚 <b>;</b> 는 문장의 마침표예요. 마침표가 없으면 컴퓨터는 이 줄과 다음 줄을 한 문장으로 붙여 읽어서 헷갈려해요.',
      h3: () => '이 줄은 어디서 문장이 끝나나요? 끝에 마침표(;)가 있나요?',
      fix: (w, c) => ({ line: w.line + 1, before: [c.text(w.line)], after: [appendAtCodeEnd(c.res, w.line + 1, ';')] }),
      compiler: (w, c) => { const nx = c.res.sig.find((t) => t.line > w.line); return `error: expected ';' before '${nx ? nx.text : '}'}'`; },
      compilerNote: '컴파일러는 보통 <b>다음 줄</b> 번호를 말해요. ; 가 빠진 걸 다음 줄을 읽고서야 알아채거든요.',
    },
    'ctrl-semicolon': {
      title: '괄호 뒤의 ; (빈 반복·빈 갈림길)',
      h2: '🔁 for( … ) 바로 뒤의 <b>;</b> 는 "반복할 일 없음"이라는 뜻이 돼요. 줄 선 사람을 한 명씩 부르기만 하고 아무 일도 안 시키는 셈이에요.',
      h3: (w) => `괄호 ( ) 바로 뒤에 무엇이 붙어 있나요? 그러면 아래 { } 안의 줄은 몇 번 실행될까요?${w.meta.kw === 'if' ? ' (if라면 조건과 상관없이 실행돼요)' : ''}`,
      fix: (w, c) => { const t = c.text(w.line); return { line: w.line + 1, before: [t], after: [t.replace(/\)\s*;/, ')')] }; },
      compiler: (w) => (w.meta.kw === 'if' ? 'warning: if statement has empty body' : `warning: ${w.meta.kw} loop has empty body`),
      compilerNote: '컴파일러에 따라 아무 말도 안 할 때도 있어요. 그래서 더 찾기 어려운 버그예요.',
    },
    'assign-in-cond': {
      title: '= 와 == 헷갈림',
      h2: '⚖️ <b>=</b> 는 "상자에 넣기", <b>==</b> 는 "같은지 비교하기"예요. 갈림길 표지판에서 비교하려다 상자에 넣어버린 거예요.',
      h3: () => '이 갈림길은 상자에 값을 <b>넣고</b> 싶은 걸까요, 같은지 <b>물어보고</b> 싶은 걸까요?',
      fix: (w, c) => { const t = c.text(w.line); return { line: w.line + 1, before: [t], after: [t.replace(/([^=!<>])=([^=])/, '$1==$2')] }; },
      compiler: () => 'warning: suggest parentheses around assignment used as truth value',
      compilerNote: 'error(실행 못 함)가 아니라 warning(실행은 되지만 위험)이라, 그냥 넘어가기 쉬워요. 이 코드는 조건이 <b>항상 참</b>이 돼요.',
    },
    'printf-count': {
      title: '빈칸과 값 개수 다름',
      h2: '📢 printf의 %d 같은 것은 <b>빈칸</b>이에요. 빈칸 수와 채울 값 수가 다르면 확성기가 엉뚱한 소리를 내요.',
      h3: (w) => `빈칸은 몇 개(${w.meta.phs}개)고, 쉼표 뒤의 값은 몇 개(${w.meta.vals}개)인가요?`,
      fix: (w) => ({ line: w.line + 1, note: `빈칸 ${w.meta.phs}개에 값도 ${w.meta.phs}개가 차례로 들어가게, 빈칸이나 값을 더하거나 빼서 개수를 맞춰요.` }),
      compiler: (w) => (w.meta.phs > w.meta.vals ? "warning: format '%d' expects a matching 'int' argument" : 'warning: too many arguments for format'),
    },
    'scanf-amp': {
      title: 'scanf의 & 빠짐',
      h2: '📮 scanf는 택배 기사예요. 상자의 <b>주소(&)</b>를 알려줘야 그 상자로 배달해요. 주소 없이 상자 이름만 주면 엉뚱한 곳에 배달돼요.',
      h3: (w) => `scanf로 값을 받을 상자는 ${H.name(w.meta.arg)}죠? 그 이름 앞에 주소 표시가 있나요?`,
      fix: (w, c) => {
        const t = c.text(w.line);
        const q = t.lastIndexOf('"');
        const i = t.indexOf(w.meta.arg, q > 0 ? q : 0);
        return { line: w.line + 1, before: [t], after: [i >= 0 ? t.slice(0, i) + '&' + t.slice(i) : t] };
      },
      compiler: () => "warning: format '%d' expects argument of type 'int *', but argument 2 has type 'int'",
      compilerNote: 'warning이라 실행은 되지만, 실행하면 프로그램이 멈추거나(Segmentation fault) 값이 안 들어가요.',
    },
    'missing-include': {
      title: '공구함(#include) 안 가져옴',
      h2: '🧰 printf 같은 도구는 stdio.h 공구함에 들어 있어요. 공구함을 안 꺼내고 도구를 쓰려는 거예요.',
      h3: (w) => `맨 위에 #include로 어떤 공구함을 가져왔나요? ${H.tool(w.meta.fn)}는 어느 공구함에 들어 있었죠?`,
      fix: (w) => ({ line: 1, where: '(맨 위에 한 줄 추가)', after: [`#include <${w.meta.header}>`] }),
      compiler: (w) => `warning: implicit declaration of function '${w.meta.fn}'`,
    },
    colon: {
      title: '콜론(:) 빠짐',
      h2: '📏 콜론(:)은 "여기부터 아래 들여쓴 줄이 이 문장에 속해요"라는 표시예요.',
      h3: (w) => `${w.meta.kw || '이'} 문장의 끝에는 무엇이 있어야 할까요?`,
      fix: (w, c) => ({ line: w.line + 1, before: [c.text(w.line)], after: [appendAtCodeEnd(c.res, w.line + 1, ':')] }),
    },
    'indent-missing': {
      title: '들여쓰기 빠짐',
      h2: KIND.IndentationError,
      h3: () => '콜론(:)으로 끝난 줄 다음 줄은 어디서부터 시작해야 할까요?',
      fix: (w, c) => { const nx = c.text(w.line + 1); return { line: w.line + 2, before: [nx], after: [indentOf(c.text(w.line)) + '    ' + nx.trimStart()] }; },
    },
    'indent-unexpected': {
      title: '갑자기 들여쓰기',
      h2: KIND.IndentationError,
      h3: () => '이 줄 위의 줄이 콜론(:)으로 끝났나요? 아니라면 위 줄과 같은 위치에서 시작해야 해요.',
      fix: (w, c) => { const t = c.text(w.line); const prev = w.line > 0 ? indentOf(c.text(w.line - 1)) : ''; return { line: w.line + 1, before: [t], after: [prev + t.trimStart()] }; },
    },
    'infinite-while': {
      title: '끝나지 않는 반복',
      h2: KIND.Timeout,
      h3: () => '조건이 늘 참이라 스스로는 안 끝나요. 반복 안에 비상구(break)가 있나요?',
      fix: (w) => ({ line: w.line + 1, note: '반복 안에 "if 끝낼_조건: break"를 넣어요.' }),
    },
    typo: {
      title: '철자 실수',
      h2: '🔤 미리 만들어진 도구·문법 단어는 철자가 하나만 달라도 컴퓨터가 못 알아봐요.',
      h3: (w) => `${H.name(w.meta.name)}, 혹시 ${H.tool(w.meta.word)}를 쓰려던 건 아닌가요? 한 글자씩 비교해 보세요.`,
      fix: (w, c) => ({ line: w.line + 1, before: [c.text(w.line)], after: [replaceIdentInLine(c.res, w.line + 1, w.meta.name, w.meta.word)] }),
      compiler: (w, c) => (c.res.lang.id === 'c' ? `warning: implicit declaration of function '${w.meta.name}'; did you mean '${w.meta.word}'?` : ''),
    },
  };

  function staticProblems(res) {
    const c = { res, text: (i) => (res.lines[i] ? res.lines[i].text : '') };
    const out = [];
    const seen = new Set();
    res.lines.forEach((L) => (L.warnInfo || []).forEach((w) => {
      const key = w.code + ':' + w.line;
      if (seen.has(key)) return;
      seen.add(key);
      const cfg = WARN[w.code];
      const title = cfg ? cfg.title : '코드에서 이상한 곳';
      out.push(ladder({
        verb: res.lang.id === 'c' ? '점검' : '실행',
        kind: w.code, type: 'Check', title, line: w.line + 1,
        compiler: cfg && cfg.compiler ? cfg.compiler(w, c) : '',
        compilerNote: cfg && cfg.compilerNote ? cfg.compilerNote : '',
        h1: `<b>${w.line + 1}번째 줄</b>을 보세요.${cfg && cfg.compiler && cfg.compiler(w, c) ? ' 진짜 컴파일러라면 위와 같은 메시지를 보여줄 거예요.' : ''}`,
        h2: cfg ? cfg.h2 : '🔍 실행하기 전에 코드만 봐도 보이는 실수예요.',
        h3: cfg ? cfg.h3(w, c) : w.html,
        fix: cfg && cfg.fix ? cfg.fix(w, c) : { line: w.line + 1, note: w.html },
      }));
    }));
    if (res.lang.id === 'c') cExtra(res, c, out);
    return out.sort((a, b) => (a.line || 0) - (b.line || 0));
  }

  /** C: 배열 칸 넘어감, 값을 넣기 전에 쓴 변수 */
  function cExtra(res, c, out) {
    const S = res.sig;
    // ① 배열 크기 N 인데 i <= N
    const arrays = new Map();
    S.forEach((t) => { if (t.def && t.arr && t.arrSize && t.arrSize.length === 1 && t.arrSize[0].type === 'number') arrays.set(t.text, Number(t.arrSize[0].text)); });
    res.stmts.forEach((st) => {
      const f = st.toks.find((t) => t.text === 'for' && t.cat === 'syntax');
      if (!f) return;
      const open = res.X.next(f);
      if (!isOp(open, '(') || !open.match) return;
      const inner = S.slice(open.k + 1, open.match.k);
      const parts = res.X.splitTop(inner, ';');
      if (parts.length !== 3) return;
      const cond = parts[1];
      if (cond.length !== 3 || cond[0].type !== 'ident' || !isOp(cond[1], '<=')) return;
      const v = cond[0].text;
      const lim = cond[2];
      for (const [arr, size] of arrays) {
        const limNum = lim.type === 'number' ? Number(lim.text) : null;
        const usedWithV = S.some((t, i) => t.text === arr && isOp(S[i + 1], '[') && S[i + 2] && S[i + 2].text === v && t.k > open.k);
        if (limNum === size && usedWithV) {
          const n = f.line + 1;
          const t = c.text(f.line);
          out.push(ladder({
            verb: '점검', kind: 'array-oob', type: 'Check', title: '배열 칸을 넘어감', line: n, focus: [arr, v],
            compiler: '', compilerNote: '컴파일러는 아무 말도 안 해요. 실행하면 엉뚱한 값이 나오거나 프로그램이 멈출 수 있어요. 그래서 꼭 직접 따라가 봐야 해요.',
            h1: `<b>${n}번째 줄</b>의 반복 조건을 보세요. 이 문제는 컴파일러도 알려주지 않아요.`,
            h2: `🎫 ${H.code(`int ${arr}[${size}]`)}은 0번, 1번 … ${size - 1}번, 모두 ${size}칸짜리 상자 줄이에요. ${size}번 칸은 없어서, 그 옆 남의 상자를 열어보는 셈이에요.`,
            h3: `${H.name(v)}${josa(v, '이/가')} 마지막에 몇까지 커지나요? ${H.code(`${v} <= ${size}`)}이면 ${size}까지예요. 그런데 ${H.name(arr)}${josa(arr, '은/는')} 몇 번 칸까지 있죠?`,
            fix: { line: n, before: [t], after: [t.replace(new RegExp(`(\\b${v}\\s*)<=`), '$1<')] },
          }));
        }
      }
    });
    // ② 값을 넣기 전에 꺼내 쓴 변수
    const amp = new Set(out.filter((p) => p.kind === 'scanf-amp').map((p) => p.line));
    S.forEach((d) => {
      if (!(d.def && d.role === 'var' && !d.init && !d.arr && !d.ptr && d.cat === 'name')) return;
      const use = S.find((t) => t.k > d.k && t.text === d.text && t.type === 'ident' && t.fn === d.fn);
      if (!use) return;
      const prev = res.X.prev(use);
      const next = res.X.next(use);
      if (isOp(next, '=') || isOp(prev, '&')) return;
      const n = use.line + 1;
      if (amp.has(n)) return;
      const declLine = d.line + 1;
      const dt = c.text(d.line);
      out.push(ladder({
        verb: '점검', kind: 'uninit', type: 'Check', title: '값을 넣기 전에 사용', line: n, focus: [d.text],
        compiler: `warning: '${d.text}' is used uninitialized`,
        compilerNote: 'warning이라 실행은 되지만, 실행할 때마다 결과가 달라질 수 있어요.',
        h1: `<b>${n}번째 줄</b>을 보세요. 진짜 컴파일러라면 위와 같은 경고를 보여줄 거예요.`,
        h2: '📦 C의 빈 상자에는 <b>아무 값(쓰레기 값)</b>이나 들어 있어요. 값을 넣기 전에 꺼내 쓰면 결과가 매번 달라져요.',
        h3: `${H.name(d.text)}에 처음 값을 넣는 곳이 어디인가요? ${declLine}번째 줄에서 상자만 만들고 값은 안 넣었어요. ${n}번째 줄보다 먼저 값을 넣었나요?`,
        fix: { line: declLine, before: [dt], after: [dt.replace(new RegExp(`\\b${d.text}\\b(?=\\s*[,;])`), `${d.text} = 0`)], note: '상자를 만들 때 처음 값(예: 0)을 넣어 두면 안전해요.' },
      }));
    });
  }

  /* =====================================================
   * 버그 예제
   * ===================================================== */
  const examples = {
    python: [
      { title: '① 이름 오타 (NameError)', code: 'score = 90\nbonus = 5\ntotal = scroe + bonus\nprint("최종 점수:", total)' },
      { title: '② input 숫자 더하기 (TypeError)', code: 'age = input("나이를 입력하세요: ")\nnext_year = age + 1\nprint("내년 나이:", next_year)', inputs: '17' },
      { title: '③ range 끝값 (IndexError)', code: 'scores = [90, 75, 82]\nfor i in range(len(scores) + 1):\n    print(i, "번째 점수:", scores[i])' },
      { title: '④ 콜론 빠짐 (SyntaxError)', code: 'count = 3\nif count > 0\n    print("양수예요")' },
      { title: '⑤ 들여쓰기 (IndentationError)', code: 'for i in range(3):\nprint("안녕", i)' },
      { title: '⑥ while 무한 루프', code: 'i = 0\ntotal = 0\nwhile i < 5:\n    total += i\nprint("합계:", total)' },
      { title: '⑦ 빈 리스트 평균 (ZeroDivisionError)', code: 'def average(numbers):\n    return sum(numbers) / len(numbers)\n\nscores = []\nprint("평균:", average(scores))' },
      { title: '⑧ 에러 없이 합계가 이상함', code: 'scores = [90, 75, 82]\nfor s in scores:\n    total = 0\n    total += s\nprint("합계:", total)', expected: '합계: 247' },
    ],
    c: [
      { title: '① 세미콜론 빠짐', code: '#include <stdio.h>\n\nint main(void)\n{\n    int a = 10\n    printf("%d\\n", a);\n    return 0;\n}' },
      { title: '② scanf & 빠짐', code: '#include <stdio.h>\n\nint main(void)\n{\n    int age;\n\n    printf("나이: ");\n    scanf("%d", age);\n    printf("%d살\\n", age);\n    return 0;\n}' },
      { title: '③ if (x = 3)', code: '#include <stdio.h>\n\nint main(void)\n{\n    int x = 5;\n\n    if (x = 3) {\n        printf("x는 3이에요\\n");\n    }\n    return 0;\n}' },
      { title: '④ 배열 칸 넘어감', code: '#include <stdio.h>\n\nint main(void)\n{\n    int scores[3] = {90, 75, 82};\n\n    for (int i = 0; i <= 3; i++) {\n        printf("%d\\n", scores[i]);\n    }\n    return 0;\n}' },
    ],
  };

  const STEPS = [
    { n: 1, title: '에러 메시지의 마지막 줄 읽기', sub: '무슨 종류의 문제?' },
    { n: 2, title: '줄 번호로 가기', sub: '어디서?' },
    { n: 3, title: '그 순간 상자 안 값 확인하기', sub: '왜?' },
    { n: 4, title: '고치고 다시 실행하기', sub: '해결!' },
  ];

  B.debug = { pythonLadder, timeoutLadder, wrongResultLadder, diffOutput, addTrace, staticProblems, translate, examples, STEPS, TYPE_KO, KIND };
})(typeof window !== 'undefined' ? window : globalThis);

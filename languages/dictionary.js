/* ==========================================================
 * 백지탈출 — languages/dictionary.js
 * 📚 언어 사전의 "공통 엔진"
 *
 *   언어별 사전 데이터는 따로 있어요 → languages/dict-python.js, dict-c.js, dict-cpp.js, dict-csharp.js
 *   새 언어를 추가하려면 dict-언어.js 파일 하나를 만들고 B.registerDict(...)로 등록하면 돼요.
 *
 *   항목 하나의 모양 (dict-*.js)
 *   {
 *     word:    'int'                      사전에 나오는 단어 (그대로 보여줘요)
 *     kind:    'syntax' | 'tool' | 'symbol'   🟦 문법 / 🟪 미리 만들어진 도구 / 기호
 *     group:   '자료형'                    작은 분류
 *     mean, analogy                        뜻·비유 — 비워 두면 languages/python.js·c.js 의 단어 카드 설명을 그대로 가져와요
 *                                         (코드 읽기 카드와 사전 설명이 항상 같게). 언어 파일에 없는 기호만 직접 적어요.
 *     card:    'modfuncs:random.randint'   가져올 설명을 직접 가리킬 때 (표 이름:열쇠)
 *     short:   '한 줄 뜻'                  목록에 보이는 한 줄 (없으면 뜻의 첫 문장)
 *     shape:   'int {N:이름} = {V:값};'    문법 틀. {N:…} 내가 지어도 되는 자리(🟨) / {V:…} 값 자리(🟩) / {T:…} 도구 자리(🟪)
 *     example: 'int score = 90;'           예 (1~2줄)
 *     setup / run                          [📖 예제 코드 읽어보기]로 보낼 때 앞에 붙일 줄 / 통째로 보낼 전체 코드 (선택)
 *     caution: '…'                        초보가 자주 하는 실수 한 줄 (선택)
 *     concept: 'print'                     '같은 기능' 묶음 이름 → "다른 언어로는" 줄을 자동으로 채워요
 *     others:  { c: 'printf' }             직접 적고 싶을 때 (concept 보다 우선, 그 언어만)
 *              { c: ['true / false', 'bool'] }  ← 두 번째 칸 = 그 언어 사전에서 이어 줄 단어
 *     related: ['float', 'double']         관련 단어 (같은 언어 사전 안)
 *     aliases: ['정수', '숫자']            검색용 한글 뜻
 *     match:   ['{', '}']                  코드 읽기의 어떤 글자(토큰)를 이 항목으로 연결할지 (없으면 word)
 *     sortAs:  'cout'                      가나다(알파벳) 정렬 기준 (없으면 word)
 *   }
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji || (global.Baekji = {});

  /** 사전 언어 탭 순서. preview = 하이라이트 엔진이 아직 없어서 '확장 예정' */
  const langs = [
    { id: 'python', label: 'Python' },
    { id: 'c', label: 'C' },
    { id: 'cpp', label: 'C++', preview: true },
    { id: 'csharp', label: 'C#', preview: true },
  ];

  /* ---------- '같은 기능, 다른 언어' 묶음 (어제 비교표 데이터를 한 줄 요약으로) ----------
   * 각 언어에서 그 기능을 뭐라고 쓰는지. 사전 항목의 concept 와 이어져서 "다른 언어로는:" 줄이 돼요. */
  const concepts = {
    comment: { python: '#', c: '// · /* */', cpp: '// · /* */', csharp: '// · /* */' },
    assign: { python: '=', c: '=', cpp: '=', csharp: '=' },
    int: { python: '따로 안 써요 (score = 90)', c: 'int', cpp: 'int', csharp: 'int' },
    real: { python: '따로 안 써요 (avg = 87.5)', c: 'double · float', cpp: 'double', csharp: 'double' },
    char: { python: '따로 없어요 (글자 하나도 "a")', c: 'char', cpp: 'char', csharp: 'char' },
    string: { python: '"글자"', c: 'char 배열 (char name[])', cpp: 'std::string', csharp: 'string' },
    bool: { python: 'True · False', c: 'bool (stdbool.h)', cpp: 'bool', csharp: 'bool' },
    none: { python: 'None', c: 'NULL', cpp: 'nullptr', csharp: 'null' },
    toInt: { python: 'int( )', c: 'atoi( )', cpp: 'std::stoi( )', csharp: 'int.Parse( )' },
    toFloat: { python: 'float( )', c: 'atof( )', cpp: 'std::stod( )', csharp: 'double.Parse( )' },
    toStr: { python: 'str( )', c: 'sprintf( )', cpp: 'std::to_string( )', csharp: '.ToString( )' },
    main: { python: '따로 없어요 (맨 위 줄부터 실행)', c: 'int main(void)', cpp: 'int main()', csharp: 'static void Main()' },
    import: { python: 'import', c: '#include', cpp: '#include', csharp: 'using' },
    fromImport: { python: 'from … import', c: '#include', cpp: '#include · using', csharp: 'using' },
    print: { python: 'print( )', c: 'printf( )', cpp: 'std::cout <<', csharp: 'Console.WriteLine( )' },
    printNoLine: { python: 'print(…, end="")', c: 'printf( ) (\\n 없이)', cpp: 'std::cout <<', csharp: 'Console.Write( )' },
    format: { python: 'f"…{ }…"', c: '%d · %s · %f', cpp: '<< 로 이어 붙이기', csharp: '$"…{ }…"' },
    input: { python: 'input( )', c: 'scanf( )', cpp: 'std::cin >>', csharp: 'Console.ReadLine( )' },
    newline: { python: '\\n (print는 자동 줄바꿈)', c: '\\n', cpp: 'std::endl · \\n', csharp: '\\n (WriteLine은 자동)' },
    eq: { python: '==', c: '==', cpp: '==', csharp: '==' },
    ne: { python: '!=', c: '!=', cpp: '!=', csharp: '!=' },
    cmp: { python: '< > <= >=', c: '< > <= >=', cpp: '< > <= >=', csharp: '< > <= >=' },
    and: { python: 'and', c: '&&', cpp: '&&', csharp: '&&' },
    or: { python: 'or', c: '||', cpp: '||', csharp: '||' },
    not: { python: 'not', c: '!', cpp: '!', csharp: '!' },
    if: { python: 'if', c: 'if', cpp: 'if', csharp: 'if' },
    elif: { python: 'elif', c: 'else if', cpp: 'else if', csharp: 'else if' },
    else: { python: 'else', c: 'else', cpp: 'else', csharp: 'else' },
    switch: { python: 'match (3.10부터) · if-elif', c: 'switch', cpp: 'switch', csharp: 'switch' },
    for: { python: 'for … in range( )', c: 'for (시작; 조건; 변화)', cpp: 'for (시작; 조건; 변화)', csharp: 'for (…) · foreach' },
    while: { python: 'while', c: 'while', cpp: 'while', csharp: 'while' },
    doWhile: { python: '없어요 (while True + break)', c: 'do … while', cpp: 'do … while', csharp: 'do … while' },
    break: { python: 'break', c: 'break', cpp: 'break', csharp: 'break' },
    continue: { python: 'continue', c: 'continue', cpp: 'continue', csharp: 'continue' },
    pass: { python: 'pass', c: '빈 { }', cpp: '빈 { }', csharp: '빈 { }' },
    func: { python: 'def', c: '돌려줄종류 이름( ) { }', cpp: '돌려줄종류 이름( ) { }', csharp: 'static 돌려줄종류 이름( ) { }' },
    return: { python: 'return', c: 'return', cpp: 'return', csharp: 'return' },
    void: { python: '따로 안 써요 (return 없으면 None)', c: 'void', cpp: 'void', csharp: 'void' },
    class: { python: 'class', c: 'struct (비슷해요)', cpp: 'class · struct', csharp: 'class' },
    struct: { python: 'class (비슷해요)', c: 'struct', cpp: 'struct', csharp: 'struct' },
    const: { python: '없어요 (대문자 이름으로 약속)', c: 'const · #define', cpp: 'const', csharp: 'const' },
    list: { python: '리스트 [ ]', c: '배열 int a[3]', cpp: 'std::vector · 배열', csharp: 'int[ ] · List' },
    append: { python: '.append( )', c: '없어요 (배열 칸 수 고정)', cpp: '.push_back( )', csharp: '.Add( ) (List)' },
    len: { python: 'len( )', c: 'sizeof 계산 · strlen( )', cpp: '.size( )', csharp: '.Length · .Count' },
    strlen: { python: 'len( )', c: 'strlen( )', cpp: '.length( )', csharp: '.Length' },
    strcpy: { python: '= (그냥 넣기)', c: 'strcpy( )', cpp: '= (그냥 넣기)', csharp: '= (그냥 넣기)' },
    strcmp: { python: '==', c: 'strcmp( )', cpp: '==', csharp: '==' },
    strcat: { python: '+', c: 'strcat( )', cpp: '+', csharp: '+' },
    index: { python: '[ ]', c: '[ ]', cpp: '[ ]', csharp: '[ ]' },
    block: { python: ': + 들여쓰기', c: '{ }', cpp: '{ }', csharp: '{ }' },
    semicolon: { python: '없어요 (줄바꿈이 문장 끝)', c: ';', cpp: ';', csharp: ';' },
    paren: { python: '( )', c: '( )', cpp: '( )', csharp: '( )' },
    quote: { python: '" " 또는 \' \'', c: '" " (글자 하나는 \' \')', cpp: '" " (글자 하나는 \' \')', csharp: '" " (글자 하나는 \' \')' },
    random: { python: 'random.randint( )', c: 'rand( )', cpp: 'rand( ) · <random>', csharp: 'new Random().Next( )' },
    math: { python: 'import math', c: '#include <math.h>', cpp: '#include <cmath>', csharp: 'Math (System 안)' },
    sqrt: { python: 'math.sqrt( )', c: 'sqrt( )', cpp: 'std::sqrt( )', csharp: 'Math.Sqrt( )' },
    abs: { python: 'abs( )', c: 'abs( ) · fabs( )', cpp: 'std::abs( )', csharp: 'Math.Abs( )' },
    pow: { python: '** · pow( )', c: 'pow( )', cpp: 'std::pow( )', csharp: 'Math.Pow( )' },
    mod: { python: '%', c: '%', cpp: '%', csharp: '%' },
    arith: { python: '+ - * / (/ 는 늘 소수)', c: '+ - * / (정수끼리 / 는 몫)', cpp: '+ - * / (정수끼리 / 는 몫)', csharp: '+ - * / (정수끼리 / 는 몫)' },
    plusEq: { python: '+=', c: '+= · ++', cpp: '+= · ++', csharp: '+= · ++' },
    inc: { python: '없어요 (i += 1)', c: '++', cpp: '++', csharp: '++' },
    try: { python: 'try', c: '없어요', cpp: 'try', csharp: 'try' },
    except: { python: 'except', c: '없어요', cpp: 'catch', csharp: 'catch' },
    malloc: { python: '없어요 (알아서 해줘요)', c: 'malloc( )', cpp: 'new', csharp: 'new' },
    free: { python: '없어요 (알아서 치워요)', c: 'free( )', cpp: 'delete', csharp: '없어요 (알아서 치워요)' },
    sizeof: { python: '없어요 (sys.getsizeof)', c: 'sizeof', cpp: 'sizeof', csharp: 'sizeof' },
    address: { python: '없어요', c: '&', cpp: '&', csharp: '없어요 (보통 안 써요)' },
    pointer: { python: '없어요', c: '*', cpp: '* · 참조 &', csharp: '없어요 (보통 안 써요)' },
    member: { python: '.', c: '. · ->', cpp: '. · ->', csharp: '.' },
    namespace: { python: '공구함 이름.도구', c: '없어요', cpp: 'std:: · namespace', csharp: 'namespace' },
    static: { python: '@staticmethod', c: 'static', cpp: 'static', csharp: 'static' },
    var: { python: '그냥 score = 90', c: '종류를 꼭 적어요', cpp: 'auto', csharp: 'var' },
    new: { python: '틀이름( )', c: 'malloc( )', cpp: 'new', csharp: 'new' },
    foreach: { python: 'for … in', c: '없어요 (번호로 돌기)', cpp: 'for (int x : 묶음)', csharp: 'foreach' },
    indent: { python: '들여쓰기가 곧 문법', c: '{ } (들여쓰기는 보기 좋으라고)', cpp: '{ } (들여쓰기는 보기 좋으라고)', csharp: '{ } (들여쓰기는 보기 좋으라고)' },
  };

  /* ---------- 언어별 사전 등록 ---------- */
  const dicts = {};
  /**
   * 언어 사전 등록 (dict-언어.js 에서 불러요)
   * @param {string} id   'python' 같은 언어 id (langs 와 같게)
   * @param {object} def  { note, entries: [...] }
   */
  function registerDict(id, def) {
    const entries = def.entries.map((e, i) => Object.assign({ lang: id, key: id + ':' + i }, e));
    const tokenMap = new Map();
    const conceptMap = new Map();
    entries.forEach((e) => {
      (e.match || [e.word]).forEach((m) => { if (!tokenMap.has(m)) tokenMap.set(m, e); });
      if (e.concept && !conceptMap.has(e.concept)) conceptMap.set(e.concept, e);
    });
    dicts[id] = { id, note: def.note || '', entries, tokenMap, conceptMap, byKey: new Map(entries.map((e) => [e.key, e])) };
    if (!langs.some((l) => l.id === id)) langs.push({ id, label: def.label || id, preview: true });
  }

  /* ---------- 뜻·비유: 코드 읽기 카드와 같은 설명 가져오기 ---------- */
  const TABLE_ORDER = {
    python: ['keywords', 'values', 'builtins', 'methods', 'modules', 'ops', 'conventions', 'kwargs'],
    c: ['keywords', 'directives', 'headers', 'tools', 'values', 'ops'],
  };
  /** 언어 파일(python.js, c.js)의 단어 카드 설명. 없으면 null */
  function cardFromLanguage(langId, entry) {
    const L = B.languages && B.languages[langId];
    if (!L || !L.dict) return null;
    if (entry.card) {
      // 'modfuncs:random.randint' 처럼 표와 열쇠를 직접 가리킨 경우
      const [table, key] = entry.card.split(':');
      const hit = L.dict[table] && L.dict[table][key];
      return hit && typeof hit === 'object' ? hit : null;
    }
    const keys = (entry.match || [entry.word]);
    for (const t of TABLE_ORDER[langId] || Object.keys(L.dict)) {
      const tb = L.dict[t];
      if (!tb) continue;
      for (const k of keys) {
        const hit = tb[k];
        if (hit && typeof hit === 'object' && hit.desc) return hit;
      }
    }
    return null;
  }
  /** 항목의 최종 뜻·비유·배지 */
  function info(entry) {
    // 항목에 뜻을 직접 적었으면 그걸 써요 (언어 파일에 없는 기호·여러 기호를 묶은 항목)
    const card = entry.mean ? null : cardFromLanguage(entry.lang, entry);
    return {
      mean: card ? card.desc : (entry.mean || ''),
      analogy: card ? (card.analogy || entry.analogy || '') : (entry.analogy || ''),
      badge: card && card.badge ? card.badge : (entry.badge || ''),
      fromCard: !!card,
    };
  }
  /** 목록에 보일 한 줄 뜻 */
  function shortOf(entry) {
    if (entry.short) return entry.short;
    const m = info(entry).mean;
    const cut = m.search(/(?<=[요다]\.)\s/);
    return cut > 0 ? m.slice(0, cut) : m;
  }

  /* ---------- 다른 언어로는 ---------- */
  /** [{ lang, label, text, target }] — target 은 그 언어 사전의 같은 기능 항목(있으면) */
  function othersOf(entry) {
    const out = [];
    const c = entry.concept && concepts[entry.concept];
    langs.forEach((l) => {
      if (l.id === entry.lang) return;
      const d = dicts[l.id];
      const ov = entry.others && entry.others[l.id];
      let text;
      let target = null;
      if (ov != null) {
        // 직접 적은 줄: '글자' 또는 ['글자', '그 언어 사전에서 이어 줄 단어']
        const [t, go] = Array.isArray(ov) ? ov : [ov, null];
        text = t;
        target = go && d ? (d.entries.find((x) => x.word === go) || d.entries.find((x) => (x.match || []).includes(go)) || null) : null;
      } else {
        text = c && c[l.id];
        target = entry.concept && d ? d.conceptMap.get(entry.concept) || null : null;
      }
      if (!text) return;
      out.push({ lang: l.id, label: l.label, text, target: target ? target.key : null });
    });
    return out;
  }

  /* ---------- 코드 읽기 단어 카드 → 사전 항목 ---------- */
  function find(langId, tok) {
    const d = dicts[langId];
    if (!d || !tok) return null;
    if (tok.cat === 'name') return null; // 내가 지은 이름은 사전에 없어요
    const get = (k) => d.tokenMap.get(k) || null;
    if (tok.type === 'comment' || tok.cat === 'comment') {
      if (tok.role === 'docstring') return get('"""');
      if (langId === 'python') return get('#');
      return /^\/\*/.test(tok.text) ? get('/*') : get('//');
    }
    if (tok.type === 'directive') return get(tok.word);
    if (tok.type === 'header') return get(tok.text.replace(/[<>]/g, '')) || get('#include');
    if (tok.type === 'string' || tok.type === 'fstring' || tok.fPiece || tok.fGroup) {
      if (tok.fGroup || tok.fPiece || /^[rbuRBU]*[fF]/.test(tok.text)) return get('f""');
      if (/^'/.test(tok.text)) return get("'") || get('"');
      return get('"');
    }
    if (tok.type === 'number') return null;
    return get(tok.text);
  }

  /* ---------- [📖 예제 코드 읽어보기] 로 보낼 전체 코드 ---------- */
  /** C 코드에 필요한 #include 줄들 (이미 있는 건 빼고) */
  function cIncludes(code, have) {
    const heads = (have || []).slice();
    const need = [['stdio.h', /./], ['stdlib.h', /\b(atoi|atof|atol|malloc|free|rand|srand|exit|abs)\b/], ['stdbool.h', /\b(bool|true|false)\b/], ['string.h', /\b(strlen|strcpy|strcmp|strcat)\b/], ['math.h', /\b(sqrt|pow|fabs)\b/], ['time.h', /\btime\s*\(/]];
    need.forEach(([h, re]) => { if (re.test(code) && !heads.some((x) => x.includes(h))) heads.push(`#include <${h}>`); });
    const order = need.map((n) => n[0]);
    const rank = (x) => { const i = order.findIndex((h) => x.includes(h)); return i < 0 ? 99 : i; };
    return heads.sort((a, b) => rank(a) - rank(b));
  }
  /** C 짧은 코드 → 실행되는 전체 코드 (#include 는 맨 위로, 나머지는 main 안으로) */
  function wrapC(code, setup) {
    const lines = code.split('\n');
    const have = lines.filter((l) => /^\s*#\s*include/.test(l)).map((l) => l.trim());
    const defs = lines.filter((l) => /^\s*#\s*define/.test(l)).map((l) => l.trim());
    const body = lines.filter((l) => !/^\s*#/.test(l));
    while (body.length && !body[0].trim()) body.shift();
    const all = (setup ? setup + '\n' : '') + body.join('\n');
    const head = cIncludes(all, have).join('\n') + (defs.length ? '\n\n' + defs.join('\n') : '');
    if (/\bmain\s*\(/.test(all)) return `${head}\n\n${all}`;
    const inner = all.split('\n').map((l) => (l.trim() ? '    ' + l : '')).join('\n');
    return `${head}\n\nint main(void)\n{\n${inner}\n    return 0;\n}`;
  }
  function fullCode(entry) {
    if (!entry.example) return '';
    if (entry.run) return entry.run;
    if (entry.lang === 'c') return wrapC(entry.example, entry.setup);
    return (entry.setup ? entry.setup + '\n' : '') + entry.example;
  }

  /* ---------- 정렬·색인 ---------- */
  /** 정렬 기준 글자 (앞의 # . 같은 기호는 빼고) */
  function sortKey(entry) {
    return String(entry.sortAs || entry.word).replace(/^[#.$@_]+/, '').toLowerCase();
  }
  /** 색인 칸: 'A'~'Z' 또는 '기호' */
  function indexOf(entry) {
    if (entry.kind === 'symbol') return '기호';
    const ch = sortKey(entry).charAt(0).toUpperCase();
    return /[A-Z]/.test(ch) ? ch : '기호';
  }

  /** 문법 틀 '{N:이름}' 조각 나누기 → [{ t:'text'|'N'|'V'|'T', s }] */
  function shapeParts(shape) {
    const out = [];
    const re = /\{([NVT]):([^}]*)\}/g;
    let last = 0;
    let m;
    while ((m = re.exec(shape))) {
      if (m.index > last) out.push({ t: 'text', s: shape.slice(last, m.index) });
      out.push({ t: m[1], s: m[2] });
      last = re.lastIndex;
    }
    if (last < shape.length) out.push({ t: 'text', s: shape.slice(last) });
    return out;
  }

  B.registerDict = registerDict;
  B.dictionary = { langs, concepts, dicts, registerDict, info, shortOf, othersOf, find, fullCode, wrapC, cIncludes, sortKey, indexOf, shapeParts };
})(typeof window !== 'undefined' ? window : globalThis);

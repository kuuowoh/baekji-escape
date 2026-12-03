/* ==========================================================
 * 백지탈출 — engine/core.js
 * 모든 파일이 함께 쓰는 이름공간(Baekji), 언어 등록소, 작은 도우미 함수
 * ========================================================== */
(function (global) {
  'use strict';

  const Baekji = global.Baekji || (global.Baekji = {});
  Baekji.languages = Baekji.languages || {};
  Baekji.languageOrder = Baekji.languageOrder || [];

  /** 언어 파일(languages/*.js)이 자기 자신을 등록할 때 부르는 함수 */
  Baekji.registerLanguage = function (lang) {
    if (!lang || !lang.id) throw new Error('언어 정보에 id가 필요해요');
    if (!Baekji.languages[lang.id]) Baekji.languageOrder.push(lang.id);
    Baekji.languages[lang.id] = lang;
  };

  /* ---------- HTML 안전하게 만들기 ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  }

  /* ---------- 한국어 조사(이/가, 을/를 …) 고르기 ---------- */
  // 숫자 끝소리: 0영 1일 2이 3삼 4사 5오 6육 7칠 8팔 9구  (값: 0=받침없음, 8=ㄹ받침, 1=그 외 받침)
  const DIGIT_JONG = { 0: 1, 1: 8, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 8, 8: 8, 9: 0 };
  // 영어 한 글자 이름(i, n, x …)을 읽을 때의 받침
  const LETTER_JONG = { l: 8, m: 1, n: 1, r: 8 };

  /** 마지막 소리의 받침 종류: 0=없음, 8=ㄹ, 1=그 외 */
  function finalSound(word) {
    const s = String(word).replace(/[\s'"`)\]}>.,;:!?…]+$/u, '');
    if (!s) return 0;
    const ch = s[s.length - 1];
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const jong = (code - 0xac00) % 28;
      if (jong === 0) return 0;
      return jong === 8 ? 8 : 1;
    }
    if (/[0-9]/.test(ch)) return DIGIT_JONG[ch];
    if (/[a-zA-Z]/.test(ch)) {
      const lower = s.toLowerCase();
      if (/^[a-z]$/.test(lower)) return LETTER_JONG[lower] || 0;
      if (lower.endsWith('ng')) return 1;
      if (/[mn]$/.test(lower)) return 1;
      if (/l$/.test(lower)) return 8;
      // 모음 바로 뒤의 p t k b g, ck: up(업) step(스텝) big(빅) heap(힙) input(인풋) back(백)
      // (자음이 겹치면 '-트/-크'로 읽혀서 받침 없음: list 리스트, count 카운트, jump 점프)
      if (/[aeiou][ptkbg]$/.test(lower) || /ck$/.test(lower)) return 1;
      // 소리 안 나는 e: name(네임), time(타임) / table(테이블)
      if (/[aeiou][mn]e$/.test(lower)) return 1;
      if (/[^aeiou]le$/.test(lower)) return 8;
      return 0;
    }
    return 0;
  }

  /** josa('score', '이/가') → '가' / josa('total', '으로/로') → '로' */
  function josa(word, pair) {
    const [withB, noB] = pair.split('/');
    const f = finalSound(word);
    if (pair === '으로/로') return f === 0 || f === 8 ? noB : withB;
    return f === 0 ? noB : withB;
  }

  /* ---------- 철자 비슷한지 재기 (오타 알림용) ---------- */
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 99;
    const prev = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      let diag = prev[0];
      prev[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = prev[j];
        prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
        diag = tmp;
      }
    }
    return prev[b.length];
  }

  /* ---------- 어떤 언어 코드처럼 보이는지 추측하기 ----------
   * 각 언어 파일의 detect: [{ re: /정규식/g, w: 점수, max: 최대 횟수 }] 를 모아서 점수를 매겨요.
   * 1등이 5점 이상이고, 2등보다 확실히(2배 이상) 높을 때만 "이 언어 같아요"라고 판단해요. */
  function guessLanguage(src) {
    if (!src || !src.trim()) return null;
    // 문자열 안의 글자에 속지 않게 따옴표 안은 비워요
    const text = String(src).replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');
    const scores = Baekji.languageOrder.map((id) => {
      const lang = Baekji.languages[id];
      let score = 0;
      (lang.detect || []).forEach((sig) => {
        const re = new RegExp(sig.re.source, sig.re.flags.includes('g') ? sig.re.flags : sig.re.flags + 'g');
        const hits = (text.match(re) || []).length;
        score += sig.w * Math.min(hits, sig.max || 1);
      });
      return { id, score };
    }).sort((a, b) => b.score - a.score);
    const [best, second] = scores;
    if (!best || best.score < 5) return null;
    if (second && best.score < second.score * 2 + 1) return null;
    return { id: best.id, scores };
  }

  Baekji.guessLanguage = guessLanguage;
  Baekji.util = { esc, josa, finalSound, levenshtein };
})(typeof window !== 'undefined' ? window : globalThis);

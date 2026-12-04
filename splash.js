/* ==========================================================
 * 백지탈출 — splash.js  (시작 화면 · 스플래시)
 *
 * 앱을 켜면 코랄 화면 가운데에서 로고가 "통!" 튀어나오고,
 * 줄 3개 → 커서 깜빡 → "백지탈출" 타이핑 → 부제 순서로 나타난 뒤
 * 코랄 화면이 사이드바(휴대폰은 머리줄) 로고 자리로 쏙 줄어들며 앱이 드러나요.
 *
 * - 보일지 말지는 index.html <head>의 작은 스크립트가 정해요 (세션당 한 번)
 * - 0.0~2.0초 등장 애니메이션은 style.css "10. 시작 화면"의 CSS가 담당
 * - 이 파일은 ⑥ 전환(2.0초 / 클릭·탭 / [건너뛰기] / Esc·Enter)만 맡아요
 * ========================================================== */
(function () {
  'use strict';

  /* 전환 뒤에 보여줄 화면: 🏠 홈 대시보드.
     (새로고침했을 때는 스플래시가 안 나와서 마지막으로 보던 화면이 그대로 열려요) */
  const AFTER_SPLASH = 'home';

  const EXIT_AT = 2000;      // 애니메이션 시작 후 전환을 시작할 시각(ms)
  const REDUCED_HOLD = 500;  // 움직임 줄이기 설정이면: 코랄 화면을 보여줄 시간(ms)

  const html = document.documentElement;
  const splash = document.getElementById('splash');
  if (!splash) return;

  // 이번에 안 보여주는 경우: 화면에서 아예 치워요
  if (!html.classList.contains('splash-on')) { splash.remove(); return; }
  clearTimeout(window.__splashFailSafe);

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const app = document.querySelector('.app');
  const logoWrap = splash.querySelector('.sp-logo-wrap');
  const fadeParts = splash.querySelectorAll('.sp-word, .sp-sub, .sp-dots, .sp-skip');

  let leaving = false;
  let timer = null;

  // 스플래시 뒤에서 미리 첫 화면을 준비해 둬요
  try { if (window.BaekjiApp && AFTER_SPLASH) window.BaekjiApp.setMode(AFTER_SPLASH); } catch (e) { console.error(e); }
  if (app) app.inert = true; // 스플래시가 떠 있는 동안 뒤 화면은 눌리지 않게

  /* ---------- 언제 넘어갈지 ---------- */
  if (reduce) {
    timer = setTimeout(leave, REDUCED_HOLD);
  } else if (window.__splashT0) {
    timer = setTimeout(leave, Math.max(0, EXIT_AT - (performance.now() - window.__splashT0)));
  } else {
    splash.addEventListener('animationstart', function first() {
      splash.removeEventListener('animationstart', first);
      clearTimeout(timer);
      timer = setTimeout(leave, EXIT_AT);
    });
    timer = setTimeout(leave, EXIT_AT + 1200); // 애니메이션 소식이 없을 때를 위한 예비 타이머
  }

  /* ---------- 건너뛰기: 아무 곳이나 클릭/탭, [건너뛰기], Esc·Enter·Space ---------- */
  splash.addEventListener('pointerdown', (e) => { e.preventDefault(); leave(); });
  splash.addEventListener('click', leave); // 키보드로 [건너뛰기]를 누른 경우
  document.addEventListener('keydown', onKey, true);
  function onKey(e) {
    if (!['Escape', 'Enter', ' ', 'Spacebar'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    leave();
  }

  /* ---------- 로고가 들어갈 자리: 사이드바 로고 (휴대폰은 머리줄 로고) ---------- */
  function target() {
    const cands = document.querySelectorAll('.sidebar .brand-mark, .topbar .tb-logo');
    for (const n of cands) {
      const r = n.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2, size: 40 };
  }

  /* ---------- ⑥ 전환 ---------- */
  function leave() {
    if (leaving) return;
    leaving = true;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey, true);
    if (app) app.inert = false;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      splash.remove();
      html.classList.remove('splash-on');
      html.classList.add('splash-reveal'); // 사이드바 로고가 살짝 페이드인
      setTimeout(() => html.classList.remove('splash-reveal'), 800);
      document.dispatchEvent(new CustomEvent('baekji:splash-done'));
    };
    setTimeout(finish, 1200); // 어떤 경우에도 화면이 남지 않게

    if (!splash.animate) { finish(); return; }

    // 움직임 줄이기: 그냥 부드럽게 사라져요
    if (reduce) {
      splash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease', fill: 'forwards' }).onfinish = finish;
      return;
    }

    const t = target();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const R = Math.ceil(Math.hypot(Math.max(t.x, vw - t.x), Math.max(t.y, vh - t.y))) + 24;
    const ease = 'cubic-bezier(.7, 0, .25, 1)';

    // 코랄 화면이 로고 자리로 동그랗게 줄어들어요
    splash.animate([
      { clipPath: `circle(${R}px at ${t.x}px ${t.y}px)` },
      { clipPath: `circle(${Math.max(2, t.size / 2)}px at ${t.x}px ${t.y}px)` },
    ], { duration: 580, easing: ease, fill: 'forwards' }).onfinish = finish;

    // 가운데 로고는 작아지며 그 자리로 날아가요
    const lr = logoWrap.getBoundingClientRect();
    const dx = t.x - (lr.left + lr.width / 2);
    const dy = t.y - (lr.top + lr.height / 2);
    const k = t.size / lr.width;
    logoWrap.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { transform: `translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0 },
    ], { duration: 540, easing: ease, fill: 'forwards' });

    // 글자·점·버튼은 먼저 살짝 사라져요
    // (아직 안 나온 글자는 지금 투명도에서 시작해서, 건너뛸 때 갑자기 번쩍 보이지 않아요)
    fadeParts.forEach((n) => {
      const from = getComputedStyle(n).opacity;
      n.animate([{ opacity: from }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
    });
  }
})();

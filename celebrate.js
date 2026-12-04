/* ==========================================================
 * 백지탈출 — celebrate.js  (축하 효과)
 *
 * - confetti(): 1초 안쪽의 짧은 컨페티 (외부 라이브러리 없이 canvas로)
 *   조각 색: 코랄 + 분류 4색(🟦 문법 · 🟪 도구 · 🟨 내 이름 · 🟩 값)
 * - badgeCard(badges): 화면 가운데 작은 "새 배지!" 카드 (3초 뒤 저절로 닫혀요)
 * - 동작 줄이기(prefers-reduced-motion) 설정이면 컨페티는 생략해요
 * ========================================================== */
(function () {
  'use strict';

  const COLORS = ['#ff6b4a', '#ff8a6e', '#2554d6', '#8a3bd1', '#ecc531', '#1f9d55'];
  const DURATION = 950; // ms — 1초 안쪽
  const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let canvas = null;
  let raf = 0;

  /**
   * 컨페티 한 번 터뜨리기.
   * opt.x, opt.y: 터지는 위치 (기본: 화면 가운데 조금 위)
   */
  function confetti(opt) {
    if (reduced()) return;
    const o = opt || {};
    const W = window.innerWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'confetti-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
    }
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = o.x != null ? o.x : W / 2;
    const cy = o.y != null ? o.y : H * 0.38;
    const count = W < 600 ? 70 : 110;
    const parts = [];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 260 + Math.random() * 520; // px/s
      parts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp * 0.75 - 320,
        w: 6 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 14,
        c: COLORS[i % COLORS.length],
        round: Math.random() < 0.3,
      });
    }

    cancelAnimationFrame(raf);
    const t0 = performance.now();
    let last = t0;
    const frame = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const life = (now - t0) / DURATION;
      ctx.clearRect(0, 0, W, H);
      if (life >= 1) { canvas.remove(); canvas = null; return; }
      ctx.globalAlpha = life < 0.65 ? 1 : 1 - (life - 0.65) / 0.35;
      for (const p of parts) {
        p.vy += 980 * dt;        // 중력
        p.vx *= 0.985;           // 공기 저항
        p.vy *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 1.3)) + 1);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  /* ---------- "새 배지!" 카드 ---------- */
  let cardEl = null;
  let cardTimer = null;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function closeCard() {
    clearTimeout(cardTimer);
    if (!cardEl) return;
    const el = cardEl;
    cardEl = null;
    el.classList.add('closing');
    setTimeout(() => el.remove(), reduced() ? 0 : 220);
  }

  /** badges: [{ icon, name, how }] — 한 번에 여러 개를 받으면 한 카드에 같이 보여줘요 */
  function badgeCard(badges) {
    if (!badges || !badges.length) return;
    closeCard();
    const one = badges.length === 1;
    const el = document.createElement('div');
    el.className = 'badge-pop';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="bp-card">
        <p class="bp-eyebrow">${one ? '새 배지!' : `새 배지 ${badges.length}개!`}</p>
        <div class="bp-list">${badges.map((b) => `
          <div class="bp-item"><span class="bp-ic" aria-hidden="true">${esc(b.icon)}</span>
            <span><b>${esc(b.name)}</b><small>${esc(b.got || b.how)}</small></span></div>`).join('')}
        </div>
        <button type="button" class="bp-close" aria-label="닫기">×</button>
      </div>`;
    el.addEventListener('click', closeCard);
    document.body.appendChild(el);
    cardEl = el;
    cardTimer = setTimeout(closeCard, 3000);
  }

  window.BaekjiCelebrate = { confetti, badgeCard, reduced };
})();

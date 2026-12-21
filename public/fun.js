'use strict';
// Efek umum: konfeti dan kembang api sederhana (dipakai Tebak Kata dan Wanderland).
function confetti(ms = 3500, power = 1) {
  const c = document.createElement('canvas');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99';
  c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext('2d'); const cols = ['#ffd54a', '#ff5a8a', '#4fc3f7', '#7be08e', '#c77dff', '#ff9a3c'];
  const ps = Array.from({ length: Math.round(160 * power) }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 4, s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  (function f(t) {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vy += 0.03; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
    if (t - t0 < ms) requestAnimationFrame(f); else c.remove();
  })(t0);
}

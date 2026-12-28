'use strict';
// Efek mode Ilegal: Bomb, +All (roda), Challenge, Imun, Escape, Reverse Galaksi, Batal+, +8/+20/+50, Skip-Reverse
const IL_WCOL = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00', '#00acc1'];
const ilRnd = (a, b) => a + Math.random() * (b - a);
function ilBolt(at, c = '#fff27a', n = 6) {
  const NS = 'http://www.w3.org/2000/svg'; const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`); svg.setAttribute('class', 'ufx'); svg.style.cssText = 'inset:0;width:100%;height:100%;z-index:80;filter:drop-shadow(0 0 8px ' + c + ')';
  let p = '';
  for (let i = 0; i < n; i++) { let x = at.x + ilRnd(-260, 260), y = -10, d = `M${x | 0} ${y}`; while (y < at.y) { y += ilRnd(30, 60); x += (at.x - x) * 0.25 + ilRnd(-32, 32); d += `L${x | 0} ${y | 0}`; } p += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${ilRnd(2, 5)}" stroke-linejoin="round"/>`; }
  svg.innerHTML = p; unAdd(svg, 700); svg.animate([{ opacity: 1 }, { opacity: 0.2, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
}
const ilBall = (txt, cls = '') => `<div class="ilBall ${cls}">${txt}</div>`;
function ilEmoji(emo, at, size = 70, ms = 1100, z = 86) {
  const d = unLayer(`left:${at.x}px;top:${at.y}px;font-size:${size}px;z-index:${z};line-height:1`, ms + 100); d.textContent = emo;
  d.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: 'translate(-50%,-60%) scale(1.3)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-90%) scale(1)', opacity: 0 }], { duration: ms, fill: 'forwards' });
  return d;
}

// ---------- sinematik layar penuh ----------
function ilStage(ms, bg, z = 87) {
  const d = unLayer(`inset:0;z-index:${z};overflow:hidden;background:${bg}`, ms + 400);
  d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
  return d;
}
function ilRays(stage, col, at, ms, size = 1600) {
  const r = document.createElement('div');
  r.style.cssText = `position:absolute;left:${at.x - size / 2}px;top:${at.y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:repeating-conic-gradient(${col}66 0 7deg,transparent 7deg 20deg);-webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 62%);mask:radial-gradient(circle,#000 0,#000 18%,transparent 62%)`;
  stage.appendChild(r); r.animate([{ transform: 'rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'rotate(80deg)', opacity: 1 }], { duration: ms, fill: 'forwards' }); return r;
}
function ilGiant(stage, face, at, size, ms, o = {}) { // kartu raksasa muncul dengan miring 3D
  const w = document.createElement('div'); w.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;perspective:900px;filter:drop-shadow(0 0 40px ${o.glow || '#ffd54a'}) drop-shadow(0 20px 30px #000a)`;
  w.innerHTML = card(face, { nm: true, style: `--w:${size}px` }); const c = w.firstElementChild; c.style.cssText += ';position:absolute;left:0;top:0;transform:translate(-50%,-50%)';
  stage.appendChild(w);
  const r0 = o.r0 == null ? -14 : o.r0;
  c.animate([{ transform: `translate(-50%,-50%) scale(.05) rotateY(${o.ry || 200}deg) rotate(${r0 * 3}deg)`, opacity: 0 }, { transform: `translate(-50%,-50%) scale(1.25) rotateY(-12deg) rotate(${r0}deg)`, opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,-50%) scale(1) rotateY(6deg) rotate(2deg)', offset: 0.45 }, { transform: 'translate(-50%,-50%) scale(1.04) rotateY(-4deg) rotate(0deg)', offset: 0.8 }, { transform: `translate(-50%,-50%) scale(${o.out || 1.7}) rotateY(0) rotate(0)`, opacity: 0 }], { duration: ms, fill: 'forwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
  return c;
}
function ilRain(emoji, n, ms, size = 34) {
  for (let i = 0; i < n; i++) { const d = unLayer(`left:${ilRnd(2, 98)}%;top:-40px;font-size:${size * ilRnd(0.7, 1.4)}px;z-index:88;line-height:1`, ms + 900); d.textContent = emoji; d.animate([{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: `translateY(${innerHeight + 80}px) rotate(${ilRnd(-540, 540)}deg)`, opacity: 1 }], { duration: ilRnd(900, 1500), delay: ilRnd(0, ms * 0.6), easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'both' }); }
}
function ilDraw(svg, ms, delay = 0) { svg.querySelectorAll('path,line,circle,polyline').forEach((p) => { const L = p.getTotalLength ? Math.ceil(p.getTotalLength()) + 4 : 400; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: ms, delay, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }); }); }
const ilFace = (pid) => `skins/s${(state.skinIds && state.skinIds[pid]) | 0}.webp`;
function ilHexDome(at, r, col, ms) {
  const NS = 'http://www.w3.org/2000/svg'; const d = unLayer(`left:${at.x - r}px;top:${at.y - r}px;width:${r * 2}px;height:${r * 2}px;z-index:84`, ms + 200);
  let hx = ''; const hs = 17;
  for (let row = -6; row <= 6; row++) for (let q = -6; q <= 6; q++) { const x = 100 + q * hs * 1.73 + (row % 2) * hs * 0.865, y = 100 + row * hs * 1.5; if (Math.hypot(x - 100, y - 100) > 92) continue; const pts = [0, 1, 2, 3, 4, 5].map((k) => `${(x + hs * 0.95 * Math.cos(Math.PI / 3 * k + Math.PI / 6)).toFixed(1)},${(y + hs * 0.95 * Math.sin(Math.PI / 3 * k + Math.PI / 6)).toFixed(1)}`).join(' '); hx += `<polygon points="${pts}" fill="${col}22" stroke="${col}" stroke-width="1.6" style="animation:ilhex 1.2s ${((x + y) % 7) * 0.08}s both"/>`; }
  d.innerHTML = `<svg viewBox="0 0 200 200" width="100%" height="100%" style="overflow:visible"><circle cx="100" cy="100" r="96" fill="${col}18" stroke="${col}" stroke-width="4"/>${hx}</svg>`;
  d.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.35 }, { transform: 'scale(1)', opacity: 1, offset: 0.55 }, { transform: 'scale(1)', opacity: 1, offset: 0.85 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: ms, fill: 'forwards' });
  return d;
}
function ilVs(a, b) { // layar VS: dua potret menghantam dari kiri dan kanan
  const m = { x: innerWidth / 2, y: innerHeight * 0.42 }; const sz = Math.min(innerHeight * 0.5, innerWidth * 0.4);
  const st = ilStage(2300, 'linear-gradient(115deg,#6b0f1acc 0 49.5%,#fff 49.5% 50.5%,#0f3b8acc 50.5% 100%)');
  const lines = document.createElement('div'); lines.style.cssText = 'position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff14 0 3px,transparent 3px 26px)'; st.appendChild(lines);
  const mk = (pid, side) => { const nm = (unPl(pid) || {}).name || ''; const w = document.createElement('div'); w.style.cssText = `position:absolute;${side}:${innerWidth * 0.04}px;top:${m.y - sz / 2}px;height:${sz}px;text-align:center`; w.innerHTML = `<img src="${ilFace(pid)}" style="height:${sz}px;filter:drop-shadow(0 0 24px ${side === 'left' ? '#ff4a3a' : '#4aa3ff'}) drop-shadow(0 10px 12px #000)"><div style="font:900 ${Math.max(16, sz * 0.08)}px 'Arial Black',Impact,sans-serif;color:#fff;-webkit-text-stroke:2px #000;paint-order:stroke fill;margin-top:-6px">${esc(nm)}</div>`; st.appendChild(w); const dir = side === 'left' ? -1 : 1; w.animate([{ transform: `translateX(${dir * innerWidth * 0.6}px) skewX(${-dir * 14}deg)`, opacity: 0 }, { transform: 'translateX(0) skewX(0)', opacity: 1, offset: 0.28 }, { transform: `translateX(${-dir * 14}px)`, offset: 0.34 }, { transform: 'translateX(0)', offset: 0.4 }, { transform: 'translateX(0)', offset: 0.85 }, { transform: `translateX(${dir * innerWidth * 0.5}px)`, opacity: 0 }], { duration: 2200, fill: 'forwards', easing: 'cubic-bezier(.2,.9,.3,1)' }); };
  mk(a, 'left'); mk(b, 'right');
  const vs = document.createElement('div'); vs.style.cssText = `position:absolute;left:${m.x}px;top:${m.y}px;width:${sz * 0.62}px;transform:translate(-50%,-50%)`;
  vs.innerHTML = `<svg viewBox="0 0 220 150" width="100%" style="overflow:visible;filter:drop-shadow(0 0 18px #ffd54a) drop-shadow(0 6px 0 #000a)"><defs><linearGradient id="vsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c2"/><stop offset=".5" stop-color="#ffc400"/><stop offset="1" stop-color="#b86a00"/></linearGradient></defs><text x="110" y="122" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="130" fill="url(#vsg)" stroke="#000" stroke-width="9" stroke-linejoin="round" paint-order="stroke" letter-spacing="-6">VS</text></svg>`;
  st.appendChild(vs); vs.animate([{ transform: 'translate(-50%,-50%) scale(5)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(.85)', opacity: 1, offset: 0.34 }, { transform: 'translate(-50%,-50%) scale(1.12)', offset: 0.42 }, { transform: 'translate(-50%,-50%) scale(1)', offset: 0.5 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.85 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 2200, fill: 'forwards' });
  setTimeout(() => { unFlash('#fff', 0.8); unShake(1.8, 500); ilBolt(m, '#fff27a', 5); unRingAt(m, '#ffd54a', 700, 4, 9); unSparks(m, ['#ffd54a', '#fff', '#ff5a4a', '#4aa3ff'], 50, 330, 1000); tone('bang'); }, 640);
  setTimeout(() => { const sw = document.createElement('div'); sw.style.cssText = `position:absolute;left:${m.x}px;top:${m.y + sz * 0.42}px;font-size:${sz * 0.34}px;transform:translate(-50%,-50%);filter:drop-shadow(0 0 18px #ffd54a)`; sw.textContent = '⚔️'; st.appendChild(sw); sw.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(-180deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(8deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }); tone('accuse'); }, 900);
}
function ilVerdict(ok, at, benAt) { // centang / silang digambar langsung
  const col = ok ? '#3fd86a' : '#ff3a2a'; const sz = Math.min(innerHeight * 0.5, 330);
  const st = ilStage(1900, ok ? 'radial-gradient(#06310f00 0,#06310fcc 80%)' : 'radial-gradient(#3a000000 0,#3a0000dd 80%)', 88);
  ilRays(st, col, at, 1900, 1400);
  const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${at.x - sz / 2}px;top:${at.y - sz / 2}px;width:${sz}px;height:${sz}px;filter:drop-shadow(0 0 22px ${col}) drop-shadow(0 8px 0 #000a)`;
  d.innerHTML = ok ? `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${col}22" stroke="${col}" stroke-width="7"/><path d="M24 53 L43 72 L78 30" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>` : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="${col}22" stroke="${col}" stroke-width="7"/><path d="M28 28 L72 72 M72 28 L28 72" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/></svg>`;
  st.appendChild(d); ilDraw(d.firstElementChild, 520, 120);
  d.animate([{ transform: 'scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(3deg)', opacity: 1, offset: 0.25 }, { transform: 'scale(1)', offset: 0.4 }, { transform: 'scale(1)', opacity: 1, offset: 0.85 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 1800, fill: 'forwards' });
  setTimeout(() => { unFlash(col, 0.4); unShake(ok ? 0.8 : 1.6, 500); unRingAt(at, col, 600, 3, 9); unSparks(at, ok ? [col, '#ffe14a', '#fff'] : [col, '#555', '#fff'], 40, 280, 1000); tone(ok ? 'subok' : 'alarm'); if (ok) confetti(1400, 0.8); else for (let i = 0; i < 12; i++) { const sh = unLayer(`left:${at.x}px;top:${at.y}px;width:${ilRnd(20, 50)}px;height:${ilRnd(20, 50)}px;background:#b3150c;clip-path:polygon(0 0,100% 20%,70% 100%,10% 80%);z-index:89`, 1000); const a = ilRnd(0, 6.28), dd = ilRnd(100, 300); sh.animate([{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * dd}px,${Math.sin(a) * dd + 120}px) rotate(${ilRnd(-500, 500)}deg)`, opacity: 0 }], { duration: 950, fill: 'forwards', easing: 'cubic-bezier(.2,.6,.4,1)' }); } }, 380);
}

function unPlayIl(e) {
  const last = e.cards[e.cards.length - 1]; if (!last) return; const v = last.f.v; const c = unCenter();
  setTimeout(() => {
    if (v === 'W50') {
      const st = ilStage(2600, 'radial-gradient(#4a2c00cc,#0a0500f2 75%)'); ilRays(st, '#ffd54a', c, 2600);
      ilGiant(st, last.f, { x: c.x, y: c.y - 20 }, Math.min(innerHeight * 0.34, 260), 2500, { glow: '#ffd54a', out: 2.2 });
      [300, 700, 1100, 1500].forEach((t) => setTimeout(() => { ilBolt({ x: c.x + ilRnd(-200, 200), y: c.y }, '#fff27a', 5); unFlash('#ffe14a', 0.35); }, t));
      setTimeout(() => { unShake(2.2, 900); unCrack(c); unRingAt(c, '#ffd54a', 900, 5, 10); unSparks(c, ['#ffd54a', '#fff', '#ff9a1a'], 70, 420, 1300); tone('bang'); }, 650);
      ilRain('🪙', 34, 1400, 40); ilRain('✨', 16, 1200, 28); tone('subok'); setTimeout(() => tone('subok'), 400);
      const cap = unLayer(`left:50%;top:${c.y + Math.min(innerHeight * 0.26, 210)}px;z-index:90;font:900 34px 'Arial Black',Impact;color:#fff3b0;-webkit-text-stroke:2px #5a3a00;letter-spacing:4px;white-space:nowrap`, 2400); cap.textContent = 'MEGA +50'; cap.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2300, fill: 'forwards' });
    } else if (v === 'W20') {
      const st = ilStage(2000, 'radial-gradient(#3d2a00bb,#0a0600ee 75%)'); ilRays(st, '#ffd54a', c, 2000, 1300);
      ilGiant(st, last.f, { x: c.x, y: c.y - 20 }, Math.min(innerHeight * 0.3, 230), 1950, { glow: '#ffd54a', out: 1.9, r0: 10 });
      setTimeout(() => { unShake(1.3, 600); unRingAt(c, '#ffd54a', 700, 4, 9); unSparks(c, ['#ffd54a', '#fff'], 46, 320, 1100); ilBolt(c, '#fff27a', 3); tone('bang'); }, 520);
      const from = { x: c.x, y: -60 }; for (let i = 0; i < 20; i++) unArc(cardBack(), { x: ilRnd(0, innerWidth), y: -80 }, { x: ilRnd(innerWidth * 0.2, innerWidth * 0.8), y: innerHeight + 60 }, { w: 58, ms: ilRnd(800, 1200), delay: 400 + i * 45, lift: 0, r: ilRnd(-360, 360), s0: 1, sm: 1, fade: true });
      tone('subok');
    }
    else if (v === 'D8') { unRingAt(c, '#ff8a3a', 400, 3, 6); unSparks(c, ['#ff8a3a', '#fff', '#ffd54a'], 24, 200, 800); unBurst('+8!', '#d9531e', { x: c.x, y: c.y - 40 }, 190, 900); tone('bang'); }
    else if (v === 'SR') { unRingAt(c, '#4fc3f7', 420, 3, 6); unBurst('SKIP\nREVERSE', '#1e88e5', { x: c.x, y: c.y - 40 }, 210, 900); tone('throw'); }
    else if (v === 'GX' || v === 'RB' || v === 'ES') { unRingAt(c, v === 'ES' ? '#ffffff' : '#c77dff', 360, 3, 5); unSparks(c, v === 'ES' ? ['#fff', '#e53935', '#fdd835'] : ['#c77dff', '#4fc3f7', '#fff'], 20, 150); }
  }, 450);
}
function ilWheelOverlay(e) {
  const n = e.res.length; const S = Math.max(70, Math.min(150, (innerWidth * 0.9) / Math.min(n, 5) - 26));
  const seg = 360 / e.vals.length; const R = S / 2;
  const box = document.createElement('div'); box.className = 'ilWheelBox';
  const conic = e.vals.map((_, i) => `${IL_WCOL[i % 7]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',');
  box.innerHTML = `<div class="ilWTitle">+ALL!</div><div class="ilWRow">${e.res.map((x) => `<div class="ilWh" style="--S:${S}px"><div class="ilWheel" style="background:conic-gradient(${conic})">${e.vals.map((v, i) => `<b style="transform:translate(-50%,-50%) rotate(${(i + 0.5) * seg}deg) translateY(${-R * 0.64}px);font-size:${S * 0.15}px">+${v}</b>`).join('')}<i class="hub"></i></div><div class="ilWNm">${esc((unPl(x.pid) || {}).name || '')}</div><div class="ilWRes"></div></div>`).join('')}</div>`;
  document.body.appendChild(box);
  box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'forwards' });
  box.querySelectorAll('.ilWh').forEach((el, i) => {
    const x = e.res[i]; const idx = Math.max(0, e.vals.indexOf(x.v)); const w = el.querySelector('.ilWheel');
    const fin = 360 * (4 + (i % 3)) - (idx + 0.5) * seg + ilRnd(-0.35, 0.35) * seg;
    const an = w.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${fin}deg)` }], { duration: 2300 + i * 150, easing: 'cubic-bezier(.12,.7,.12,1)', fill: 'forwards' });
    let ticks = 0; const tk = setInterval(() => { if (ticks++ < 14) tone('click'); }, 150); setTimeout(() => clearInterval(tk), 2300);
    an.onfinish = () => {
      const r = el.querySelector('.ilWRes'); r.textContent = x.blocked ? '🛡 KEBAL' : `+${x.v}`; r.className = 'ilWRes show ' + (x.blocked ? 'blk' : x.v >= 20 ? 'huge' : x.v >= 8 ? 'big' : '');
      r.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.35)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 400 });
      if (!x.blocked) tone(x.v >= 10 ? 'alarm' : 'point'); else tone('subok');
    };
  });
  const out = 2300 + n * 150 + 1700;
  setTimeout(() => { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).onfinish = () => box.remove(); }, out);
}
function ilBomb(e) {
  const c = unCenter(); tone('sonar');
  const b = unLayer(`left:${c.x}px;top:${c.y}px;font-size:92px;z-index:86;line-height:1`, 1500); b.textContent = '💣';
  b.animate([{ transform: 'translate(-50%,-420%) rotate(-40deg) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(10deg) scale(1.1)', opacity: 1, offset: 0.45 }, { transform: 'translate(-50%,-80%) rotate(-6deg) scale(1)', offset: 0.6 }, { transform: 'translate(-50%,-50%) rotate(4deg) scale(1.2)', offset: 0.78 }, { transform: 'translate(-50%,-50%) scale(1.5)', opacity: 1, offset: 0.95 }, { transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }], { duration: 1000, fill: 'forwards' });
  for (let i = 0; i < 12; i++) setTimeout(() => unSparks({ x: c.x + 26, y: c.y - 62 }, ['#ffd54a', '#ff8a1a'], 3, 40, 300), 450 + i * 40);
  setTimeout(() => {
    tone('bang'); unFlash('#fff', 0.95); unShake(2.4, 1000); unVignette('#ff6a1aaa', 1000, 0.9);
    const ball = unLayer(`left:${c.x - 60}px;top:${c.y - 60}px;width:120px;height:120px;border-radius:50%;background:radial-gradient(#fff 0,#ffe14a 25%,#ff7a1a 55%,#c0200000 72%);z-index:84`, 1000);
    ball.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(5.2)', opacity: 0.95, offset: 0.4 }, { transform: 'scale(7)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'forwards' });
    unRingAt(c, '#ffd54a', 900, 4, 10); unRingAt(c, '#ff5a1a', 650, 3, 14);
    unSparks(c, ['#ffd54a', '#ff7a1a', '#fff', '#444'], 56, 380, 1100); unCrack(c);
    for (let i = 0; i < 7; i++) { const s = unLayer(`left:${c.x}px;top:${c.y}px;width:${ilRnd(60, 120)}px;height:${ilRnd(60, 120)}px;border-radius:50%;background:radial-gradient(#777c,#2228);z-index:82`, 1700); const a = ilRnd(0, 6.28), d = ilRnd(60, 220); s.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0.9 }, { transform: `translate(${Math.cos(a) * d - 60}px,${Math.sin(a) * d - 120}px) scale(2.2)`, opacity: 0 }], { duration: 1500, fill: 'forwards' }); }
    unBurst('BOOM!', '#e8501a', { x: c.x, y: c.y - 40 }, 300, 1000, '#fff3b0');
    const ps = state.players.filter((p) => !p.elim && !p.gone && !p.place);
    for (let i = 0; i < Math.min(18, Math.max(6, e.moved)); i++) { const a = ps[(Math.random() * ps.length) | 0], bb = ps[(Math.random() * ps.length) | 0]; unArc(cardBack(), i % 3 ? c : unPos(a.id), unPos(bb.id), { w: 54, ms: 700, delay: 80 + i * 40, lift: ilRnd(-180, -40), r: ilRnd(-300, 300), s0: 0.9, fade: true }); }
    if (e.changed) setTimeout(() => { unRingAt(c, UC[e.color] || '#fff', 420, 3, 8); unTag('KARTU MEJA BERUBAH!', '#ffe14a', { x: c.x, y: c.y + 80 }, 30); tone('point'); const d = $('#unDisc'); if (d) d.animate([{ transform: 'rotateY(0) scale(1)' }, { transform: 'rotateY(360deg) scale(1.2)', offset: 0.5 }, { transform: 'rotateY(360deg) scale(1)' }], { duration: 700 }); }, 900);
  }, 1000);
}
function ilChalRes(e) {
  const by = unPl(e.by), tg = unPl(e.target), ben = unPl(e.ben); if (!by || !tg || !ben) return;
  const box = document.createElement('div'); box.className = 'ilChalRes';
  box.innerHTML = `<div class="unChalH"><span>${esc(by.name)}</span><i>⚔</i><span>${esc(tg.name)}</span></div><div class="unChalO">${e.opts.map((f, i) => `<div class="unOpt ${i === e.ans ? 'ans' : 'no'} ${i === e.pick ? 'pick' : ''}">${card(f, { nm: true })}<em>${i === e.ans ? '✔ KARTU RAHASIA' : ''}${i === e.pick ? (i === e.ans ? '' : '✘ tebakan') : ''}</em></div>`).join('')}</div>`;
  document.body.appendChild(box);
  box.animate([{ opacity: 0, transform: 'translate(-50%,-30%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 300, fill: 'forwards' });
  setTimeout(() => { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = () => box.remove(); }, 3000);
  setTimeout(() => {
    const at = unPos(e.target); const col = e.ok ? '#3fd86a' : '#ff4a3a';
    ilVerdict(e.ok, { x: innerWidth / 2, y: innerHeight * 0.42 }, at);
    const to = unCenter(); const from = unPos(e.ben);
    if (e.give) { setTimeout(() => unTag(`${esc(ben.name)} memilih ${e.n} kartu untuk dihibahkan!`, '#7be08e', { x: from.x, y: from.y - 20 }, 24), 900); return; }
    for (let i = 0; i < Math.min(5, e.n); i++) unArc(cardBack(), from, to, { w: 62, ms: 520, delay: 900 + i * 90, r: 30 + i * 30, lift: -80, land: () => { if (i === 0) tone('repair'); } });
    setTimeout(() => unTag(`${esc(ben.name)} buang ${e.n} kartu`, '#7be08e', { x: from.x, y: from.y - 20 }, 26), 1100);
    if (!e.ok) setTimeout(() => unCry(e.target, '😭'), 600);
  }, 500);
}
function unFxIl(k, e) {
  switch (k) {
    case 'shield': {
      const at = unPos(e.pid); const c = unCenter(); const st = ilStage(2200, 'radial-gradient(#06242c00 0,#02121bd9 80%)');
      ilRays(st, '#9ee7ff', c, 2200, 1200);
      const g = ilGiant(st, { c: 'W', v: 'IM' }, { x: c.x, y: c.y - 10 }, Math.min(innerHeight * 0.34, 250), 2100, { glow: '#9ee7ff', out: 0.35, r0: -6 });
      setTimeout(() => { const tgt = unPos(e.pid); const gc = g.getBoundingClientRect(); ilHexDome(at, 96, '#9ee7ff', 1900); unRingAt(at, '#9ee7ff', 420, 4, 7); unRingAt(at, '#ffe14a', 300, 2, 5); unSparks(at, ['#9ee7ff', '#fff', '#ffe14a'], 40, 200, 1000); ilEmoji('🛡️', at, 86, 1300); tone('subok'); }, 900);
      for (let i = 0; i < 26; i++) { const w = unLayer(`left:${ilRnd(10, 90)}%;top:${ilRnd(40, 105)}%;width:${ilRnd(40, 110)}px;height:${ilRnd(40, 110)}px;border-radius:50%;background:radial-gradient(#d8fbffaa,#9ee7ff00 70%);z-index:88`, 2300); w.animate([{ transform: 'translateY(0) scale(.5)', opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { transform: `translateY(-${ilRnd(150, 360)}px) scale(1.4)`, opacity: 0 }], { duration: ilRnd(1400, 2200), delay: ilRnd(0, 900), fill: 'both' }); }
      tone('sonar'); setTimeout(() => tone('point'), 300); break;
    }
    case 'imun': {
      const at = unPos(e.pid); const col = '#9ee7ff';
      const dome = ilHexDome(at, 100, col, 1500); unFlash('#bff4ff', 0.45); tone('bang');
      setTimeout(() => {
        const cr = unLayer(`inset:0;z-index:88`, 1000); unCrack(at); unShake(1.4, 500);
        for (let i = 0; i < 24; i++) { const sh = unLayer(`left:${at.x}px;top:${at.y}px;width:${ilRnd(16, 44)}px;height:${ilRnd(16, 44)}px;background:linear-gradient(135deg,#fff,${col});clip-path:polygon(25% 0,100% 15%,80% 100%,0 70%);z-index:90;opacity:.95`, 1100); const a = ilRnd(0, 6.28), d = ilRnd(90, 260); sh.animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(.6)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 90}px) rotate(${ilRnd(-600, 600)}deg) scale(1)`, opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' }); }
        unRingAt(at, col, 520, 4, 9); unRingAt(at, '#ffe14a', 380, 2, 6); unSparks(at, [col, '#fff', '#ffe14a'], 46, 250, 1000);
        const gh = unLayer(`left:${at.x}px;top:${at.y - 30}px;z-index:91;width:120px`, 1400); gh.innerHTML = card({ c: 'W', v: 'IM' }, { nm: true, style: '--w:120px' }); gh.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0, filter: 'blur(6px)' }, { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 0.95, filter: 'blur(0)', offset: 0.3 }, { transform: 'translate(-50%,-150%) scale(1)', opacity: 0, filter: 'blur(4px)' }], { duration: 1300, fill: 'forwards' });
        const t = { draw: 'DENDA HANGUS', skip: 'TIDAK DILEWATI', rev: 'TIDAK DIBALIK', ban: 'KEBAL BAN!' }[e.kind] || ''; setTimeout(() => unTag(t, '#9ee7ff', { x: at.x, y: at.y - 70 }, 24), 450); unSeatHit(e.pid, col); tone('subok');
      }, 360);
      break;
    }
    case 'banpick': { // kartu BAN keluar: palu raksasa dan rantai, sebelum pemain memilih
      const c = unCenter(); const val = e.kind === 'val';
      setTimeout(() => {
        const st = ilStage(2300, 'radial-gradient(#3a0000aa,#080000f4 75%)'); ilRays(st, '#ff2a1a', c, 2300, 1500);
        ilGiant(st, val ? { c: 'R', v: 'BN' } : { c: 'W', v: 'BW' }, { x: c.x, y: c.y - 10 }, Math.min(innerHeight * 0.34, 255), 2250, { glow: '#ff2a1a', out: 1.5, r0: -8 });
        const h = document.createElement('div'); h.style.cssText = `position:absolute;left:${c.x + 40}px;top:${c.y - 150}px;font-size:${Math.min(innerHeight * 0.3, 210)}px;line-height:1;transform-origin:85% 90%;filter:drop-shadow(0 0 22px #ff2a1a)`; h.textContent = '🔨'; st.appendChild(h);
        h.animate([{ transform: 'translate(160px,-420px) rotate(70deg) scale(1.4)', opacity: 0 }, { transform: 'translate(160px,-220px) rotate(60deg) scale(1.3)', opacity: 1, offset: 0.3 }, { transform: 'translate(0,0) rotate(-35deg) scale(1)', opacity: 1, offset: 0.46 }, { transform: 'translate(0,0) rotate(-35deg) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(0,0) rotate(-35deg) scale(1)', opacity: 0 }], { duration: 2000, fill: 'forwards', easing: 'cubic-bezier(.6,0,.9,.4)' });
        setTimeout(() => { unFlash('#ff2a1a', 0.55); unShake(2.4, 800); unCrack(c); unRingAt(c, '#ff2a1a', 900, 5, 11); unSparks(c, ['#ff2a1a', '#fff', '#ffb03a'], 60, 380, 1200); tone('bang'); }, 950);
        ilRain('⛓️', 18, 1300, 58);
        const cap = unLayer(`left:50%;top:${c.y + Math.min(innerHeight * 0.27, 215)}px;z-index:90;font:900 ${Math.min(52, innerWidth / 10)}px 'Arial Black',Impact;color:#fff;-webkit-text-stroke:3px #7a0000;letter-spacing:6px;white-space:nowrap;text-shadow:0 0 24px #ff2a1a`, 2200); cap.textContent = 'BAN CARD'; cap.animate([{ transform: 'translate(-50%,0) scale(3)', opacity: 0 }, { transform: 'translate(-50%,0) scale(.9)', opacity: 1, offset: 0.45 }, { transform: 'translate(-50%,0) scale(1)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2100, fill: 'forwards' });
        tone('alarm'); setTimeout(() => tone('alarm'), 500);
      }, 450);
      break;
    }
    case 'ban': { // larangan resmi: tanda terlarang menghantam layar, kartu yang dilarang terkunci
      const c = unCenter(); const val = e.kind === 'val'; const col = val ? '#ff3a2a' : UC[e.c];
      const sz = Math.min(innerHeight * 0.46, 330);
      const st = ilStage(3200, 'radial-gradient(#4a000000 0,#2a0000e6 70%),#000'); ilRays(st, '#ff2a1a', c, 3200, 1700);
      const bf = val ? unBanFace(e.v, e.cc) : { c: e.c, v: 'BN' };
      const sub = document.createElement('div'); sub.style.cssText = `position:absolute;left:${c.x}px;top:${c.y}px;transform:translate(-50%,-50%);filter:drop-shadow(0 0 30px ${col})`; sub.innerHTML = card(bf, { nm: true, style: `--w:${sz * 0.62}px` }); st.appendChild(sub);
      sub.animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-40deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.1) rotate(-6deg)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', offset: 0.3 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-4deg)', opacity: 1, offset: 0.85 }, { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }], { duration: 3000, fill: 'forwards' });
      const no = document.createElement('div'); no.style.cssText = `position:absolute;left:${c.x - sz * 0.5}px;top:${c.y - sz * 0.5}px;width:${sz}px;height:${sz}px;filter:drop-shadow(0 0 26px #ff2a1a) drop-shadow(0 10px 0 #000a)`;
      no.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#ff2a1a14" stroke="#ff2a1a" stroke-width="9"/><path d="M20 20 L80 80" fill="none" stroke="#ff2a1a" stroke-width="10" stroke-linecap="round"/></svg>'; st.appendChild(no);
      no.animate([{ transform: 'scale(5) rotate(-60deg)', opacity: 0 }, { transform: 'scale(5) rotate(-60deg)', opacity: 0, offset: 0.12 }, { transform: 'scale(.9) rotate(4deg)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.06) rotate(0)', offset: 0.36 }, { transform: 'scale(1)', opacity: 1, offset: 0.85 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 3000, fill: 'forwards' });
      setTimeout(() => { unFlash('#ff2a1a', 0.65); unShake(2.6, 900); unCrack(c); unRingAt(c, '#ff2a1a', 1000, 6, 12); unRingAt(c, '#fff', 600, 2, 6); unSparks(c, ['#ff2a1a', '#fff', '#555'], 70, 420, 1300); ilBolt(c, '#ff6a5a', 6); tone('bang'); }, 640);
      ilRain('⛓️', 22, 1400, 62);
      const cap = unLayer(`left:50%;top:${c.y + sz * 0.62}px;z-index:90;font:900 ${Math.min(58, innerWidth / 9)}px 'Arial Black',Impact;color:#fff;-webkit-text-stroke:3px #7a0000;letter-spacing:5px;white-space:nowrap;text-shadow:0 0 26px #ff2a1a`, 3000); cap.textContent = 'TERLARANG!'; cap.animate([{ transform: 'translate(-50%,0) scale(3.5) rotate(-6deg)', opacity: 0 }, { transform: 'translate(-50%,0) scale(.92) rotate(-2deg)', opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,0) scale(1) rotate(-2deg)', opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2900, delay: 500, fill: 'both' });
      const sub2 = unLayer(`left:50%;top:${c.y + sz * 0.62 + 64}px;z-index:90;font:700 ${Math.min(20, innerWidth / 24)}px Arial;color:#ffd0c8;white-space:nowrap;text-shadow:0 2px 4px #000`, 3200); sub2.textContent = (val ? 'Kartu ini (hanya warna ' + UCN[e.cc || 'R'].toLowerCase() + ')' : 'Semua kartu ' + UCN[e.c]) + ' tidak bisa dimainkan sampai game selesai'; sub2.animate([{ transform: 'translate(-50%,0)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 3000, delay: 700, fill: 'both' });
      // label terbang ke papan larangan
      setTimeout(() => { const b = unRect(document.querySelector('#unBanC')); const chip = unXCard(bf, 64); unArc(chip, c, { x: 100, y: Math.max(80, b.y) }, { w: 90, ms: 800, lift: -80, r: 0, s0: 1.8, sm: 1.4, s1: 0.7, land: () => { unRingAt({ x: 90, y: Math.max(80, b.y) }, '#ff3a2a', 200, 2, 4); tone('point'); } }); }, 2300);
      // yang kebal: kubah perisai pecah
      (e.ex || []).forEach((pid, i) => setTimeout(() => unFxIl('imun', { pid, kind: 'ban' }), 1500 + i * 350));
      break;
    }
    case 'banbreak': {
      const at = unPos(e.pid); const c = unCenter();
      unArc(cardBack(), at, c, { w: 62, ms: 520, lift: -90, r: 360, fade: true });
      setTimeout(() => { ilEmoji('⛓️', at, 76, 1200); ilEmoji('💥', { x: at.x + 30, y: at.y }, 60, 900); unRingAt(at, '#ffb03a', 380, 3, 7); unSparks(at, ['#ffb03a', '#fff', '#888'], 30, 190, 900); unTag('BAN BREAK!', '#ffb03a', { x: at.x, y: at.y - 40 }, 34); tone('throw'); }, 450);
      break;
    }
    case 'escape': {
      const a = unPos(e.pid), b = unPos(e.to);
      unBurst('KABUR!', '#d4241a', { x: a.x, y: a.y - 30 }, 190, 800); unSparks(a, ['#fff', '#e53935', '#fdd835'], 18, 140);
      for (let i = 0; i < 7; i++) { const l = unLayer(`left:${a.x}px;top:${a.y + (i - 3) * 9}px;width:90px;height:4px;background:linear-gradient(90deg,#fff0,#fff);border-radius:3px;z-index:82`, 700); l.animate([{ transform: 'translateX(0)', opacity: 0.9 }, { transform: `translateX(${(b.x - a.x) * 0.9}px)`, opacity: 0 }], { duration: 520, delay: i * 30, fill: 'forwards' }); }
      unArc(ilBall(`+${e.n}`), a, b, { w: 64, ms: 620, lift: -120, r: 360, sm: 1.4, land: () => { unRingAt(b, '#ff3a2a', 260, 2, 6); unSparks(b, ['#ff3a2a', '#fff'], 14, 110); tone('alarm'); } });
      ilEmoji('🏃', a, 64, 800); tone('throw'); break;
    }
    case 'bounce': {
      const a = unPos(e.from), b = unPos(e.to); const gal = ['#7e57c2', '#c77dff', '#4fc3f7', '#fff'];
      unFlash('#7e57c2', 0.35); unRingAt(a, '#c77dff', 360, 4, 7); unSparks(a, gal, 30, 170, 900); unBurst('PANTUL!', '#6a35b5', { x: a.x, y: a.y - 30 }, 200, 900);
      unArc(ilBall(`+${e.n}`, 'gal'), a, b, { w: 66, ms: 700, delay: 250, lift: 140, r: -540, sm: 1.5, land: () => { unRingAt(b, '#c77dff', 300, 3, 6); unSparks(b, gal, 22, 140); unSeatHit(e.to, '#c77dff'); tone('alarm'); } });
      tone('s_eye'); break;
    }
    case 'cancel': {
      const c = unCenter(); const pe = document.querySelector('.unPend');
      if (pe) pe.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6) rotate(25deg)', opacity: 0 }], { duration: 500, fill: 'forwards' });
      unFlash('#4fc3f7', 0.3); unRingAt(c, '#4fc3f7', 440, 3, 7); unSparks(c, ['#4fc3f7', '#fff', '#c77dff'], 34, 220, 900);
      unBurst('BATAL!', '#1e88e5', { x: c.x, y: c.y - 40 }, 220, 1000); ilEmoji('✖', c, 90, 900); tone('repair'); setTimeout(() => tone('point'), 200); break;
    }
    case 'bomb': ilBomb(e); break;
    case 'alcard': {
      const at = unPos(e.pid); unSpot(e.pid, '#ffd54a', 1400); unRingAt(at, '#ffd54a', 400, 3, 7); unBurst('+ALL!', '#c98a00', { x: at.x, y: at.y - 30 }, 210, 1000, '#fff3b0'); tone('sonar'); break;
    }
    case 'wheel': setTimeout(() => ilWheelOverlay(e), 700); break;
    case 'chal': ilVs(e.by, e.target); break;
    case 'chalpick': { const a = unPos(e.by); unArc(cardBack(), a, unCenter(), { w: 64, ms: 500, lift: -70, r: 20, land: () => { unRingAt(unCenter(), '#c77dff', 220, 2, 5); tone('card'); } }); break; }
    case 'chalres': ilChalRes(e); break;
    case 'chalgive': { const f = unPos(e.from), t = unPos(e.to); for (let i = 0; i < Math.min(8, e.n); i++) unArc(cardBack(), f, t, { w: 62, ms: 620, delay: i * 110, r: 20 + i * 20, lift: -90, land: () => { if (i === 0) tone('repair'); unRingAt(t, '#ffd23a', 260, 2, 5); } }); setTimeout(() => unTag(`+${e.n} kartu hibah!`, '#ffd23a', { x: t.x, y: t.y - 30 }, 28), 500); break; }
    case 'lastchance': {
      const at = unPos(e.pid); const c = unCenter(); const nm = (unPl(e.pid) || {}).name || '';
      const st = ilStage(3200, 'radial-gradient(#4a000000 0,#2a0000e6 80%)', 89);
      const big = document.createElement('div'); big.style.cssText = `position:absolute;left:50%;top:${innerHeight * 0.38}px;font:900 ${Math.min(innerHeight * 0.4, 280)}px 'Arial Black',Impact,sans-serif;color:#ff3a2a;-webkit-text-stroke:6px #fff;paint-order:stroke fill;text-shadow:0 0 50px #ff3a2a,0 10px 0 #000;transform:translate(-50%,-50%);line-height:1`; big.textContent = '100'; st.appendChild(big);
      big.animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-20deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.15) rotate(3deg)', opacity: 1, offset: 0.16 }, { transform: 'translate(-48%,-52%) scale(1)', offset: 0.22 }, { transform: 'translate(-52%,-49%) scale(1.02)', offset: 0.28 }, { transform: 'translate(-50%,-50%) scale(1)', offset: 0.34 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.5 }, { transform: 'translate(-50%,-50%) scale(.55)', opacity: 1, offset: 0.62 }, { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0 }], { duration: 2100, fill: 'forwards' });
      const sub = document.createElement('div'); sub.style.cssText = `position:absolute;left:50%;top:${innerHeight * 0.38 + Math.min(innerHeight * 0.22, 150)}px;transform:translateX(-50%);font:900 ${Math.max(18, Math.min(30, innerWidth / 24))}px 'Arial Black',Impact;color:#fff;text-align:center;-webkit-text-stroke:1.5px #000;paint-order:stroke fill;white-space:nowrap`; sub.innerHTML = `${esc(nm)}<br><span style="color:#ffe14a;font-size:.72em">LAST CHANCE: buang ${e.need} kartu dalam ${e.left} giliran!</span>`; st.appendChild(sub);
      sub.animate([{ opacity: 0, transform: 'translateX(-50%) translateY(20px)' }, { opacity: 1, transform: 'translateX(-50%)', offset: 0.2 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 3000, fill: 'forwards' });
      unVignette('#ff2a1aaa', 2800, 0.9); unShake(1.6, 800); tone('alarm'); setTimeout(() => tone('alarm'), 500);
      setTimeout(() => { unFlash('#fff', 0.7); unRingAt(at, '#ff3a2a', 520, 4, 9); unSparks(at, ['#ff3a2a', '#ffd54a', '#fff'], 50, 280, 1100); tone('bang'); }, 1100);
      setTimeout(() => unCry(e.pid, '😰'), 1400); break;
    }
    case 'dump': {
      const at = unPos(e.pid); const c = unCenter(); const col = UC[Object.entries(e.cnt || {}).sort((x, y) => y[1] - x[1])[0][0]] || '#fff';
      unRingAt(at, col, 340, 2, 6);
      e.cards.forEach((cd, i) => unArc(card(cd.f, { nm: true }), at, { x: c.x + (i - 2.5) * 12, y: c.y }, { w: 84, ms: 460, delay: i * 70, lift: -120, r: ilRnd(-60, 60), sm: 1.3, land: () => { if (i === e.cards.length - 1) { tone('card'); unThud(); unRingAt(c, col, 300, 2, 7); unSparks(c, [col, '#fff'], 22, 170, 800); } } }));
      for (let i = 0; i < Math.min(14, e.n); i++) unArc(cardBack(), at, { x: c.x + ilRnd(-160, 160), y: c.y + ilRnd(-90, 90) }, { w: 50, ms: 600, delay: 120 + i * 30, lift: ilRnd(-160, -40), r: ilRnd(-420, 420), fade: true });
      unTag(`-${e.n}`, col, { x: at.x, y: at.y - 40 }, 44); setTimeout(() => unTag(`${Math.min(e.done, e.need)}/${e.need}`, '#ffe14a', { x: c.x, y: c.y - 70 }, 34), 500); break;
    }
    case 'lcwin': {
      const at = unPos(e.pid); const c = unCenter(); const nm = (unPl(e.pid) || {}).name || '';
      const st = ilStage(3600, 'radial-gradient(#4a380000 0,#1c1400ee 80%)', 90); ilRays(st, '#ffd54a', { x: innerWidth / 2, y: innerHeight * 0.4 }, 3600, 1700);
      const t = document.createElement('div'); t.style.cssText = `position:absolute;left:50%;top:${innerHeight * 0.4}px;transform:translate(-50%,-50%);text-align:center;font:900 ${Math.min(innerHeight * 0.16, 110)}px 'Arial Black',Impact,sans-serif;color:#fff3b0;-webkit-text-stroke:4px #6a4800;paint-order:stroke fill;text-shadow:0 0 40px #ffd54a,0 8px 0 #000;line-height:1`; t.innerHTML = `COMEBACK!<div style="font-size:.28em;color:#fff;-webkit-text-stroke:2px #000;margin-top:10px">${esc(nm)} lolos LAST CHANCE dan MENANG!</div>`; st.appendChild(t);
      t.animate([{ transform: 'translate(-50%,-50%) scale(.1) rotate(-15deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(3deg)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-50%) scale(1)', offset: 0.3 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.85 }, { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 0 }], { duration: 3500, fill: 'forwards' });
      unFlash('#fff', 0.8); unShake(1.8, 700); ilBolt({ x: innerWidth / 2, y: innerHeight * 0.4 }, '#fff27a', 8); unRingAt(at, '#ffd54a', 700, 4, 9); unSparks(at, ['#ffd54a', '#fff', '#ff9a1a'], 60, 340, 1300);
      ilRain('🪙', 40, 1800, 40); ilRain('👑', 6, 1500, 50); confetti(4200, 1.4); tone('subok'); setTimeout(() => tone('subok'), 400); setTimeout(() => tone('point'), 800); break;
    }
    case 'lcturn': { const at = unPos(e.pid); unRingAt(at, '#ff3a2a', 260, 2, 6); unTag(e.left > 0 ? `sisa ${e.left} giliran` : 'WAKTU HABIS!', '#ff6a5a', { x: at.x, y: at.y - 30 }, 28); tone('alarm'); break; }
  }
}

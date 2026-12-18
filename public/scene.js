// ===== Ruangan panorama interaktif (Sabotase Kapal Selam) =====
// Pemain melihat ruangan yang rusak, menggeser kiri-kanan, lalu mengetuk titik berkilau emas untuk membuka tugasnya.
function openScene(host, sysId, role, cb) {
  const M = SCENE_META[sysId];
  const [IW, IH] = SCENE_SIZE;
  host.innerHTML = `<div class="scn"><div class="scnworld" style="background-image:url(scenes/${sysId}.jpg)"></div>
    <div class="scnbanner"><b>${esc(cb.name)}</b> · Geser ruangan (seret, ◀ ▶, atau panah keyboard) dan cari titik <span class="gold">✦ berkilau emas</span>, lalu ketuk. <span class="scntime"></span></div>
    <button class="scnarrow l" aria-label="Geser kiri">◀</button><button class="scnarrow r" aria-label="Geser kanan">▶</button>
    <div class="scnhint l">◀ ✦</div><div class="scnhint r">✦ ▶</div><div class="scnpop"></div><div class="scnask" hidden></div></div>`;
  const view = host.querySelector('.scn');
  const world = host.querySelector('.scnworld');
  const pop = host.querySelector('.scnpop');
  const ask = host.querySelector('.scnask');
  let s = 1;
  let off = 0;
  let vw = 0;
  let ww = 0;
  let mx = -1;
  let drag = null;
  let moved = 0;
  let anim = 0;
  let raf = 0;
  const spots = [];

  const mk = (kind, d) => {
    const b = document.createElement('button');
    b.className = `hs ${kind}`;
    b.setAttribute('aria-label', kind === 'target' ? 'Titik rusak' : d[3]);
    if (kind === 'target' || kind === 'sab') {
      b.innerHTML = `<i class="glow"></i><i class="ring"></i>${Array.from({ length: 10 }, (_, i) => `<i class="sp" style="--a:${i * 36}deg;--d:${(i * 0.19).toFixed(2)}s;--r:${34 + (i % 3) * 13}%">✦</i>`).join('')}`;
    }
    b.onclick = () => {
      if (moved > 6) return;
      if (kind === 'target') { tone('card'); cb.onTarget(); }
      else if (kind === 'sab') {
        ask.hidden = false;
        ask.innerHTML = `<div><b>${esc(d[3])}</b><p>Sabotase tugas ini diam-diam?</p><button class="yes">Ya, sabotase</button><button class="no">Batal</button></div>`;
        ask.querySelector('.yes').onclick = () => { ask.hidden = true; cb.onSab(); };
        ask.querySelector('.no').onclick = () => { ask.hidden = true; };
      } else {
        tone('click');
        pop.textContent = d[3];
        pop.classList.remove('on');
        void pop.offsetWidth;
        pop.classList.add('on');
      }
    };
    world.appendChild(b);
    spots.push({ b, d });
  };
  M.decoys.forEach((d) => mk('decoy', d));
  mk('target', M.target);
  if (role === 'saboteur') mk('sab', M.sab);

  // efek suasana: debu melayang dan efek di titik rusak
  world.insertAdjacentHTML('beforeend', Array.from({ length: 24 }, () => `<i class="mote" style="left:${Math.random() * 100}%;top:${10 + Math.random() * 70}%;--t:${6 + Math.random() * 8}s;--w:${Math.random() * 6}s"></i>`).join(''));
  world.insertAdjacentHTML('beforeend', `<div class="fxp ${sysId}" data-fx><i></i><i></i><i></i><i></i></div><div class="scnshade"></div>`);
  const fxp = world.querySelector('.fxp');

  const apply = () => {
    off = Math.max(0, Math.min(ww - vw, off));
    world.style.transform = `translateX(${-off}px)`;
    const tx = M.target[0] * s - off;
    host.querySelector('.scnhint.l').classList.toggle('on', tx < 30);
    host.querySelector('.scnhint.r').classList.toggle('on', tx > vw - 30);
  };
  const layout = () => {
    const h = view.clientHeight;
    const w = view.clientWidth;
    if (!h || !w) return;
    const keep = ww ? (off + vw / 2) / ww : 0.5;
    s = Math.max(h / IH, (w * 1.3) / IW);
    vw = w;
    ww = IW * s;
    world.style.width = `${ww}px`;
    world.style.height = `${IH * s}px`;
    world.style.top = `${h - IH * s}px`;
    for (const { b, d } of spots) {
      const r = d[2] * s;
      b.style.cssText = `left:${d[0] * s - r}px;top:${d[1] * s - r}px;width:${r * 2}px;height:${r * 2}px`;
    }
    fxp.style.cssText = `left:${M.target[0] * s}px;top:${M.target[1] * s}px;--u:${s}`;
    off = keep * ww - vw / 2;
    apply();
  };
  layout();
  // mulai dari sisi yang jauh dari titik rusak supaya pemain harus menjelajah
  {
    const tx = M.target[0] * s;
    let tries = 0;
    do { off = Math.random() * (ww - vw); tries++; } while (Math.abs(off + vw / 2 - tx) < vw * 0.6 && tries < 30);
    if (tries >= 30) off = tx > ww / 2 ? 0 : ww - vw;
    apply();
  }

  const goTo = (x) => {
    cancelAnimationFrame(anim);
    const from = off;
    const to = Math.max(0, Math.min(ww - vw, x));
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 380);
      off = from + (to - from) * (1 - (1 - k) * (1 - k));
      apply();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  host.querySelector('.scnarrow.l').onclick = () => goTo(off - vw * 0.6);
  host.querySelector('.scnarrow.r').onclick = () => goTo(off + vw * 0.6);

  const onDown = (e) => {
    if (e.target.closest('.scnarrow') || e.target.closest('.scnask')) return;
    cancelAnimationFrame(anim);
    drag = { x: e.clientX, off };
    moved = 0;
    view.classList.add('drag');
  };
  const onMove = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x;
      moved = Math.max(moved, Math.abs(dx));
      off = drag.off - dx;
      apply();
    } else if (e.pointerType === 'mouse') mx = e.clientX - view.getBoundingClientRect().left;
  };
  const onUp = () => { drag = null; view.classList.remove('drag'); setTimeout(() => { moved = 0; }, 0); };
  const onLeave = () => { mx = -1; };
  const onKey = (e) => {
    if (e.key === 'ArrowLeft') goTo(off - 260);
    if (e.key === 'ArrowRight') goTo(off + 260);
  };
  view.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  view.addEventListener('pointerleave', onLeave);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', layout);

  // geser otomatis saat kursor mouse di tepi layar
  let last = performance.now();
  const loop = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (!drag && mx >= 0) {
      if (mx < 70) { off -= (1 - mx / 70) * 700 * dt; apply(); }
      else if (mx > vw - 70) { off += (1 - (vw - mx) / 70) * 700 * dt; apply(); }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const tm = setInterval(() => {
    const left = deadline ? Math.ceil((deadline - Date.now()) / 1000) : 0;
    const el = host.querySelector('.scntime');
    if (el) el.textContent = left > 0 ? `⏱ ${left}` : '';
  }, 300);

  window._sceneInfo = () => ({ off, vw, ww, s });
  return () => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(anim);
    clearInterval(tm);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', layout);
    window._sceneInfo = null;
  };
}

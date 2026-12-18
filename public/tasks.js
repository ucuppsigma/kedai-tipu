// ===== Mini-game tugas perbaikan (Sabotase Kapal Selam) =====
// Tiap fungsi menerima kotak DOM dan callback done(), lalu mengembalikan fungsi pembersih.
// window._solveTask dipakai tes otomatis untuk menyelesaikan tugas yang sedang tampil.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shuf = (a) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// Oksigen: tekan katup saat jarum tekanan ada di zona hijau, 3 kali
function gOxygen(box, done) {
  box.innerHTML = '<div class="gg"><i class="zone"></i><i class="needle"></i></div><div class="tkcount">0 / 3</div><button class="primary tkbtn">Buka katup!</button>';
  const gg = box.querySelector('.gg');
  const needle = box.querySelector('.needle');
  const zone = box.querySelector('.zone');
  const cnt = box.querySelector('.tkcount');
  let pos = 0;
  let dir = 1;
  let hits = 0;
  let speed = 0.9;
  let last = performance.now();
  let raf = 0;
  let ended = false;
  let z = 0.4;
  const setZone = () => { z = 0.15 + Math.random() * 0.6; zone.style.left = `${z * 100}%`; zone.style.width = '20%'; };
  setZone();
  const loop = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    pos += dir * speed * dt;
    if (pos > 1) { pos = 1; dir = -1; }
    if (pos < 0) { pos = 0; dir = 1; }
    needle.style.left = `${pos * 100}%`;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const end = () => { ended = true; cancelAnimationFrame(raf); };
  box.querySelector('.tkbtn').onclick = () => {
    if (ended) return;
    if (pos >= z && pos <= z + 0.2) {
      hits++;
      tone('repair');
      speed += 0.35;
      cnt.textContent = `${hits} / 3`;
      if (hits >= 3) { end(); done(); } else setZone();
    } else {
      tone('click');
      gg.classList.remove('bad');
      void gg.offsetWidth;
      gg.classList.add('bad');
    }
  };
  window._solveTask = () => { end(); done(); };
  return end;
}

// Sonar: ketuk 6 sinyal yang muncul di radar sebelum hilang
function gSonar(box, done) {
  box.innerHTML = '<div class="radar"><i class="sweep"></i></div><div class="tkcount">0 / 6</div>';
  const radar = box.querySelector('.radar');
  const cnt = box.querySelector('.tkcount');
  let got = 0;
  let ended = false;
  const spawn = () => {
    if (ended || radar.querySelectorAll('.blip').length >= 2) return;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 38;
    const b = document.createElement('button');
    b.className = 'blip';
    b.style.left = `${50 + Math.cos(a) * r}%`;
    b.style.top = `${50 + Math.sin(a) * r}%`;
    b.onclick = () => {
      b.remove();
      got++;
      tone('point');
      cnt.textContent = `${got} / 6`;
      if (got >= 6) { end(); done(); }
    };
    radar.appendChild(b);
    setTimeout(() => b.remove(), 2200);
  };
  const iv = setInterval(spawn, 600);
  spawn();
  const end = () => { ended = true; clearInterval(iv); };
  window._solveTask = () => { end(); done(); };
  return end;
}

// Kemudi: ulangi pola arah kompas, makin panjang sampai 4 langkah
function gRudder(box, done) {
  const dirs = [['▲', '#4fc3f7'], ['▶', '#ffd166'], ['▼', '#66e0a3'], ['◀', '#ff7a8a']];
  box.innerHTML = `<div class="simon">${dirs.map((d, i) => `<button data-i="${i}" style="--c:${d[1]}">${d[0]}</button>`).join('')}</div><div class="tkcount">Perhatikan pola…</div>`;
  const btns = [...box.querySelectorAll('.simon button')];
  const msg = box.querySelector('.tkcount');
  const seq = [];
  let step = 0;
  let accept = false;
  let ended = false;
  const flash = (i) => { btns[i].classList.add('lit'); tone('card'); setTimeout(() => btns[i].classList.remove('lit'), 320); };
  const show = async () => {
    accept = false;
    msg.textContent = 'Perhatikan pola…';
    await wait(700);
    for (const i of seq) { if (ended) return; flash(i); await wait(620); }
    if (ended) return;
    accept = true;
    step = 0;
    msg.textContent = `Giliranmu (${seq.length}/4)`;
  };
  const next = () => { if (ended) return; seq.push(Math.floor(Math.random() * 4)); show(); };
  btns.forEach((b) => {
    b.onclick = () => {
      if (!accept || ended) return;
      const i = +b.dataset.i;
      flash(i);
      if (i !== seq[step]) {
        accept = false;
        msg.textContent = 'Salah! Ulangi pola…';
        setTimeout(show, 900);
        return;
      }
      step++;
      if (step === seq.length) {
        accept = false;
        if (seq.length >= 4) { end(); setTimeout(done, 350); } else { msg.textContent = 'Benar!'; setTimeout(next, 700); }
      }
    };
  });
  const end = () => { ended = true; };
  window._solveTask = () => { end(); done(); };
  next();
  return end;
}

// Reaktor: sambungkan kabel dengan warna yang sama
function gWires(box, done) {
  const cols = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71'];
  const right = shuf(cols);
  const Y = (i) => 30 + i * 50;
  box.innerHTML = `<svg class="wires" viewBox="0 0 300 220">
    <g class="lines"></g>
    ${cols.map((c, i) => `<rect x="0" y="${Y(i) - 12}" width="26" height="24" rx="4" fill="#3a4650"/><circle class="t" data-side="l" data-i="${i}" cx="26" cy="${Y(i)}" r="12" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('')}
    ${right.map((c, i) => `<rect x="274" y="${Y(i) - 12}" width="26" height="24" rx="4" fill="#3a4650"/><circle class="t" data-side="r" data-i="${i}" cx="274" cy="${Y(i)}" r="12" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('')}
  </svg><div class="tkcount">0 / 4</div>`;
  const svg = box.querySelector('svg');
  const lines = box.querySelector('.lines');
  const cnt = box.querySelector('.tkcount');
  let sel = null;
  let ok = 0;
  const linked = new Set();
  const clear = () => svg.querySelectorAll('.t').forEach((t) => t.classList.remove('sel'));
  svg.onclick = (e) => {
    const t = e.target.closest('.t');
    if (!t) return;
    const i = +t.dataset.i;
    if (t.dataset.side === 'l') {
      if (linked.has(cols[i])) return;
      sel = i;
      clear();
      t.classList.add('sel');
      tone('click');
      return;
    }
    if (sel === null) return;
    if (cols[sel] === right[i]) {
      linked.add(cols[sel]);
      lines.insertAdjacentHTML('beforeend', `<path d="M26 ${Y(sel)} C 120 ${Y(sel)}, 180 ${Y(i)}, 274 ${Y(i)}" stroke="${cols[sel]}" stroke-width="7" fill="none" stroke-linecap="round"/>`);
      ok++;
      tone('repair');
      cnt.textContent = `${ok} / 4`;
      if (ok >= 4) setTimeout(done, 400);
    } else {
      tone('click');
      svg.classList.remove('bad');
      void svg.offsetWidth;
      svg.classList.add('bad');
    }
    sel = null;
    clear();
  };
  window._solveTask = () => done();
  return () => {};
}

// Lambung: tahan jari / klik pada tiap kebocoran sampai tertambal
function gHull(box, done) {
  box.innerHTML = '<div class="hullp"></div><div class="tkcount">0 / 5 tertambal</div><small>Tahan tiap kebocoran selama 1 detik.</small>';
  const panel = box.querySelector('.hullp');
  const cnt = box.querySelector('.tkcount');
  const cells = shuf([...Array(12).keys()]).slice(0, 5);
  let fixed = 0;
  const ivs = [];
  cells.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'leak';
    b.style.left = `${12 + (c % 4) * 25 + (Math.random() * 6 - 3)}%`;
    b.style.top = `${18 + Math.floor(c / 4) * 32 + (Math.random() * 6 - 3)}%`;
    b.style.setProperty('--p', 0);
    let p = 0;
    let iv = 0;
    const stop = () => { clearInterval(iv); if (!b.classList.contains('fixed')) { p = 0; b.style.setProperty('--p', 0); } };
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (b.classList.contains('fixed')) return;
      clearInterval(iv);
      iv = setInterval(() => {
        p += 3.2;
        b.style.setProperty('--p', Math.min(100, p));
        if (p >= 100) {
          clearInterval(iv);
          b.classList.add('fixed');
          tone('repair');
          fixed++;
          cnt.textContent = `${fixed} / 5 tertambal`;
          if (fixed >= 5) setTimeout(done, 350);
        }
      }, 30);
    };
    b.onpointerup = stop;
    b.onpointerleave = stop;
    b.onpointercancel = stop;
    ivs.push(() => clearInterval(iv));
    panel.appendChild(b);
  });
  window._solveTask = () => done();
  return () => ivs.forEach((f) => f());
}

const TASKS = {
  oxygen: { help: 'Tekan "Buka katup" saat jarum tepat di zona hijau. 3 kali tepat.', run: gOxygen },
  sonar: { help: 'Ketuk 6 sinyal yang muncul di radar sebelum hilang.', run: gSonar },
  rudder: { help: 'Hafalkan pola arah kompas, lalu ulangi. 4 putaran.', run: gRudder },
  reactor: { help: 'Sambungkan kabel dengan warna yang sama: ketuk kiri, lalu kanan.', run: gWires },
  hull: { help: 'Tambal 5 kebocoran dengan menahannya sampai penuh.', run: gHull },
};

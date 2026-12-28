'use strict';
// Last Chance: perangkai rangkaian buangan. Dipakai server (validasi) dan klien (cek dan auto-pilih), satu sumber.
// items: [{f:{c,v}, ...}] ; first(item): apakah item boleh jadi kartu pertama (cocok dengan meja)
(function (root) {
  function perms(a) { if (a.length <= 1) return [a]; const o = []; a.forEach((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).forEach((p) => o.push([x, ...p]))); return o; }
  // pm: urutan warna; m[c]: jumlah kartu per warna bila dibatasi (untuk auto-pilih), null = semua kartu grup dipakai
  function seq(groups, pm, first, m) {
    let prev = null; const store = [];
    for (let k = 0; k < pm.length; k++) {
      const g = groups[pm[k]]; const cur = new Map(); const single = m ? m[pm[k]] === 1 : g.length === 1;
      for (const e of g) {
        let src;
        if (k === 0) { if (!first(e)) continue; src = null; } else { src = null; for (const px of prev.keys()) if (px.f.v === e.f.v) { src = px; break; } if (!src) continue; }
        const exits = single ? [e] : g.filter((x) => x !== e);
        for (const x of exits) if (!cur.has(x)) cur.set(x, { e, px: src });
      }
      if (!cur.size) return null; store.push(cur); prev = cur;
    }
    let x = prev.keys().next().value; const picks = [];
    for (let k = pm.length - 1; k >= 0; k--) { const { e, px } = store[k].get(x); picks[k] = { e, x }; x = px; }
    return picks;
  }
  const split = (items) => { const g = {}; const wild = []; for (const it of items) { if (it.f.c === 'W') wild.push(it); else (g[it.f.c] = g[it.f.c] || []).push(it); } return { g, wild }; };
  // urutan kartu yang sah untuk himpunan pilihan (null bila tidak bisa dirangkai). Kartu Wild = joker, ditaruh di akhir.
  function lcOrder(items, first) {
    const { g, wild } = split(items); const cols = Object.keys(g);
    if (!cols.length) return wild.slice();
    for (const pm of perms(cols)) {
      const picks = seq(g, pm, first, null); if (!picks) continue;
      const out = [];
      pm.forEach((c, k) => { const { e, x } = picks[k]; out.push(e); for (const y of g[c]) if (y !== e && y !== x) out.push(y); if (x !== e) out.push(x); });
      return out.concat(wild);
    }
    return null;
  }
  // pilihan terbanyak yang masih sah dengan batas per warna (caps.R/B/Y/G/W)
  function lcBest(items, caps, first) {
    const { g, wild } = split(items); const cols = Object.keys(g).filter((c) => (caps[c] || 0) > 0);
    const wn = Math.min(caps.W || 0, wild.length); let best = { n: wn, sel: wild.slice(0, wn) };
    const subsets = [];
    (function rec(cur, rest) { if (cur.length) subsets.push(cur); rest.forEach((c, i) => rec([...cur, c], rest.filter((_, j) => j !== i))); })([], cols);
    for (const pm of subsets) {
      const m = {}; let tot = wn; for (const c of pm) { m[c] = Math.min(caps[c], g[c].length); tot += m[c]; }
      if (tot <= best.n) continue;
      const picks = seq(g, pm, first, m); if (!picks) continue;
      const sel = [];
      pm.forEach((c, k) => { const { e, x } = picks[k]; sel.push(e); if (x !== e) sel.push(x); for (const y of g[c]) { if (sel.length >= 0 && y !== e && y !== x && sel.filter((z) => z.f.c === c).length < m[c]) sel.push(y); } });
      best = { n: tot, sel: sel.concat(wild.slice(0, wn)) };
    }
    return best.sel;
  }
  const api = { lcOrder, lcBest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LCS = api;
})(typeof window !== 'undefined' ? window : this);

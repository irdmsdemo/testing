// Halaman Spektrum gamma. SEMUA data di sini SIMULASI: spektrum dibuat acak dari kode stasiun + waktu
// (hasilnya selalu sama untuk titik yang sama). Bukan hasil pengukuran dan bukan hasil identifikasi nuklida asli.
// Energi garis memakai nilai umum nuklida alam; luas puncak, batas keyakinan, ambang keputusan, dan batas deteksi rekaan.
// Spektrum asli baru bisa ditampilkan setelah sumber datanya (tabel Firebird) diperiksa di Phase 2.
window.RDMS_SPEKTRUM = function (app) {
  const { view, esc, num, fmtTime, showTip, hideTip, options } = app;
  const D = window.RDMS_SIM;
  const $ = id => document.getElementById(id);
  const N = 2048, KEV = 1.5; // 2048 kanal x 1,5 keV
  const LIVE = 600;          // detik (contoh)
  // [energi keV, nuklida (null = belum teridentifikasi), luas dasar pada 100 nSv/h]
  const LINES = [[238.6, 'Pb-212', 700], [412, null, 260], [609.3, 'Bi-214', 650], [911.2, 'Ac-228', 260],
    [1120, null, 150], [1460.8, 'K-40', 900], [1764.5, 'Bi-214', 170], [2614.5, 'Tl-208', 260]];

  const seedOf = text => { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = r => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const poisson = (lam, r) => {
    if (lam <= 0) return 0;
    if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss(r)));
    const limit = Math.exp(-lam); let k = 0, p = 1;
    do { k++; p *= r(); } while (p > limit);
    return k - 1;
  };
  const fwhm = e => 2.5 * Math.sqrt(e); // contoh resolusi, bukan data detektor

  function generate(s, t, dose) {
    const r = rng(seedOf(s.id + '|' + t));
    const k = dose / 100;
    const cont = e => k * (330 * Math.exp(-e / 260) * (1 - Math.exp(-e / 45)) + 5 * Math.exp(-e / 900));
    const peaks = LINES.map(([e0, nuclide, area0], i) => {
      const energy = e0 + gauss(r) * 2, width = fwhm(energy), ch = Math.round(energy / KEV);
      const area = Math.round(area0 * k * (1 + gauss(r) * 0.06));
      let bg = 0;
      for (let c = Math.max(0, ch - Math.round(width / KEV)); c <= Math.min(N - 1, ch + Math.round(width / KEV)); c++) bg += cont((c + 0.5) * KEV);
      return { energy, width, ch, area, bg, nuclide, unc: Math.sqrt(area + 2 * bg), order: i };
    });
    let n = 0;
    peaks.forEach(p => { p.short = p.nuclide || `Puncak ${++n}?`; p.name = p.nuclide || `Puncak belum teridentifikasi ${n}`; });
    const sumArea = peaks.reduce((a, p) => a + p.area, 0) || 1;
    peaks.forEach(p => {
      p.dose = dose * 0.5 * p.area / sumArea;
      const perNsv = p.area / (p.dose || 1);          // luas puncak per nSv/h
      const rel = Math.min(1, p.unc / (p.area || 1));
      p.low = Math.max(0, p.dose * (1 - 2 * rel));     // +/- 2 sigma, rekaan
      p.high = p.dose * (1 + 2 * rel);
      p.dt = 2.33 * Math.sqrt(p.bg) / perNsv;          // ambang keputusan (rumus Currie)
      p.dl = (2.71 + 4.65 * Math.sqrt(p.bg)) / perNsv; // batas deteksi (rumus Currie)
      p.sig = p.width / 2.355 / KEV;
    });
    const counts = new Array(N);
    for (let c = 0; c < N; c++) {
      const e = (c + 0.5) * KEV;
      let lam = cont(e);
      peaks.forEach(p => {
        const d = (c - p.ch) / p.sig;
        if (Math.abs(d) < 6) lam += p.area / (p.sig * 2.5066) * Math.exp(-0.5 * d * d);
      });
      counts[c] = poisson(lam, r);
    }
    return { counts, peaks };
  }

  const fmt = (v, d = 1) => num(v, d);
  const detail = p => [['Laju dosis H*(10)', fmt(p.dose) + ' nSv/h'], ['Batas keyakinan bawah', fmt(p.low) + ' nSv/h'],
    ['Batas keyakinan atas', fmt(p.high) + ' nSv/h'], ['Ambang keputusan (decision threshold)', fmt(p.dt) + ' nSv/h'],
    ['Batas deteksi (detection limit)', fmt(p.dl) + ' nSv/h'], ['Energi', fmt(p.energy, 2) + ' keV'],
    ['Ketidakpastian energi', fmt(p.width / 2.355, 2) + ' keV'], ['Luas puncak (area)', p.area],
    ['Ketidakpastian luas', Math.round(p.unc)], ['FWHM', fmt(p.width, 2) + ' keV'], ['Kanal', p.ch]];
  const tipOf = p => `<b>${esc(p.name)}</b><br>` + detail(p).map(([k, v]) => `&bull; ${k}: ${v}`).join('<br>') +
    '<br><em>Rekaan (simulasi)</em>';

  function page(id, stamp) {
    const s = D.stations.find(v => v.id === id);
    const t0 = +stamp;
    if (!s || !Number.isFinite(t0)) {
      view.innerHTML = '<section class="impcard"><p>Spektrum tidak ditemukan. Buka dari grafik laju dosis stasiun, lalu klik satu titik.</p><p><a href="#data">Data Pengukuran</a></p></section>';
      return;
    }
    const pts = s.history;
    let at = pts.reduce((best, p, i) => Math.abs(p[0] - t0) < Math.abs(pts[best][0] - t0) ? i : best, 0);
    const state = { scale: 'log', mark: '' };

    view.innerHTML = `
      <section class="impcard">
        <div class="sthead"><h2>Spektrum gamma &middot; ${esc(s.id)} - ${esc(s.name)}</h2><span class="simtag">SPEKTRUM SIMULASI</span></div>
        <div class="filters">
          <button type="button" id="sprev" aria-label="Pengukuran sebelumnya">&lsaquo;</button>
          <strong id="sdate" aria-live="polite"></strong>
          <button type="button" id="snext" aria-label="Pengukuran berikutnya">&rsaquo;</button>
          <select id="sscale" aria-label="Skala sumbu Y">${options([['log', 'Skala logaritmik'], ['lin', 'Skala linear']], 'log')}</select>
          <select id="smark" aria-label="Tandai nuklida"></select>
          <button type="button" id="sback">&larr; Kembali</button></div>
        <p class="muted" id="ssub"></p>
        <div id="schart"></div>
        <div class="legend"><span><i class="lg" style="background:#1273c4"></i>Pengukuran</span>
          <span><i class="lg" style="background:#d9dde3;border:1px solid #9aa2ad"></i>Puncak belum teridentifikasi (tanda ?)</span>
          <span><i class="lg" style="background:#22d3ee;border:1px solid #0e9fbb"></i>Nuklida teridentifikasi</span></div>
        <p class="muted">Spektrum dan hasil identifikasi di halaman ini <b>rekaan</b>, dibuat dari kode stasiun dan waktu. Bukan hasil pengukuran,
          bukan penilaian keselamatan radiasi. Sorot atau klik label puncak untuk melihat rinciannya.</p>
      </section>
      <section class="impcard">
        <div class="sthead"><h2>Hasil identifikasi (rekaan)</h2></div>
        <div class="specgrid"><div class="scroll" id="plist"></div><dl class="specdl" id="pdetail"></dl></div>
      </section>`;

    let cur = null, picked = 0;
    const draw = () => {
      hideTip();
      const [t, dose] = pts[at];
      cur = generate(s, t, dose);
      $('sdate').textContent = fmtTime(t);
      $('sprev').disabled = at === 0; $('snext').disabled = at === pts.length - 1;
      $('ssub').textContent = `${fmtTime(t)} (10 menit), waktu hidup ${num(LIVE, 1)} s, waktu nyata ${num(LIVE, 1)} s, laju dosis H*(10): ${num(dose)} nSv/h`;
      const names = [...new Set(cur.peaks.map(p => p.nuclide).filter(Boolean))];
      $('smark').innerHTML = options([['', 'Semua puncak'], ...names.map(n => [n, n])], state.mark);
      if (picked >= cur.peaks.length) picked = 0;
      chart();
      list();
    };

    function chart() {
      const el = $('schart'), { counts, peaks } = cur;
      const W = Math.max(el.clientWidth, 680), H = 380, L = 52, R = 14, T = 60, B = 40;
      const log = state.scale === 'log';
      const max = Math.max(...counts, 2);
      const top = log ? Math.pow(10, Math.ceil(Math.log10(max))) : Math.ceil(max / 50) * 50 || 50;
      const bottom = log ? 0.5 : 0;
      const x = e => L + (W - L - R) * e / (N * KEV);
      const y = v => T + (H - T - B) * (log ? 1 - (Math.log10(Math.max(v, bottom)) - Math.log10(bottom)) / (Math.log10(top) - Math.log10(bottom))
        : 1 - v / top);
      let grid = '';
      const yTicks = log ? [1, 10, 100, 1000, 10000].filter(v => v <= top) : [0, 1, 2, 3, 4].map(i => top * i / 4);
      yTicks.forEach(v => { grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v >= 1000 ? v / 1000 + 'k' : Math.round(v)}</text>`; });
      for (let e = 0; e <= 3000; e += 250) grid += `<line x1="${x(e)}" x2="${x(e)}" y1="${T}" y2="${H - B}" class="grid"/><text x="${x(e)}" y="${H - B + 16}" text-anchor="middle">${e}</text>`;
      let path = '', open = false;
      counts.forEach((c, i) => {
        if (log && c === 0) { open = false; return; }
        path += `${open ? 'L' : 'M'}${x((i + 0.5) * KEV).toFixed(1)},${y(c).toFixed(1)}`;
        open = true;
      });
      // label puncak: bagi menjadi baris agar tidak saling menimpa
      const rows = [];
      const marks = [...peaks].sort((a, b) => a.energy - b.energy).map(p => {
        const w = p.short.length * 6.4 + 12, left = Math.min(Math.max(x(p.energy) - w / 2, L), W - R - w);
        let row = rows.findIndex(end => end < left - 4);
        if (row < 0) row = rows.length;
        rows[row] = left + w;
        return { p, w, left, row: Math.min(row, 2) };
      });
      const rowH = 20;
      const pk = marks.map(({ p, w, left, row }) => {
        const dim = state.mark && p.nuclide !== state.mark;
        const ly = T - 6 - row * rowH;
        return `<g class="pk${dim ? ' dim' : ''}${p.order === picked ? ' sel' : ''}" data-i="${p.order}" tabindex="0" role="button" aria-label="${esc(p.name)}, ${fmt(p.energy)} keV">
          <rect class="band" x="${x(p.energy - p.width / 2)}" y="${T}" width="${Math.max(2, x(p.width) - x(0))}" height="${H - B - T}"/>
          <line class="stem" x1="${x(p.energy)}" x2="${x(p.energy)}" y1="${ly + rowH - 4}" y2="${T}"/>
          <rect class="tag ${p.nuclide ? 'id' : ''}" x="${left}" y="${ly - 14}" width="${w}" height="${rowH - 3}" rx="3"/>
          <text class="tagtext" x="${left + w / 2}" y="${ly}" text-anchor="middle">${esc(p.short)}</text></g>`;
      }).join('');
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Spektrum gamma simulasi" class="spec" style="width:${W > el.clientWidth ? W + 'px' : '100%'}">
        <text x="14" y="${(T + H - B) / 2}" transform="rotate(-90 14 ${(T + H - B) / 2})" text-anchor="middle">Cacah / kanal</text>
        ${grid}<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">Energi [keV]</text>
        <path d="${path}" class="specline"/>${pk}
        <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/></svg>`;
      const svg = el.firstChild, cross = svg.querySelector('.cross');
      svg.onmousemove = e => {
        const g = e.target.closest && e.target.closest('.pk');
        if (g) { showTip(e, tipOf(cur.peaks[+g.dataset.i])); cross.setAttribute('visibility', 'hidden'); return; }
        const box = svg.getBoundingClientRect(), px = (e.clientX - box.left) * W / box.width;
        const c = Math.round(((px - L) / (W - L - R)) * N - 0.5);
        if (c < 0 || c >= N) { hideTip(); cross.setAttribute('visibility', 'hidden'); return; }
        cross.setAttribute('x1', x((c + 0.5) * KEV)); cross.setAttribute('x2', x((c + 0.5) * KEV)); cross.setAttribute('visibility', 'visible');
        showTip(e, `<b>${fmt((c + 0.5) * KEV)} keV</b><br>Kanal ${c}<br>${counts[c]} cacah`);
      };
      svg.onmouseleave = () => { hideTip(); cross.setAttribute('visibility', 'hidden'); };
      svg.querySelectorAll('.pk').forEach(g => {
        const choose = () => { picked = +g.dataset.i; chart(); list(); };
        g.onclick = choose;
        g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } };
      });
    }

    function list() {
      const peaks = cur.peaks;
      $('plist').innerHTML = `<table><thead><tr><th>Hasil</th><th>Energi (keV)</th><th>Laju dosis H*(10) (nSv/h)</th></tr></thead><tbody>${
        peaks.map(p => `<tr class="${p.order === picked ? 'sel' : ''}"><td><button type="button" class="linkbtn" data-i="${p.order}">${esc(p.name)}</button></td>
          <td>${fmt(p.energy)}</td><td>${fmt(p.dose)}</td></tr>`).join('')}</tbody></table>`;
      $('plist').querySelectorAll('button').forEach(b => { b.onclick = () => { picked = +b.dataset.i; chart(); list(); }; });
      const p = peaks[picked];
      $('pdetail').innerHTML = `<dt class="title" style="grid-column:1/-1">${esc(p.name)}</dt>` + detail(p).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') +
        '<dd style="grid-column:1/-1" class="muted">Batas keyakinan: kira-kira &plusmn;2 simpangan baku luas puncak. Ambang keputusan dan batas deteksi memakai rumus Currie. Semua nilai rekaan.</dd>';
    }

    $('sprev').onclick = () => { if (at > 0) { at--; history.replaceState(null, '', `#spektrum/${s.id}/${pts[at][0]}`); draw(); } };
    $('snext').onclick = () => { if (at < pts.length - 1) { at++; history.replaceState(null, '', `#spektrum/${s.id}/${pts[at][0]}`); draw(); } };
    $('sscale').onchange = e => { state.scale = e.target.value; chart(); };
    $('smark').onchange = e => { state.mark = e.target.value; chart(); };
    $('sback').onclick = () => { if (history.length > 1) history.back(); else location.hash = 'data/' + s.id; };
    draw();
  }
  return { page };
};

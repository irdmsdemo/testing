// Prototipe tampilan RDMS (JavaScript biasa). Versi final dibuat dengan Vue 3.
(function () {
  const D = window.RDMS_SIM;
  const HOUR = 3600e3;
  const view = document.getElementById('view');
  const tip = document.getElementById('tip');

  // ---------- util ----------
  const pad = n => String(n).padStart(2, '0');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const wib = t => new Date(t + 7 * HOUR);
  const fmtDate = t => `${wib(t).getUTCDate()} ${MONTHS[wib(t).getUTCMonth()]}`;
  const fmtTime = t => `${fmtDate(t)} ${wib(t).getUTCFullYear()} ${pad(wib(t).getUTCHours())}:${pad(wib(t).getUTCMinutes())} WIB`;
  const num = (v, d = 1) => v == null || Number.isNaN(v) ? '-' : v.toFixed(d).replace('.', ',');
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
  const std = a => { const m = mean(a); return a.length ? Math.sqrt(mean(a.map(v => (v - m) ** 2))) : NaN; };
  const values = h => h.map(p => p[1]);
  const within = (s, hours) => s.history.filter(p => p[0] > D.syncTime - hours * HOUR);

  // Status KOMUNIKASI (batas waktu hanya contoh, bukan ketentuan resmi)
  const STATUS = {
    ok: { label: 'Aktif', color: '#008a17', icon: '●' },
    late: { label: 'Terlambat', color: '#f2a600', icon: '▲' },
    off: { label: 'Tidak aktif', color: '#ec4647', icon: '■' }
  };
  const last = s => s.history[s.history.length - 1];
  const statusOf = s => {
    const age = (D.syncTime - last(s)[0]) / HOUR;
    return age <= 1 ? 'ok' : age <= 24 ? 'late' : 'off';
  };
  const badge = k => `<span class="badge"><i style="color:${STATUS[k].color}">${STATUS[k].icon}</i>${STATUS[k].label}</span>`;
  const completeness = (s, hours) => within(s, hours).length / hours * 100;
  const regions = [...new Set(D.stations.map(s => s.region))];
  const options = (list, selected) => list.map(([v, l]) =>
    `<option value="${v}" ${v === selected ? 'selected' : ''}>${l}</option>`).join('');
  const regionOptions = sel => options([['', 'Semua wilayah'], ...regions.map(r => [r, r])], sel);
  const tile = (label, value, note = '') =>
    `<div class="tile"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`;
  const table = (head, rows) =>
    `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
     <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') ||
      `<tr><td colspan="${head.length}">Tidak ada data.</td></tr>`}</tbody></table></div>`;

  // ---------- grafik SVG ----------
  function showTip(e, html) {
    tip.innerHTML = html; tip.style.display = 'block';
    tip.style.left = Math.min(e.clientX + 12, window.innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = (e.clientY + 12) + 'px';
  }
  const hideTip = () => { tip.style.display = 'none'; };

  function frame(el, min, max, digits, opt = {}) {
    const W = Math.max(el.clientWidth, 300), H = opt.height || 240, L = opt.title ? 62 : 48, R = 12, T = 10, B = 26, N = opt.ticks || 4;
    const y = v => T + (H - T - B) * (1 - (v - min) / (max - min || 1));
    let grid = '';
    for (let i = 0; i <= N; i++) {
      const v = min + (max - min) * i / N;
      grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
        <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${num(v, digits)}</text>`;
    }
    if (opt.title) grid += `<text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" class="ytitle">${opt.title}</text>`;
    return { W, H, L, R, T, B, y, grid };
  }

  function lineChart(el, points, label, unit = D.unit, digits = 1, onPoint = null, opt = {}) {
    if (!points.length) { el.innerHTML = '<p class="muted">Tidak ada data pada periode ini.</p>'; return; }
    const vs = values(points);
    const [low, high] = vs.reduce((r, v) => [Math.min(r[0], v), Math.max(r[1], v)], [Infinity, -Infinity]);
    const f = frame(el, low * 0.9, high * 1.08, digits, opt);
    const t0 = points[0][0], t1 = points[points.length - 1][0];
    const x = t => f.L + (f.W - f.L - f.R) * (t - t0) / (t1 - t0 || 1);
    // garis diputus bila ada data hilang
    const step = points.length > 1 ? points.slice(1).reduce((m, p, i) => Math.min(m, p[0] - points[i][0]), Infinity) : 0;
    const short = t1 - t0 < 48 * HOUR;
    const hm = t => `${pad(wib(t).getUTCHours())}:${pad(wib(t).getUTCMinutes())}`;
    const mid = !short && t1 - t0 < 10 * 24 * HOUR;
    const tickText = t => short ? hm(t) : mid ? `${fmtDate(t)} ${hm(t)}` : fmtDate(t);
    const path = points.map((p, i) =>
      `${i === 0 || p[0] - points[i - 1][0] > step * 1.5 ? 'M' : 'L'}${x(p[0]).toFixed(1)},${f.y(p[1]).toFixed(1)}`).join('');
    const ks = f.W < 520 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
    const ticks = ks.map(k => t0 + (t1 - t0) * k).map((t, i) =>
      `<text x="${x(t)}" y="${f.H - 8}" text-anchor="${i === 0 ? 'start' : i === ks.length - 1 ? 'end' : 'middle'}">${tickText(t)}</text>`).join('');
    const base = f.H - f.B;
    const area = path.split('M').filter(Boolean).map(seg => {
      const xs = seg.split('L').map(p => p.split(',')[0]);
      return `M${seg}L${xs[xs.length - 1]},${base}L${xs[0]},${base}Z`;
    }).join('');
    el.innerHTML = `<svg viewBox="0 0 ${f.W} ${f.H}" role="img" aria-label="${label}">
      <defs><linearGradient id="fill-${el.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#257de0" stop-opacity=".28"/><stop offset="1" stop-color="#257de0" stop-opacity="0"/>
      </linearGradient></defs>${f.grid}${ticks}
      <path d="${area}" fill="url(#fill-${el.id})"/><path d="${path}" class="line"/><line class="cross" y1="${f.T}" y2="${f.H - f.B}" visibility="hidden"/>
      <circle class="dot" r="4" visibility="hidden"/></svg>`;
    const svg = el.firstChild, cross = svg.querySelector('.cross'), dot = svg.querySelector('.dot');
    svg.onmousemove = e => {
      const box = svg.getBoundingClientRect();
      const px = (e.clientX - box.left) * f.W / box.width;
      const p = points.reduce((a, b) => Math.abs(x(b[0]) - px) < Math.abs(x(a[0]) - px) ? b : a);
      cross.setAttribute('x1', x(p[0])); cross.setAttribute('x2', x(p[0]));
      dot.setAttribute('cx', x(p[0])); dot.setAttribute('cy', f.y(p[1]));
      cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
      showTip(e, `<b>${num(p[1], digits)} ${unit}</b><br>${fmtTime(p[0])}${onPoint ? '<br><em>Klik untuk melihat spektrum</em>' : ''}`);
    };
    if (onPoint) {
      svg.style.cursor = 'pointer';
      svg.onclick = e => {
        const box = svg.getBoundingClientRect(), px = (e.clientX - box.left) * f.W / box.width;
        onPoint(points.reduce((a, b) => Math.abs(x(b[0]) - px) < Math.abs(x(a[0]) - px) ? b : a));
      };
    }
    svg.onmouseleave = () => { cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); hideTip(); };
  }

  function histogram(el, vs) {
    if (!vs.length) { el.innerHTML = '<p class="muted">Tidak ada data pada periode ini.</p>'; return; }
    const min = Math.min(...vs), max = Math.max(...vs), N = 20, size = (max - min) / N || 1;
    const bins = Array(N).fill(0);
    vs.forEach(v => bins[Math.min(N - 1, Math.floor((v - min) / size))]++);
    const f = frame(el, 0, Math.max(...bins) * 1.08, 0);
    const w = (f.W - f.L - f.R) / N;
    const bars = bins.map((c, i) =>
      `<rect class="bar" x="${f.L + i * w + 1}" y="${f.y(c)}" width="${w - 2}" height="${f.H - f.B - f.y(c)}" rx="2" data-i="${i}"/>`).join('');
    el.innerHTML = `<svg viewBox="0 0 ${f.W} ${f.H}" role="img" aria-label="Distribusi laju dosis">${f.grid}${bars}
      <text x="${f.L}" y="${f.H - 8}">${num(min)}</text>
      <text x="${f.W - f.R}" y="${f.H - 8}" text-anchor="end">${num(max)} ${D.unit}</text></svg>`;
    el.querySelectorAll('.bar').forEach(r => {
      const i = +r.dataset.i;
      r.onmousemove = e => showTip(e, `<b>${bins[i]} data</b><br>${num(min + i * size)} - ${num(min + (i + 1) * size)} ${D.unit}`);
      r.onmouseleave = hideTip;
    });
  }

  function dailyAverage(list, hours) {
    const days = {};
    list.forEach(s => within(s, hours).forEach(([t, v]) => {
      const key = Math.floor((t + 7 * HOUR) / (24 * HOUR));
      (days[key] = days[key] || []).push(v);
    }));
    const all = Object.keys(days).sort().map(k => [k * 24 * HOUR - 7 * HOUR + 12 * HOUR, mean(days[k])]);
    return all.length > 2 ? all.slice(1, -1) : all; // hari pertama dan terakhir belum penuh
  }

  // ---------- peta ----------
  let map = null;
  function drawMap(el, list, focus) {
    if (map) { map.remove(); map = null; }
    const popup = s => `<b>${s.name}</b> (${s.id})<br>Wilayah: ${s.region}<br>
      Koordinat: ${num(s.lat, 2)}; ${num(s.lon, 2)}<br>Laju dosis terakhir: ${num(last(s)[1])} ${D.unit}<br>
      Waktu ukur: ${fmtTime(last(s)[0])}<br>Komunikasi: ${STATUS[statusOf(s)].label}<br>
      Baterai: ${s.battery == null ? 'tidak tersedia' : num(s.battery, 2) + ' V'}<br>
      <a href="#status/${s.id}">Detail stasiun</a> &middot; <a href="#data/${s.id}">Data pengukuran</a><br><em>Data simulasi</em>`;
    if (window.L) {
      el.innerHTML = '';
      map = L.map(el, { scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18, attribution: '&copy; kontributor OpenStreetMap'
      }).addTo(map);
      if (focus) map.setView([focus.lat, focus.lon], 8); else map.fitBounds([[-10.5, 95], [6, 141]]);
      list.forEach(s => L.circleMarker([s.lat, s.lon], {
        radius: 8, color: '#fff', weight: 2, fillColor: STATUS[statusOf(s)].color, fillOpacity: 1
      }).bindPopup(popup(s)).bindTooltip(`${s.id} - ${STATUS[statusOf(s)].label}`).addTo(map));
      return;
    }
    // Cadangan bila Leaflet tidak bisa dimuat (tanpa internet): plot koordinat
    const x = lon => (lon - 94) / 48 * 1000, y = lat => (7 - lat) / 19 * 400;
    el.innerHTML = `<svg viewBox="0 0 1000 400" class="plot">${list.map(s =>
      `<circle cx="${x(s.lon)}" cy="${y(s.lat)}" r="${focus ? 22 : 8}" fill="${STATUS[statusOf(s)].color}" data-id="${s.id}"/>`).join('')}
      <text x="10" y="390"${focus ? ' style="font-size:38px"' : ''}>${focus ? 'Peta dasar perlu internet' : 'Peta dasar tidak dapat dimuat (perlu internet). Posisi relatif saja.'}</text></svg>`;
    el.querySelectorAll('circle').forEach(c => {
      const s = D.stations.find(v => v.id === c.dataset.id);
      c.onmousemove = e => showTip(e, popup(s));
      c.onmouseleave = hideTip;
      c.onclick = () => { location.hash = 'data/' + s.id; };
    });
  }

  // ---------- ekspor ----------
  function downloadCsv(name, rows) {
    const I = window.I18N, en = !!I && I.lang === 'en', tt = v => I ? I.t(String(v)) : String(v);
    const text = '\uFEFF' + tt('DATA SIMULASI - BUKAN DATA OPERASIONAL') + '\n' +
      rows.map(r => r.map(c => `"${tt(c).replace(/"/g, '""')}"`).join(en ? ',' : ';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = (en ? 'SIMULATION_' : 'SIMULASI_') + name + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- ringkasan: donat dan penanda ----------
  // Semua batas di bawah ini hanya CONTOH tampilan, bukan ketentuan resmi.
  const BATTERY_LOW = 12.0;
  const COLOR = { good: '#008a17', warn: '#f2a600', bad: '#ec4647', none: '#9aa2ad' };

  function anomalies(list) {
    return list.flatMap(s => {
      const m = mean(values(s.history)), limit = m + 3 * std(values(s.history));
      return s.history.filter(p => p[1] > limit).map(p => ({ s, p, m, limit }));
    }).sort((a, b) => b.p[0] - a.p[0]);
  }

  function donut(el, slices, unitLabel) {
    const total = slices.reduce((n, s) => n + s.items.length, 0);
    const R = 70, r = 46, C = 74;
    const pt = (radius, a) => `${(C + radius * Math.sin(a)).toFixed(2)},${(C - radius * Math.cos(a)).toFixed(2)}`;
    let start = 0;
    const paths = slices.map((s, i) => {
      if (!s.items.length) return '';
      const a0 = start, a1 = start += s.items.length / total * 2 * Math.PI;
      // satu irisan penuh digambar sebagai dua setengah lingkaran
      const arc = (from, to) => {
        const big = to - from > Math.PI ? 1 : 0;
        return `M${pt(R, from)}A${R},${R} 0 ${big} 1 ${pt(R, to)}L${pt(r, to)}A${r},${r} 0 ${big} 0 ${pt(r, from)}Z`;
      };
      const full = s.items.length === total;
      const d = full ? arc(0, Math.PI) + arc(Math.PI, 2 * Math.PI) : arc(a0, a1);
      return `<path d="${d}" fill="${s.color}" data-i="${i}"${full ? ' class="full"' : ''}/>`;
    }).join('');
    const share = s => total ? Math.round(s.items.length / total * 100) : 0;
    el.innerHTML = `<svg viewBox="0 0 148 148" role="img" aria-label="${slices.map(s => `${s.label} ${s.items.length}`).join(', ')}">
        ${paths}<text x="74" y="76" class="big">${total}</text><text x="74" y="94" class="small">${unitLabel}</text></svg>
      <ul>${slices.map(s => `<li><i style="color:${s.color}">${s.icon}</i><span>${s.label}</span>
        <b>${s.items.length}</b><small>${share(s)}%</small></li>`).join('')}</ul>`;
    el.querySelectorAll('path').forEach(path => {
      const s = slices[+path.dataset.i];
      path.onmousemove = e => showTip(e, `<b>${s.label}: ${s.items.length} detector (${share(s)}%)</b><br>
        ${s.items.slice(0, 8).map(d => d.id).join(', ')}${s.items.length > 8 ? ', ...' : ''}`);
      path.onmouseleave = hideTip;
    });
  }

  // ---------- status detector: daftar dan detail stasiun ----------
  // Alamat IP memakai blok khusus dokumentasi (192.0.2.x), bukan alamat asli.
  const listState = { q: '', onlyProblem: false, scroll: 0 };
  const ipOf = s => '192.0.2.' + (10 + +s.id.slice(4));
  const lastError = s => {
    const have = new Set(s.history.map(p => p[0]));
    for (let t = D.syncTime; t > D.syncTime - D.periodHours * HOUR; t -= HOUR) if (!have.has(t)) return t;
    return null;
  };
  const ago = t => {
    const h = Math.round((D.syncTime - t) / HOUR);
    return h < 1 ? 'pada sinkronisasi terakhir' : h < 48 ? `${h} jam sebelumnya` : `${Math.floor(h / 24)} hari sebelumnya`;
  };
  const matches = s => (s.id + ' ' + s.name + ' ' + s.region).toLowerCase().includes(listState.q.toLowerCase()) &&
    (!listState.onlyProblem || statusOf(s) !== 'ok');
  const listFilters = () => `<input id="q" placeholder="Cari nama, ID, wilayah" aria-label="Cari stasiun">
    <label class="check"><input type="checkbox" id="bad" ${listState.onlyProblem ? 'checked' : ''}> Hanya yang bermasalah</label>`;
  function bindFilters(draw) {
    const q = document.getElementById('q'), bad = document.getElementById('bad');
    q.value = listState.q;
    q.oninput = () => { listState.q = q.value; draw(); };
    bad.onchange = () => { listState.onlyProblem = bad.checked; draw(); };
    draw();
  }

  function stationTable() {
    view.innerHTML = `<p class="muted">Klik stasiun untuk melihat detail, dataseries, dan poll data. Data per ${fmtTime(D.syncTime)}.</p>
      <div class="filters">${listFilters()}</div>
      <section class="listcard"><div class="sthead"><h2>Daftar stasiun</h2><span id="n"></span></div><div id="out"></div></section>`;
    bindFilters(() => {
      const list = D.stations.filter(matches);
      document.getElementById('n').textContent = list.length + ' stasiun';
      document.getElementById('out').innerHTML = table(
        ['Stasiun', 'Komunikasi', `Laju dosis (${D.unit})`, 'Sukses terakhir', 'Kelengkapan 30 hari', 'Baterai'],
        list.map(s => {
          const c = completeness(s, D.periodHours);
          return [`<a href="#status/${s.id}"><b>${s.id}</b></a><small class="sub">${s.name}, ${s.region}</small>`,
            badge(statusOf(s)), num(last(s)[1]), fmtTime(last(s)[0]),
            `<span class="meter"><span style="width:${c}%"></span></span> ${num(c, 1)}%`,
            s.battery == null ? 'tidak tersedia' : num(s.battery, 2) + ' V'];
        }));
      document.querySelectorAll('#out tbody tr').forEach(tr => {
        const link = tr.querySelector('a');
        if (!link) return;
        tr.className = 'pick';
        tr.onclick = () => { location.hash = link.getAttribute('href'); };
      });
    });
  }

  // ---------- jendela pop-up (dialog) ----------
  let modal = null;
  function closeModal(restore = true) {
    if (!modal) return;
    const { root, trigger } = modal;
    modal = null;
    root.remove();
    document.body.classList.remove('modalopen');
    hideTip();
    if (restore && trigger && trigger.isConnected) trigger.focus();
  }
  function openModal(title, trigger) {
    closeModal(false);
    const root = document.createElement('div');
    root.className = 'modal';
    root.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="mtitle">
      <div class="dhead"><h2 id="mtitle"></h2><button type="button" class="dclose" aria-label="Tutup">&times; Tutup</button></div>
      <div class="dbody"></div></div>`;
    root.querySelector('#mtitle').textContent = title;
    document.body.appendChild(root);
    document.body.classList.add('modalopen');
    modal = { root, trigger };
    const close = (restore = true) => closeModal(restore);
    root.onmousedown = e => { if (e.target === root) close(); };
    root.querySelector('.dclose').onclick = () => close();
    root.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      const items = [...root.querySelectorAll('button, input, select, a[href]')].filter(x => !x.disabled && x.offsetParent !== null);
      if (!items.length) return;
      const a = items[0], z = items[items.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    root.querySelector('.dclose').focus();
    return { body: root.querySelector('.dbody'), close };
  }

  // parameter yang bisa dilihat dataseries-nya
  const SERIES = {
    dose: { group: 'Laju dosis', label: 'Laju dosis', unit: D.unit, digits: 1, get: s => s.history },
    battery: { group: 'Tegangan baterai', label: 'Tegangan baterai', unit: 'V', digits: 2, get: s => s.params.battery },
    temp: { group: 'Data tambahan', label: 'Suhu perangkat', unit: '°C', digits: 1, get: s => s.params.temp },
    rain: { group: 'Data tambahan', label: 'Curah hujan', unit: 'mm', digits: 1, total: true, get: s => s.params.rain }
  };
  function daily(points, total) {
    const days = {};
    points.forEach(([t, v]) => {
      const key = Math.floor((t + 7 * HOUR) / (24 * HOUR));
      (days[key] = days[key] || []).push(v);
    });
    const all = Object.keys(days).sort().map(k => [k * 24 * HOUR - 7 * HOUR + 12 * HOUR,
      total ? days[k].reduce((a, b) => a + b, 0) : mean(days[k])]);
    return all.length > 2 ? all.slice(1, -1) : all;
  }

  const PHOTO = `<svg viewBox="0 0 160 190" role="img" aria-label="Belum ada foto stasiun">
    <rect width="160" height="190" rx="8" fill="#22252d"/>
    <path d="M30 152h100" stroke="#6b7280" stroke-width="3"/>
    <path d="M80 152V70M62 152l18-34 18 34" stroke="#9aa2ad" stroke-width="4" fill="none"/>
    <rect x="68" y="40" width="24" height="36" rx="11" fill="#22d3ee"/>
    <rect x="94" y="98" width="24" height="28" rx="3" fill="#cbd2da"/>
    <text x="80" y="176" text-anchor="middle" style="fill:#cbd2da">Foto belum ada</text></svg>`;

  // Poll data TIRUAN: tidak ada yang dikirim ke perangkat.
  function pollScript(s) {
    const lines = [`POLL DATA ${s.id} - SIMULASI`, `Menghubungi ${ipOf(s)} ...`];
    if (statusOf(s) === 'off') return [...lines, 'Gagal: waktu habis (percobaan 1)', 'Tidak ada data yang diambil.'];
    if (statusOf(s) === 'late') lines.push('Gagal: waktu habis (percobaan 1)', 'Mencoba lagi (percobaan 2) ...');
    return [...lines, 'Tersambung.', 'Memeriksa data baru ...',
      `Selesai. Data terakhir tetap ${fmtTime(last(s)[0])} (simulasi tidak menambah data).`];
  }

  function stationDetail(s) {
    const c = completeness(s, D.periodHours), err = lastError(s);
    const alarms = [];
    if (statusOf(s) !== 'ok') alarms.push(`Komunikasi ${STATUS[statusOf(s)].label.toLowerCase()}`);
    if (s.battery != null && s.battery < BATTERY_LOW) alarms.push(`Baterai rendah ${num(s.battery, 2)} V`);
    if (c < 95) alarms.push(`Kelengkapan ${num(c, 1)}%`);
    const facts = rows => `<dl class="facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
    const groups = [...new Set(Object.values(SERIES).map(v => v.group))];
    const tree = groups.map(g => `<details open><summary>${g}</summary>${Object.entries(SERIES)
      .filter(([, v]) => v.group === g).map(([k, v]) => {
        if (!v.get(s).length) return `<p class="muted">${v.label}: tidak tersedia</p>`;
        return `<button type="button" data-k="${k}" data-r="hour">${v.label} per jam</button>
          <button type="button" data-k="${k}" data-r="day">${v.label} ${v.total ? 'total' : 'rata-rata'} harian</button>`;
      }).join('')}</details>`).join('');

    const tile = (k, v) => `<div class="ft"><dt>${k}</dt><dd>${v}</dd></div>`;
    const pills = groups.map(g => `<div class="pgroup"><span class="plabel">${g}</span><div class="plist">${Object.entries(SERIES)
      .filter(([, v]) => v.group === g).map(([k, v]) => {
        if (!v.get(s).length) return `<span class="muted">${v.label}: tidak tersedia</span>`;
        return `<button type="button" data-k="${k}" data-r="hour">${v.label} per jam</button>
          <button type="button" data-k="${k}" data-r="day">${v.label} ${v.total ? 'total' : 'rata-rata'} harian</button>`;
      }).join('')}</div></div>`).join('');

    view.innerHTML = `<div class="stn">
      <section class="stpick">
        <div class="sthead"><h2>Pilih stasiun</h2><a href="#status">Tampilkan tabel</a></div>
        <div class="filters">${listFilters()}</div><ul id="stl"></ul>
      </section>
      <div class="stgrid">
        <aside class="profile" aria-label="Profil stasiun">
          <h2>${s.id}<small>${s.name}</small></h2>
          <div class="heropic">${s.photo ? `<img src="${s.photo}" alt="Foto ${esc(s.id)} (foto contoh untuk simulasi)" width="560" height="769">` : PHOTO}</div>
          <div class="pbadges">${badge(statusOf(s))}
            ${alarms.length ? `<span class="state warn">▲ ${alarms.length} alarm teknis</span>` : '<span class="state good">● Tidak ada alarm teknis</span>'}</div>
          ${alarms.length ? `<p class="heroalarm">${alarms.join('<br>')}</p>` : ''}
          <dl class="pfacts">${tile('Tipe', 'Detektor simulasi')}${tile('S/N', 'SN-' + s.id)}${tile('Wilayah', s.region)}
            ${tile('Negara', 'ID')}${tile('Alamat', 'Alamat rekaan, belum ada data')}</dl>
        </aside>
        <div class="stmain">
          <section class="dscard"><h2>Dataseries</h2><p class="muted">Klik parameter untuk membuka grafik tren di jendela terpisah.</p>
            <div class="pills" id="tree">${pills}</div></section>
          <div class="stpair">
            <section><h2>Lokasi</h2><p class="muted">${num(s.lat, 4)}; ${num(s.lon, 4)} (rekaan)</p><div id="map" class="map mini"></div></section>
            <section><h2>Koneksi (rekaan)</h2>${facts([
              ['Status', badge(statusOf(s))],
              ['Alamat', ipOf(s) + ' (contoh)'],
              ['Panggilan 30 hari', `${s.history.length} / ${D.periodHours} berhasil
                <span class="meter wide"><span style="width:${c}%"></span></span>`],
              ['Sukses terakhir', `${fmtTime(last(s)[0])}<small>${ago(last(s)[0])}</small>`],
              ['Gagal terakhir', err ? fmtTime(err) : '-'],
              ['Panggilan berikut', fmtTime(D.syncTime + HOUR)]])}</section>
          </div>
          <section class="manual"><h2>Aksi manual (simulasi)</h2>
            <div class="manualgrid">
              <div><div class="actions"><button type="button" id="poll">${icon(ICONS.signal)} Poll Data</button></div>
                <p class="muted">Tidak ada yang dikirim ke perangkat mana pun.</p></div>
              <pre id="console" aria-live="polite">Belum ada perintah.</pre></div>
          </section>
        </div>
      </div></div>`;

    const stl = document.getElementById('stl');
    bindFilters(() => {
      stl.innerHTML = D.stations.filter(matches).map(v => `<li><a href="#status/${v.id}" class="${v.id === s.id ? 'on' : ''} ${statusOf(v)}">
        <i style="color:${STATUS[statusOf(v)].color}" title="${STATUS[statusOf(v)].label}">${STATUS[statusOf(v)].icon}</i>
        <span>${v.id}<small>${v.region} &middot; ${STATUS[statusOf(v)].label}</small></span></a></li>`).join('') ||
        '<li class="muted">Tidak ada stasiun.</li>';
    });
    stl.scrollLeft = listState.scroll;
    // pastikan stasiun yang dipilih terlihat di deretan
    const on = stl.querySelector('a.on');
    if (on) {
      const a = on.getBoundingClientRect(), b = stl.getBoundingClientRect();
      if (a.left < b.left || a.right > b.right) stl.scrollLeft += a.left - b.left - b.width / 3;
    }
    stl.onscroll = () => { listState.scroll = stl.scrollLeft; };
    drawMap(document.getElementById('map'), [s], s);

    // dataseries: grafik tren dibuka di jendela pop-up
    const WIN = { '24': 24, '168': 168, '720': 720 };
    const inputOf = t => { const d = new Date(t + 7 * HOUR);
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
    const timeOf = text => { const m = String(text).match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/);
      return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - 7 * HOUR : NaN; };
    function openSeries(k, res, trigger) {
      const v = SERIES[k], all = v.get(s), isDay = res === 'day';
      const data = isDay ? daily(all, v.total) : all;
      const first = data[0][0], lastT = data[data.length - 1][0];
      const title = `${v.label} ${isDay ? (v.total ? 'total harian' : 'rata-rata harian') : 'per jam'} (${v.unit}) - ${s.id}`;
      const spec = k === 'dose' && !isDay;
      let to = lastT, from = Math.max(first, to - (isDay ? 7 : 7) * 24 * HOUR), points = [];

      const dlg = openModal(title, trigger);
      dlg.body.innerHTML = `<div class="mtools">
          <button type="button" id="mprev" aria-label="Rentang sebelumnya">&lsaquo;</button>
          <input type="datetime-local" id="mfrom" aria-label="Dari (WIB)" min="${inputOf(first)}" max="${inputOf(lastT)}">
          <span aria-hidden="true">&ndash;</span>
          <input type="datetime-local" id="mto" aria-label="Sampai (WIB)" min="${inputOf(first)}" max="${inputOf(lastT)}">
          <button type="button" id="mnext" aria-label="Rentang berikutnya">&rsaquo;</button>
          <button type="button" id="mgo" aria-label="Muat ulang">&#x21bb;</button>
          <select id="mquick" aria-label="Rentang cepat">${options([['', 'Rentang cepat'], ...(isDay ? [] : [['24', '24 jam']]), ['168', '7 hari'], ['720', '30 hari']], '')}</select>
          <button type="button" id="mcsv">Unduh CSV</button>
          <span class="muted">Waktu WIB</span></div>
        <p id="merr" class="error" role="alert"></p>
        <div id="mchart"></div>
        <p class="mlegend"><i></i>${esc(s.id)} ${v.label} ${isDay ? (v.total ? 'total harian' : 'rata-rata harian') : 'per jam'}</p>
        ${spec ? '<p class="muted">Klik satu titik pada grafik untuk membuka spektrum (simulasi).</p>' : ''}
        <div id="mrows"></div>`;
      const q = id => dlg.body.querySelector('#' + id);
      const draw = () => {
        points = data.filter(p => p[0] >= from && p[0] <= to);
        q('mfrom').value = inputOf(from); q('mto').value = inputOf(to);
        const H = Math.max(320, Math.min(560, window.innerHeight - 300));
        lineChart(q('mchart'), points, title, v.unit, v.digits, spec ? p => { dlg.close(false); location.hash = `spektrum/${s.id}/${p[0]}`; } : null, { height: H, ticks: 8, title: `${v.label} (${v.unit})` });
        q('mrows').innerHTML = table(['Waktu', `${v.label} (${v.unit})`],
          points.slice(-8).reverse().map(p => [isDay ? fmtDate(p[0]) : spec ? `<a href="#spektrum/${s.id}/${p[0]}">${fmtTime(p[0])}</a>` : fmtTime(p[0]), num(p[1], v.digits)]));
      };
      const apply = () => {
        const f = timeOf(q('mfrom').value), t = timeOf(q('mto').value);
        const error = !Number.isFinite(f) || !Number.isFinite(t) ? 'Isi tanggal dan jam dengan lengkap.' : f >= t ? 'Waktu awal harus sebelum waktu akhir.' : '';
        q('merr').textContent = error;
        if (error) return;
        from = f; to = t; draw();
      };
      const shift = dir => {
        const len = to - from;
        if (dir < 0) { from = Math.max(first, from - len); to = Math.min(lastT, from + len); }
        else { to = Math.min(lastT, to + len); from = Math.max(first, to - len); }
        q('merr').textContent = ''; draw();
      };
      q('mprev').onclick = () => shift(-1);
      q('mnext').onclick = () => shift(1);
      q('mgo').onclick = apply;
      q('mfrom').onchange = q('mto').onchange = apply;
      q('mquick').onchange = e => {
        if (!e.target.value) return;
        to = lastT; from = Math.max(first, to - WIN[e.target.value] * HOUR);
        e.target.value = ''; q('merr').textContent = ''; draw();
      };
      q('mcsv').onclick = () => downloadCsv(`${k}_${res}_${s.id}`,
        [['Waktu (WIB)', `${v.label} (${v.unit.replace('µ', 'u')})`], ...points.map(p => [fmtTime(p[0]), num(p[1], v.digits)])]);
      draw();
    }
    document.querySelectorAll('#tree button').forEach(btn => {
      btn.onclick = () => openSeries(btn.dataset.k, btn.dataset.r, btn);
    });

    // poll data tiruan
    const out = document.getElementById('console');
    const poll = document.getElementById('poll');
    const run = lines => {
      poll.disabled = true;
      out.textContent = '';
      let i = 0;
      const step = () => {
        if (!out.isConnected) return; // pengguna sudah pindah halaman
        out.textContent += lines[i++] + '\n';
        out.scrollTop = out.scrollHeight;
        if (i < lines.length) setTimeout(step, 600);
        else poll.disabled = false;
      };
      step();
    };
    poll.onclick = () => run(pollScript(s));
  }

  // ---------- peta monitoring ----------
  // Google sengaja belum aktif: harus lewat API resmi dengan API key dan akun penagihan.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const BASES = {
    osm: { label: 'OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      credit: '&copy; kontributor OpenStreetMap', zoom: 19 },
    sat: { label: 'Esri Satelit', url: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}',
      credit: 'Sumber: Esri, Maxar, Earthstar Geographics, dan komunitas GIS', zoom: 18 },
    street: { label: 'Esri Jalan', url: ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', credit: 'Tiles &copy; Esri', zoom: 18 },
    topo: { label: 'Esri Topografi', url: ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', credit: 'Tiles &copy; Esri', zoom: 18 }
  };
  // Kelas warna mengikuti legenda EURDEP pada contoh. Skala tampilan, BUKAN ambang keselamatan.
  const CLASSES = [[100, '≤ 100', '#4fd1d9'], [200, '> 100 - 200', '#2f9fc6'], [300, '> 200 - 300', '#3f77c2'],
    [500, '> 300 - 500', '#5560b8'], [2000, '> 500 - 2000', '#7447ad'], [Infinity, '> 2000', '#93339c']];
  const NODATA = '#9aa2ad';
  // data yang bisa dipilih admin untuk tiap peta (semuanya nSv/h)
  const window24 = (s, f) => { const v = values(within(s, 24)); return v.length ? f(v) : null; };
  const METRICS = {
    last: { label: 'Laju dosis terakhir', get: s => statusOf(s) === 'off' ? null : last(s)[1] },
    avg24: { label: 'Rata-rata 24 jam', get: s => window24(s, mean) },
    max24: { label: 'Maksimum 24 jam', get: s => window24(s, v => Math.max(...v)) }
  };
  // stasiun impor (IRIX) dihitung terhadap waktu datanya sendiri, bukan waktu sinkronisasi simulasi
  const importedValue = s => {
    const end = last(s)[0];
    if (metric === METRICS.last) return last(s)[1];
    const v = values(s.history.filter(p => p[0] > end - 24 * HOUR));
    return metric === METRICS.avg24 ? mean(v) : Math.max(...v);
  };
  const metricValue = s => s.imported ? importedValue(s) : metric.get(s);
  const allStations = () => [...D.stations, ...imp.mapStations()];
  let metric = METRICS.last;
  const colorOf = s => { const v = metricValue(s); return v == null ? NODATA : CLASSES.find(c => v <= c[0])[2]; };
  const valueText = s => { const v = metricValue(s); return v == null ? 'tidak ada data' : num(v) + ' nSv/h'; };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isAdmin = () => /^admin/i.test(user || '');

  const ALL_MAP = { id: 'semua', name: 'Semua stasiun (NKRI)', fixed: true };
  const regionIds = r => allStations().filter(s => s.region === r).map(s => s.id);
  let customMaps = null;
  function mapList() {
    if (!customMaps) {
      try { customMaps = JSON.parse(store('localStorage', 'rdmsMaps2')); } catch (e) { customMaps = null; }
      if (!Array.isArray(customMaps)) customMaps = [
        { id: 'contoh', name: 'Contoh: Stasiun AT', stations: ['AT-01', 'AT-02'] }];
      customMaps = customMaps.filter(m => m && typeof m.id === 'string' && Array.isArray(m.stations));
    }
    return [ALL_MAP, ...customMaps];
  }
  const saveMaps = () => store('localStorage', 'rdmsMaps2', JSON.stringify(customMaps));
  const stationsOf = m => m.fixed ? allStations() : allStations().filter(s => m.stations.includes(s.id));
  const mapView = { base: 'osm', mode: 'value', status: '' };

  function monitorMap(el, list, coords) {
    if (map) { map.remove(); map = null; }
    const info = s => `<b>${s.id}</b> - ${esc(s.name)}<br>Wilayah: ${s.region}<br>
      ${metric.label}: ${valueText(s)}<br>Data terakhir: ${fmtTime(last(s)[0])}<br>
      ${s.imported ? '<em>Klik untuk tren &middot; Data impor, belum divalidasi</em>'
        : `Komunikasi: ${STATUS[statusOf(s)].label}<br><em>Klik untuk detail &middot; Data simulasi</em>`}`;
    const open = s => { hideTip(); location.hash = (s.imported ? 'impor-irix/' : 'status/') + s.id; };
    const edge = s => s.imported ? '#22252d' : STATUS[statusOf(s)].color;
    const find = id => list.find(v => v.id === id) || allStations().find(v => v.id === id);
    if (!window.L) {
      // tanpa internet: plot posisi relatif saja
      const x = lon => (lon - 94) / 48 * 1000, y = lat => (7 - lat) / 19 * 440 + 10;
      const box = (s, left, top) => {
        const text = `${s.id}  ${valueText(s)}`;
        return `<rect class="valbox" x="${left}" y="${top}" width="${text.length * 6 + 10}" height="18" rx="4"/>
          <text class="valtext" x="${left + 6}" y="${top + 13}">${text}</text>`;
      };
      el.innerHTML = `<svg viewBox="0 0 1000 480" class="plot">${list.map(s => `<g data-id="${s.id}">
        ${mapView.mode === 'value' ? box(s, x(s.lon) + 12, y(s.lat) - 9) : ''}
        ${s.imported ? `<rect x="${x(s.lon) - 9}" y="${y(s.lat) - 9}" width="18" height="18" rx="2" fill="${colorOf(s)}" stroke="${edge(s)}" stroke-width="3"/>`
          : `<circle cx="${x(s.lon)}" cy="${y(s.lat)}" r="9" fill="${colorOf(s)}" style="stroke:${edge(s)};stroke-width:3"/>`}</g>`).join('')}
        <text x="10" y="470">Peta dasar tidak dapat dimuat (perlu internet). Posisi relatif saja.</text></svg>`;
      el.querySelectorAll('g').forEach(g => {
        const s = find(g.dataset.id);
        g.onmousemove = e => showTip(e, info(s));
        g.onmouseleave = hideTip;
        g.onclick = () => open(s);
      });
      return null;
    }
    el.innerHTML = '';
    map = L.map(el, { zoomSnap: 0.25 });
    L.control.scale().addTo(map);
    map.on('mousemove', e => { coords.textContent = `${num(e.latlng.lat, 5)}; ${num(e.latlng.lng, 5)}`; });
    // beri ruang di kiri dan kanan agar stasiun tidak tertutup panel
    const side = window.innerWidth < 900 ? 20 : 50;
    const pads = { paddingTopLeft: [side, 40], paddingBottomRight: [side, 40] };
    if (list.length === 1) map.setView([list[0].lat, list[0].lon], 8);
    else if (list.length && list.length < allStations().length) map.fitBounds(list.map(s => [s.lat, s.lon]), pads);
    else map.fitBounds([[-10.5, 95], [6, 141]], pads);
    const group = L.layerGroup().addTo(map);
    let tiles = null;
    const layers = {
      base() {
        if (tiles) map.removeLayer(tiles);
        const b = BASES[mapView.base];
        tiles = L.tileLayer(b.url, { maxZoom: b.zoom, attribution: b.credit }).addTo(map);
      },
      stations(shown) {
        group.clearLayers();
        shown.forEach(s => {
          const icon = L.divIcon({ className: 'stmark', iconSize: [22, 22], iconAnchor: [11, 11],
            html: `<i class="${s.imported ? 'sq' : ''}" style="background:${colorOf(s)};border-color:${edge(s)}"></i>` +
              (mapView.mode === 'value' ? `<span><b>${s.id}</b>${valueText(s)}</span>` : '') });
          L.marker([s.lat, s.lon], { icon, riseOnHover: true, alt: `${s.id}, ${valueText(s)}` })
            .bindTooltip(info(s), { direction: 'top', offset: [0, -12] })
            .on('click', () => open(s))
            .addTo(group);
        });
      }
    };
    layers.base();
    return layers;
  }

  function fullscreen(card, full, resize) {
    const setFull = on => {
      card.classList.toggle('full', on);
      document.body.classList.toggle('mapfull', on);
      full.textContent = on ? '✕ Keluar layar penuh' : '⛶ Layar penuh';
      full.setAttribute('aria-pressed', String(on));
      setTimeout(() => { if (card.isConnected) resize(); }, 150);
    };
    setFull(false);
    full.onclick = () => {
      const on = !card.classList.contains('full');
      setFull(on);
      // layar penuh asli bila didukung; bila tidak, kartu peta tetap memenuhi jendela
      if (on && card.requestFullscreen) card.requestFullscreen().catch(() => {});
      else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    document.onfullscreenchange = () => { if (card.isConnected && !document.fullscreenElement) setFull(false); };
    document.onkeydown = e => { if (e.key === 'Escape' && card.isConnected && card.classList.contains('full')) setFull(false); };
  }

  function mapPage(param) {
    const maps = mapList();
    const current = maps.find(m => m.id === param) || ALL_MAP;
    const members = stationsOf(current);
    metric = METRICS[current.metric] || METRICS.last;
    const radio = (key, label, off) => `<label class="check${off ? ' off' : ''}"><input type="radio" name="base" value="${key}"
      ${mapView.base === key ? 'checked' : ''} ${off ? 'disabled' : ''}> ${label}</label>`;

    view.innerHTML = `
      <div class="filters mapbar"><div class="chips">${maps.map(m =>
        `<a href="#peta/${esc(m.id)}" class="${m.id === current.id ? 'on' : ''}">${esc(m.name)}</a>`).join('')}</div>
        ${isAdmin() ? '<button type="button" id="add">+ Peta baru</button>' : '<span class="muted">Hanya admin yang dapat menambah peta.</span>'}</div>
      <section class="editor" id="editor" hidden></section>
      <section class="mapcard">
        <div class="sthead"><h2>${esc(current.name)} &middot; ${members.length} stasiun</h2><span class="simtag">DATA SIMULASI${members.some(s => s.imported) ? ' + IMPOR' : ''}</span><span>${metric.label} (nSv/h)</span>
          <span id="coords" class="coords" title="Koordinat kursor"></span><span>Data per ${fmtTime(D.syncTime)}</span>
          <span class="modeseg" role="group" aria-label="Tampilan stasiun">
            <button type="button" data-mode="dot">Titik saja</button><button type="button" data-mode="value">Titik + nilai</button></span>
          <span class="tools">${isAdmin() && !current.fixed ? '<button type="button" id="edit">Ubah</button><button type="button" id="del">Hapus</button>' : ''}
            <button type="button" id="full" aria-pressed="false"></button></span></div>
        <div class="mapwrap">
          <div id="map" class="map monitor"></div>
          <details class="panel layers"><summary>Layer</summary>
            ${Object.entries(BASES).map(([k, b]) => radio(k, b.label)).join('')}
            ${radio('g-road', 'Google Jalan', true)}${radio('g-sat', 'Google Satelit', true)}
            <small>Google perlu API key resmi.</small><hr>
            <select id="fs" aria-label="Saring status">${options([['', 'Semua status'], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])], mapView.status)}</select>
            <small id="shown"></small></details>
          <details class="panel legendbox"><summary>Legenda</summary>
            <b>${metric.label} (nSv/h)</b>
            <span><i style="background:${NODATA}"></i>Tidak ada data</span>
            ${CLASSES.map(c => `<span><i style="background:${c[2]}"></i>${c[1]}</span>`).join('')}
            <b>Garis tepi: komunikasi</b>
            ${Object.values(STATUS).map(v => `<span><i class="ring" style="border-color:${v.color}"></i>${v.label}</span>`).join('')}
            ${members.some(s => s.imported) ? '<span><i class="ring sq"></i>Impor IRIX (waktu data sendiri)</span>' : ''}
            <small>Skala tampilan, bukan ambang keselamatan.</small></details>
        </div>
      </section>`;

    const el = document.getElementById('map'), coords = document.getElementById('coords');
    let layers = null;
    const draw = () => {
      const shown = members.filter(s => !mapView.status || (!s.imported && statusOf(s) === mapView.status));
      document.getElementById('shown').textContent = shown.length + ' stasiun ditampilkan';
      if (layers) layers.stations(shown);
      else if (!window.L) monitorMap(el, shown, coords);
    };
    layers = monitorMap(el, window.L ? members : [], coords);
    draw();
    document.querySelectorAll('input[name=base]').forEach(r => {
      r.onchange = () => { mapView.base = r.value; if (layers) layers.base(); };
    });
    const modes = [...document.querySelectorAll('.modeseg button')];
    const markMode = () => modes.forEach(b => {
      b.classList.toggle('on', b.dataset.mode === mapView.mode);
      b.setAttribute('aria-pressed', String(b.dataset.mode === mapView.mode));
    });
    modes.forEach(b => { b.onclick = () => { mapView.mode = b.dataset.mode; markMode(); draw(); }; });
    markMode();
    document.getElementById('fs').onchange = e => { mapView.status = e.target.value; draw(); };

    fullscreen(el.closest('.mapcard'), document.getElementById('full'), () => { if (map) map.invalidateSize(); });

    if (!isAdmin()) return;
    document.getElementById('add').onclick = () => openEditor(null);
    if (current.fixed) return;
    document.getElementById('edit').onclick = () => openEditor(current);
    const del = document.getElementById('del');
    del.onclick = () => {
      if (!del.dataset.sure) {
        del.dataset.sure = '1';
        del.textContent = 'Klik lagi untuk menghapus';
        setTimeout(() => { delete del.dataset.sure; del.textContent = 'Hapus'; }, 4000);
        return;
      }
      customMaps = customMaps.filter(m => m.id !== current.id);
      saveMaps();
      location.hash = 'peta';
    };
  }

  function openEditor(existing) {
    if (!isAdmin()) return;
    const box = document.getElementById('editor');
    const chosen = new Set(existing ? existing.stations : []);
    box.hidden = false;
    box.innerHTML = `<div class="sthead"><h2>${existing ? 'Ubah peta' : 'Peta baru'}</h2></div>
      <label class="field2">Nama peta <input id="mname" maxlength="60" placeholder="Misalnya: Kawasan Nuklir"></label>
      <label class="field2">Data yang ditampilkan (nSv/h)
        <select id="mmetric">${options(Object.entries(METRICS).map(([k, v]) => [k, v.label]), existing && existing.metric || 'last')}</select></label>
      <div class="filters"><input id="mq" placeholder="Cari stasiun" aria-label="Cari stasiun">
        <select id="mr" aria-label="Pilih per wilayah">${options([['', '+ Pilih satu wilayah'], ...[...new Set(allStations().map(s => s.region))].map(r => [r, r])], '')}</select>
        <button type="button" id="mall">Pilih semua</button><button type="button" id="mnone">Kosongkan</button>
        <span id="mcount" class="muted"></span></div>
      <div class="picklist" id="mlist">${allStations().map(s => `<label class="check"><input type="checkbox" value="${s.id}">
        <span>${s.id}<small>${esc(s.name)} &middot; ${esc(s.region)}</small></span></label>`).join('')}</div>
      ${imp.mapStations().length ? '' : '<p class="muted">Stasiun dari file IRIX baru muncul di daftar ini setelah diimpor (menu Impor &rsaquo; Impor IRIX).</p>'}
      <p class="muted">Prototipe: peta disimpan di browser ini saja.</p>
      <p id="merr" class="error" role="alert"></p>
      <div class="actions"><button type="button" id="msave">Simpan peta</button><button type="button" id="mcancel">Batal</button></div>`;
    const name = document.getElementById('mname'), boxes = [...box.querySelectorAll('#mlist input')];
    const sync = () => {
      boxes.forEach(b => { b.checked = chosen.has(b.value); });
      document.getElementById('mcount').textContent = chosen.size + ' stasiun dipilih';
      document.getElementById('merr').textContent = '';
    };
    name.value = existing ? existing.name : '';
    sync();
    boxes.forEach(b => { b.onchange = () => { if (b.checked) chosen.add(b.value); else chosen.delete(b.value); sync(); }; });
    document.getElementById('mq').oninput = e => {
      const q = e.target.value.toLowerCase();
      boxes.forEach(b => { b.closest('label').hidden = !b.closest('label').textContent.toLowerCase().includes(q); });
    };
    document.getElementById('mr').onchange = e => { regionIds(e.target.value).forEach(id => chosen.add(id)); e.target.value = ''; sync(); };
    document.getElementById('mall').onclick = () => { allStations().forEach(s => chosen.add(s.id)); sync(); };
    document.getElementById('mnone').onclick = () => { chosen.clear(); sync(); };
    document.getElementById('mcancel').onclick = () => { box.hidden = true; box.innerHTML = ''; };
    document.getElementById('msave').onclick = () => {
      const title = name.value.trim();
      const error = !title ? 'Isi nama peta.' : !chosen.size ? 'Pilih minimal satu stasiun.'
        : mapList().some(m => m !== existing && m.name.toLowerCase() === title.toLowerCase()) ? 'Nama peta sudah dipakai.' : '';
      document.getElementById('merr').textContent = error;
      if (error) return;
      const saved = { id: existing ? existing.id : 'peta' + Date.now(), name: title, metric: document.getElementById('mmetric').value,
        stations: allStations().map(s => s.id).filter(id => chosen.has(id)) };
      const at = customMaps.findIndex(m => m.id === saved.id);
      if (at < 0) customMaps.push(saved); else customMaps[at] = saved;
      saveMaps();
      if (location.hash === '#peta/' + saved.id) route(); else location.hash = 'peta/' + saved.id;
    };
    name.focus();
    box.scrollIntoView({ block: 'nearest' });
  }

  // ---------- halaman ----------
  const imp = window.RDMS_IMPOR({ view, esc, num, mean, options, tile, table, fmtTime, lineChart, showTip, hideTip, BASES,
    fullscreen, rerender: () => route(),
    setMap: m => { if (map && map !== m) map.remove(); map = m; } });
  const spectrum = window.RDMS_SPEKTRUM({ view, esc, num, fmtTime, showTip, hideTip, options });
  const pages = {
    spektrum: ['Spektrum', spectrum.page],
    'impor-irix': ['Impor IRIX', imp.irixPage],
    'impor-kml': ['Impor KML (Backpack)', imp.kmlPage],
    ringkasan: ['Ringkasan', () => {
      const all = D.stations;
      const pick = test => all.filter(test);
      const active = pick(s => statusOf(s) === 'ok');
      const now = active.map(s => last(s)[1]);
      const top = active.reduce((a, b) => last(b)[1] > last(a)[1] ? b : a);
      const full = s => completeness(s, D.periodHours);
      const lowBattery = s => s.battery != null && s.battery < BATTERY_LOW;
      const recent = anomalies(all).filter(a => a.p[0] > D.syncTime - 168 * HOUR);
      const silent = s => Math.round((D.syncTime - last(s)[0]) / HOUR);

      // daftar detector yang perlu ditindaklanjuti, yang terparah di atas
      const attention = all.map(s => {
        const issues = [];
        const st = statusOf(s);
        if (st !== 'ok') issues.push([st === 'off' ? 3 : 2, `${badge(st)} (${silent(s)} jam tanpa data)`]);
        if (lowBattery(s)) issues.push([2, `Baterai rendah ${num(s.battery, 2)} V`]);
        if (full(s) < 95) issues.push([1, `Kelengkapan ${num(full(s), 1)}%`]);
        return { s, issues, score: Math.max(0, ...issues.map(i => i[0])) };
      }).filter(x => x.score).sort((a, b) => b.score - a.score || silent(b.s) - silent(a.s));

      const state = (kind, text) => `<span class="state ${kind}">${text}</span>`;
      const row = (name, value, note = '') =>
        `<li><span>${name}</span>${value}<small>${note}</small></li>`;
      const card = (id, title, note) =>
        `<section class="chartcard"><h2>${title}</h2><div class="donut" id="${id}"></div><p class="muted">${note}</p></section>`;

      const top5 = [...active].sort((a, b) => last(b)[1] - last(a)[1]).slice(0, 5);
      const top5Html = () => {
        const max = Math.max(...top5.map(s => last(s)[1]), 0) || 1;
        const bars = top5.map(s => `<div class="hb"><a href="#data/${s.id}">${s.id}</a>
            <div class="hbtrack"><span class="hbfill" style="width:${(last(s)[1] / max * 100).toFixed(1)}%"></span><b>${num(last(s)[1])}</b></div></div>`).join('');
        return `<div class="top5">
          <div class="hbars" role="img" aria-label="Diagram batang horizontal 5 laju dosis tertinggi terkini">${bars || '<p class="muted">Tidak ada data.</p>'}</div>
          ${table(['Peringkat', 'Detector', 'Wilayah', 'Nilai'], top5.map((s, i) =>
            [String(i + 1), `<a href="#data/${s.id}">${s.id}</a>`, s.region, num(last(s)[1])]))}</div>`;
      };
      view.innerHTML = `
        <div class="times"><span>Pengukuran terakhir: <b>${fmtTime(Math.max(...all.map(s => last(s)[0])))}</b></span>
          <span>Sinkronisasi terakhir: <b>${fmtTime(D.syncTime)}</b></span></div>
        <div class="tiles">
          ${tile('Rata-rata laju dosis terkini', num(mean(now)), `${D.unit}, ${active.length} detector aktif`)}
          ${tile('Tertinggi terkini', num(last(top)[1]), `${D.unit}, <a href="#data/${top.id}">${top.id}</a> (${top.region})`)}
          ${tile('Kelengkapan data jaringan', num(mean(all.map(full)), 1) + '%', 'rata-rata 30 hari')}
          ${tile('Anomali statistik 7 hari', recent.length, '<a href="#data">Lihat rincian</a>, bukan status darurat')}
        </div>
        <div class="cols three">
          ${card('d-status', 'Status komunikasi', 'Terlambat: 1-24 jam. Tidak aktif: lebih dari 24 jam.')}
          ${card('d-data', 'Kelengkapan data 30 hari', 'Persentase data per jam yang diterima.')}
          ${card('d-batt', 'Kondisi baterai', `Rendah: di bawah ${num(BATTERY_LOW, 1)} V.`)}
        </div>
        <div class="cols two">
          <section class="wraptext"><h2>Perlu perhatian (${attention.length} detector)</h2>${table(['Detector', 'Wilayah', 'Keterangan'],
            attention.map(x => [`<a href="#status/${x.s.id}">${x.s.id}</a>`, x.s.region, x.issues.map(i => i[1]).join(' &middot; ')]))}</section>
          <section><h2>Status sistem (rekaan)</h2><ul class="system">
            ${row('Alarm radiologi', state('none', 'Belum diatur'), 'ambang batas resmi belum ditetapkan')}
            ${row('Alarm teknis', attention.length ? state('warn', '▲ Perlu dicek') : state('good', '● Normal'), `${attention.length} detector`)}
            ${row('Sinkronisasi data', state('good', '● Berhasil'), fmtTime(D.syncTime))}
            ${row('Database', state('good', '● Terhubung'), 'contoh tampilan')}
          </ul></section>
        </div>
        <section><h2>5 laju dosis tertinggi terkini (${D.unit})</h2>${top5Html()}
          <p class="muted">Hanya detector aktif. Urutan nilai, bukan tingkat bahaya. Skala batang dimulai dari 0.</p></section>
        <p class="muted">Batas status, kelengkapan, dan baterai di halaman ini hanya contoh, belum ketentuan resmi.</p>`;

      const part = (label, kind, icon, test) => ({ label, color: COLOR[kind], icon, items: pick(test) });
      donut(document.getElementById('d-status'), Object.entries(STATUS).map(([k, v]) =>
        ({ label: v.label, color: v.color, icon: v.icon, items: pick(s => statusOf(s) === k) })), 'detector');
      donut(document.getElementById('d-data'), [
        part('Min. 95%', 'good', '●', s => full(s) >= 95),
        part('80 - 95%', 'warn', '▲', s => full(s) >= 80 && full(s) < 95),
        part('Di bawah 80%', 'bad', '■', s => full(s) < 80)], 'detector');
      donut(document.getElementById('d-batt'), [
        part('Normal', 'good', '●', s => s.battery != null && !lowBattery(s)),
        part('Rendah', 'warn', '▲', lowBattery),
        part('Tidak tersedia', 'none', '○', s => s.battery == null)], 'detector');
    }],

    peta: ['Peta Monitoring', param => { mapPage(param); }],

    terkini: ['Data Terkini', () => {
      view.innerHTML = `<p class="muted">Data terakhir yang tersedia saat sinkronisasi ${fmtTime(D.syncTime)}. Bukan real-time.</p>
        <div class="filters"><input id="q" placeholder="Cari ID atau nama"><select id="fr">${regionOptions('')}</select>
        <select id="so">${options([['id', 'Urut ID'], ['dose', 'Dosis tertinggi'], ['time', 'Data terlama']], 'id')}</select></div>
        <section id="out"></section>`;
      const q = document.getElementById('q'), fr = document.getElementById('fr'), so = document.getElementById('so');
      let page = 0;
      const apply = () => {
        const list = D.stations.filter(s => (!fr.value || s.region === fr.value) &&
          (s.id + ' ' + s.name).toLowerCase().includes(q.value.toLowerCase()));
        if (so.value === 'dose') list.sort((a, b) => last(b)[1] - last(a)[1]);
        if (so.value === 'time') list.sort((a, b) => last(a)[0] - last(b)[0]);
        const total = Math.max(1, Math.ceil(list.length / 10));
        page = Math.min(page, total - 1);
        document.getElementById('out').innerHTML = table(
          ['ID', 'Stasiun', 'Wilayah', `Laju dosis (${D.unit})`, 'Waktu pengukuran', 'Komunikasi'],
          list.slice(page * 10, page * 10 + 10).map(s => [`<a href="#data/${s.id}">${s.id}</a>`, s.name, s.region,
            num(last(s)[1]), fmtTime(last(s)[0]), badge(statusOf(s))])) +
          `<div class="pager"><button id="prev" ${page === 0 ? 'disabled' : ''}>Sebelumnya</button>
           <span>Halaman ${page + 1} dari ${total}</span>
           <button id="next" ${page >= total - 1 ? 'disabled' : ''}>Berikutnya</button></div>`;
        document.getElementById('prev').onclick = () => { page--; apply(); };
        document.getElementById('next').onclick = () => { page++; apply(); };
      };
      q.oninput = fr.onchange = so.onchange = () => { page = 0; apply(); };
      apply();
    }],

    data: ['Data Pengukuran', param => {
      // gabungan Histori Pengukuran dan Analitik: satu saringan untuk semua bagian
      const picked = D.stations.find(s => s.id === param);
      view.innerHTML = `<div class="filters">
        <select id="fr" aria-label="Wilayah">${regionOptions(picked ? picked.region : '')}</select>
        <select id="st" aria-label="Stasiun"></select>
        <select id="pe" aria-label="Periode">${options([['24', '24 jam'], ['168', '7 hari'], ['720', '30 hari']], '168')}</select>
        <button type="button" id="csv">Unduh CSV</button></div>
        <div class="tiles" id="stats"></div>
        <section><h2 id="trendTitle"></h2><div id="chart"></div></section>
        <section><h2>Distribusi nilai (jumlah data)</h2><div id="hist"></div></section>
        <section><h2>Anomali statistik</h2><p class="muted">Nilai di atas rata-rata + 3 simpangan baku (dihitung dari 30 hari data) pada detector yang sama.
          Ini penanda statistik, <b>bukan</b> pernyataan kejadian kedaruratan radiologi.</p><div id="anom"></div></section>
        <section><h2 id="rowsTitle"></h2><div id="rows"></div></section>`;
      const fr = document.getElementById('fr'), st = document.getElementById('st'), pe = document.getElementById('pe');
      const inRegion = () => D.stations.filter(s => !fr.value || s.region === fr.value);
      const fillStations = selected => {
        st.innerHTML = options([['', fr.value ? 'Semua stasiun di wilayah ini' : 'Semua stasiun'],
          ...inRegion().map(s => [s.id, `${s.id} - ${s.name}`])], selected);
      };
      const hourly = list => {
        const hours = new Map();
        list.forEach(s => within(s, 24).forEach(([t, v]) => { if (!hours.has(t)) hours.set(t, []); hours.get(t).push(v); }));
        return [...hours].sort((x, y) => x[0] - y[0]).map(([t, v]) => [t, mean(v)]);
      };
      let rows = [], csvName = '';
      const apply = () => {
        const one = D.stations.find(s => s.id === st.value);
        const list = one ? [one] : inRegion();
        const period = +pe.value;
        const v = list.flatMap(s => values(within(s, period)));
        const low = v.reduce((m, x) => Math.min(m, x), Infinity), high = v.reduce((m, x) => Math.max(m, x), -Infinity);
        document.getElementById('stats').innerHTML = tile('Minimum', num(v.length ? low : NaN), D.unit) +
          tile('Rata-rata', num(mean(v)), D.unit) + tile('Maksimum', num(v.length ? high : NaN), D.unit) +
          tile('Simpangan baku', num(std(v), 2), D.unit) +
          tile('Jumlah data', v.length, `dari ${period * list.length} yang diharapkan`);

        document.getElementById('trendTitle').textContent = one ? `Tren laju dosis ${one.id} (${D.unit})`
          : `Rata-rata ${period === 24 ? 'per jam' : 'harian, hari penuh'}, ${list.length} stasiun (${D.unit})`;
        lineChart(document.getElementById('chart'), one ? within(one, period) : period === 24 ? hourly(list) : dailyAverage(list, period), 'Tren laju dosis', D.unit, 1,
          one ? p => { location.hash = `spektrum/${one.id}/${p[0]}`; } : null);
        histogram(document.getElementById('hist'), v);

        const found = anomalies(list).filter(x => x.p[0] > D.syncTime - period * HOUR);
        document.getElementById('anom').innerHTML = table(['Detector', 'Waktu', 'Nilai', 'Rata-rata detector', 'Batas statistik'],
          found.slice(0, 15).map(x => [x.s.id, fmtTime(x.p[0]), num(x.p[1]), num(x.m), num(x.limit)])) +
          `<p class="muted">${found.length} temuan pada periode ini, ditampilkan maksimal 15.</p>`;

        if (one) {
          document.getElementById('rowsTitle').textContent = '20 data terakhir (klik waktu untuk spektrum)';
          document.getElementById('rows').innerHTML = table(['Waktu pengukuran', `Laju dosis (${D.unit})`],
            within(one, period).slice(-20).reverse().map(p => [`<a href="#spektrum/${one.id}/${p[0]}">${fmtTime(p[0])}</a>`, num(p[1])]));
        } else {
          document.getElementById('rowsTitle').textContent = 'Ringkasan per stasiun';
          document.getElementById('rows').innerHTML = table(['Stasiun', 'Wilayah', 'Min', 'Rata-rata', 'Maks', 'Jumlah data'],
            list.map(s => {
              const x = values(within(s, period));
              return [`<a href="#data/${s.id}">${s.id}</a>`, s.region, num(x.length ? Math.min(...x) : NaN), num(mean(x)),
                num(x.length ? Math.max(...x) : NaN), x.length];
            }));
        }
        csvName = 'data_' + (one ? one.id : fr.value || 'semua') + '_' + period + 'jam';
        rows = [['Stasiun', 'Waktu (WIB)', 'Laju dosis (nSv/h)'],
          ...list.flatMap(s => within(s, period).map(p => [s.id, fmtTime(p[0]), num(p[1])]))];
      };
      fr.onchange = () => { fillStations(''); apply(); };
      st.onchange = pe.onchange = apply;
      document.getElementById('csv').onclick = () => downloadCsv(csvName, rows);
      fillStations(picked ? picked.id : '');
      apply();
    }],

    status: ['Status Detector', param => {
      const s = D.stations.find(v => v.id === param);
      if (s) stationDetail(s); else stationTable();
    }],

    laporan: ['Laporan', () => {
      view.innerHTML = `<div class="filters noprint"><select id="fr">${regionOptions('')}</select>
        <select id="pe">${options([['24', '24 jam'], ['168', '7 hari'], ['720', '30 hari']], '720')}</select>
        <button id="csv">Unduh CSV</button><button id="pdf">Cetak / simpan PDF</button></div>
        <section><h2>Rekapitulasi monitoring (DATA SIMULASI)</h2><p id="period" class="muted"></p><div id="out"></div></section>`;
      const fr = document.getElementById('fr'), pe = document.getElementById('pe');
      const head = ['ID', 'Wilayah', 'Min', 'Rata-rata', 'Maks', 'Kelengkapan (%)'];
      let rows = [];
      const apply = () => {
        rows = D.stations.filter(s => !fr.value || s.region === fr.value).map(s => {
          const v = values(within(s, +pe.value));
          return [s.id, s.region, num(v.length ? Math.min(...v) : NaN), num(mean(v)),
            num(v.length ? Math.max(...v) : NaN), num(completeness(s, +pe.value), 1)];
        });
        document.getElementById('period').textContent =
          `Periode ${fmtTime(D.syncTime - pe.value * HOUR)} s.d. ${fmtTime(D.syncTime)}. Satuan ${D.unit}.`;
        document.getElementById('out').innerHTML = table(head, rows);
      };
      fr.onchange = pe.onchange = apply;
      document.getElementById('csv').onclick = () => downloadCsv('rekap', [head, ...rows]);
      document.getElementById('pdf').onclick = () => window.print();
      apply();
    }],

    admin: ['Administrasi', () => {
      view.innerHTML = `<p class="muted">Contoh tampilan saja. Login dan hak akses baru dibuat di Phase 11.</p>
        <section><h2>Pengguna (rekaan)</h2>${table(['Nama pengguna', 'Peran', 'Status'], D.users)}</section>
        <section><h2>Audit aktivitas (rekaan)</h2>${table(['Waktu', 'Pengguna', 'Aktivitas'],
          D.audit.map(a => [fmtTime(a[0]), a[1], a[2]]))}</section>`;
    }]
  };

  // ---------- halaman tambahan ----------
  pages.pengaturan = ['Pengaturan', () => {
    view.innerHTML = `<section><h2>Pengaturan (belum berfungsi)</h2>
      <p class="muted">Satuan dosis, batas waktu status komunikasi, kategori warna, dan suara peringatan
      akan diatur di sini setelah disepakati. Satuan sementara: ${D.unit}.</p></section>`;
  }];
  pages.log = ['Log Sistem', () => {
    view.innerHTML = `<section><h2>Log sinkronisasi (rekaan)</h2>${table(['Waktu', 'Proses', 'Hasil'],
      [0, 1, 2, 3, 4].map(i => [fmtTime(D.syncTime - i * HOUR), 'Sinkronisasi data', 'Berhasil']))}</section>`;
  }];
  // ---------- menu navigasi ----------
  const icon = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    home: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    gauge: '<path d="M4 18a9 9 0 1 1 16 0zM12 14l4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    signal: '<path d="M5 12a7 7 0 0 1 7 7M5 5a14 14 0 0 1 14 14M5.5 18.5h.01"/>',
    chart: '<path d="M4 4v16h16M8 16v-5M13 16V8M18 16v-3"/>',
    doc: '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>',
    wrench: '<path d="M14.5 6a4.5 4.500 0 0 0-1 5L4 20.500 6 22l9-9.500a4.500 4.500 0 0 0 5.500-6l-3 3-3-1-1-3 3-3a4.500 4.500 0 0 0-2 3.500z" transform="translate(0 -1)"/>',
    gear: '<path d="M19.1 9.8L21.8 10.3L21.8 13.7L19.1 14.2L18.5 15.5L20.2 17.7L17.7 20.2L15.5 18.5L14.2 19.1L13.7 21.8L10.3 21.8L9.8 19.1L8.5 18.5L6.3 20.2L3.8 17.7L5.5 15.5L4.9 14.2L2.2 13.7L2.2 10.3L4.9 9.8L5.5 8.5L3.8 6.3L6.3 3.8L8.5 5.5L9.8 4.9L10.3 2.2L13.7 2.2L14.2 4.9L15.5 5.5L17.7 3.8L20.2 6.3L18.5 8.5z"/><circle cx="12" cy="12" r="3.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    out: '<path d="M10 4H4v16h6M9 12h11M16 8l4 4-4 4"/>',
    soundOn: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
    soundOff: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 17h.01"/>',
    import: '<path d="M12 3v12M7 10l5 5 5-5M4 17v4h16v-4"/>'
  };
  const problems = D.stations.filter(s => statusOf(s) !== 'ok');
  const MENU = [
    ['ringkasan', 'Ringkasan', 'home'],
    ['status', 'Status Detector', 'gauge', `<span class="pill red" title="Detector dengan masalah komunikasi">${problems.length}</span>`],
    ['data', 'Data Pengukuran', 'chart', '<span class="pill blue" title="Rentang data">30 hr</span>'],
    ['peta', 'Peta Monitoring', 'globe'],
    ['impor', 'Impor', 'import', '', [['impor-irix', 'Impor IRIX'], ['impor-kml', 'Impor KML']]],
    ['terkini', 'Data Terkini', 'signal'],
    ['laporan', 'Laporan', 'doc'],
    ['pengaturan', 'Pengaturan', 'wrench'],
    ['log', 'Log Sistem', 'clock'],
    ['admin', 'Administrasi', 'gear'],
    ['keluar', 'Logout <b id="who"></b>', 'out']
  ];
  const nav = document.getElementById('nav');
  nav.innerHTML = MENU.map(([k, label, i, extra = '', sub]) => !sub
    ? `<a href="#${k}" data-k="${k}">${icon(ICONS[i])}<span>${label}</span>${extra}</a>`
    : `<button type="button" class="navgroup" aria-expanded="false" aria-controls="sub-${k}">${icon(ICONS[i])}<span>${label}</span><b class="caret">▸</b></button>
      <div class="sub" id="sub-${k}" hidden>${sub.map(([c, text]) => `<a href="#${c}" data-k="${c}"><span>${text}</span></a>`).join('')}</div>`).join('');
  const openGroup = (button, on) => {
    button.setAttribute('aria-expanded', String(on));
    button.nextElementSibling.hidden = !on;
  };
  nav.querySelectorAll('.navgroup').forEach(b => { b.onclick = () => openGroup(b, b.getAttribute('aria-expanded') !== 'true'); });

  const foot = document.getElementById('foot');
  foot.innerHTML = `<strong>0.2 @simulasi</strong>
    <button id="sound" type="button"></button>
    ${problems.length ? `<a href="#status">${icon(ICONS.alert)}${problems.map(s =>
      `<div>${s.id} ${STATUS[statusOf(s)].label}</div>`).join('')}</a>` : ''}`;
  // Tombol suara: hanya tampilan, belum ada bunyi peringatan
  let muted = false;
  const sound = document.getElementById('sound');
  const drawSound = () => {
    sound.innerHTML = icon(ICONS[muted ? 'soundOff' : 'soundOn']);
    sound.title = (muted ? 'Suara mati' : 'Suara aktif') + ' (belum ada bunyi di prototipe)';
    sound.setAttribute('aria-label', sound.title);
  };
  sound.onclick = () => { muted = !muted; drawSound(); };
  drawSound();

  // ---------- sesi simulasi (BUKAN keamanan; login asli dibuat di Phase 11) ----------
  // Hanya nama pengguna yang disimpan di tab ini. Password tidak pernah disimpan.
  const store = (area, key, value) => {
    try {
      const s = window[area];
      if (value === undefined) return s.getItem(key);
      if (value === null) s.removeItem(key); else s.setItem(key, value);
    } catch (e) { return null; }
  };
  const $ = id => document.getElementById(id);
  let user = store('sessionStorage', 'rdmsUser');

  function showScreen() {
    $('login').hidden = !!user;
    $('app').hidden = !user;
    if (user) { $('who').textContent = user; route(); }
    else { if (map) { map.remove(); map = null; } hideTip(); $('pass').value = ''; $('user').focus(); }
  }

  // dialog konfirmasi sebelum logout
  let lastHash = '#ringkasan';
  function confirmLogout() {
    const trigger = document.querySelector('a[href="#keluar"], [data-key="keluar"]');
    const dlg = openModal('Konfirmasi logout', trigger);
    const root = dlg.body.closest('.modal');
    root.classList.add('cmodal');
    dlg.body.closest('.dialog').classList.add('confirm');
    dlg.body.innerHTML = `<p class="confirmtext">Anda yakin ingin logout?</p>
      <p class="muted">Anda perlu login lagi untuk membuka aplikasi.</p>
      <div class="actions confirmact"><button type="button" id="lgno">Batal</button><button type="button" id="lgyes" class="danger">Ya, logout</button></div>`;
    dlg.body.querySelector('#lgno').onclick = () => dlg.close();
    dlg.body.querySelector('#lgyes').onclick = () => { dlg.close(false); logout(); };
    dlg.body.querySelector('#lgno').focus();
  }

  function logout() {
    user = null;
    store('sessionStorage', 'rdmsUser', null);
    history.replaceState(null, '', location.pathname + location.search);
    $('user').value = '';
    $('msg').textContent = 'Anda sudah logout.';
    showScreen();
  }

  $('form').onsubmit = e => {
    e.preventDefault();
    const name = $('user').value.trim();
    if (!name || !$('pass').value) { $('msg').textContent = 'Isi username dan password.'; return; }
    user = name;
    store('sessionStorage', 'rdmsUser', name);
    $('pass').value = '';
    $('pass').type = 'password';
    drawEye();
    $('msg').textContent = '';
    showScreen();
  };

  const drawEye = () => {
    const hiddenText = $('pass').type === 'password';
    $('eye').innerHTML = icon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' +
      (hiddenText ? '<path d="M4 3l16 18"/>' : ''));
    $('eye').querySelector('svg').style.cssText = 'width:24px;height:24px';
    $('eye').setAttribute('aria-label', hiddenText ? 'Tampilkan password' : 'Sembunyikan password');
  };
  $('eye').onclick = () => { $('pass').type = $('pass').type === 'password' ? 'text' : 'password'; drawEye(); };
  drawEye();

  // ---------- sembunyikan / tampilkan navigasi ----------
  let navHidden = store('localStorage', 'rdmsNavHidden') === '1';
  function drawNav() {
    $('app').classList.toggle('nonav', navHidden);
    $('toggle').innerHTML = icon('<path d="M4 6h16M4 12h16M4 18h16"/>');
    $('toggle').title = navHidden ? 'Tampilkan navigasi' : 'Sembunyikan navigasi';
    $('toggle').setAttribute('aria-label', $('toggle').title);
    $('toggle').setAttribute('aria-expanded', String(!navHidden));
    if (map) map.invalidateSize();
  }
  $('toggle').onclick = () => {
    navHidden = !navHidden;
    store('localStorage', 'rdmsNavHidden', navHidden ? '1' : '0');
    drawNav();
  };
  drawNav();

  function route() {
    if (!user) return;
    const [key, param, param2] = location.hash.slice(1).split('/');
    if (key === 'keluar') {
      // kembalikan alamat ke halaman sebelumnya, lalu minta konfirmasi
      history.replaceState(null, '', location.pathname + location.search + (lastHash || '#ringkasan'));
      confirmLogout();
      return;
    }
    lastHash = location.hash || '#ringkasan';
    // alamat lama tetap berfungsi
    if (key === 'histori' || key === 'analitik') { location.replace(param ? '#data/' + param : '#data'); return; }
    const k = pages[key] ? key : 'ringkasan';
    if (map) { map.remove(); map = null; }
    closeModal(false);
    hideTip();
    document.getElementById('title').textContent = pages[k][0];
    nav.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.k === (k === 'spektrum' ? 'data' : k)));
    nav.querySelectorAll('.navgroup').forEach(b => {
      const inside = !!b.nextElementSibling.querySelector(`[data-k="${k}"]`);
      b.classList.toggle('has', inside);
      if (inside) openGroup(b, true);
    });
    view.dataset.page = k;
    document.body.classList.remove('mapfull');
    pages[k][1](param, param2);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  showScreen();
})();

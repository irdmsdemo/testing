// Halaman Impor IRIX dan Impor KML (backpack). Data impor disimpan di browser ini saja.
window.RDMS_IMPOR = function (app) {
  const { view, esc, num, mean, options, tile, table, fmtTime, lineChart, showTip, hideTip, BASES } = app;
  const READ = window.RDMS_BACA;
  const KEY = 'rdmsImpor';
  const MAX_FILE = 10 * 1024 * 1024;
  const $ = id => document.getElementById(id);

  let data = null;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.irix) || !Array.isArray(data.tracks)) data = { irix: [], tracks: [], next: 1 };

  const banner = () => {
    const el = document.querySelector('.sim');
    if (el) el.textContent = data.irix.length || data.tracks.length
      ? 'DATA SIMULASI bawaan prototipe adalah rekaan. Data bertanda IMPOR berasal dari file Anda dan belum divalidasi.'
      : 'DATA SIMULASI — angka pengukuran, status, dan pengguna adalah rekaan (AT-01 dan AT-02 hanya label stasiun). Bukan data operasional.';
  };
  const save = () => {
    banner();
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  };
  const NOT_SAVED = 'Data terlalu besar untuk disimpan di browser; akan hilang bila halaman dimuat ulang.';
  let notice = '';

  const readFile = file => file.size > MAX_FILE
    ? Promise.reject(new Error('File lebih dari 10 MB.')) : file.text();
  const sample = name => fetch('contoh/' + name).then(r => {
    if (!r.ok) throw new Error();
    return r.text();
  }).catch(() => { throw new Error('File contoh tidak bisa dimuat. Buka prototipe lewat http://localhost:8082.'); });

  const csv = (name, rows) => {
    const I = window.I18N, en = !!I && I.lang === 'en', tt = v => I ? I.t(String(v)) : String(v);
    // cegah teks dari file dianggap rumus oleh Excel
    const cell = c => {
      const t = tt(c), safe = /^[=+\-@\t\r]/.test(t) && !/^-?\d+([.,]\d+)?$/.test(t) ? "'" + t : t;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const text = '\uFEFF' + tt('DATA IMPOR - BELUM DIVALIDASI') + '\n' + rows.map(r => r.map(cell).join(en ? ',' : ';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
    a.download = (en ? 'IMPORT_' : 'IMPOR_') + name.replace(/[^\w.-]+/g, '_') + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  // hapus dengan dua klik
  const confirmClick = (button, label, action) => {
    button.onclick = () => {
      if (!button.dataset.sure) {
        button.dataset.sure = '1';
        button.textContent = 'Klik lagi untuk menghapus';
        setTimeout(() => { delete button.dataset.sure; button.textContent = label; }, 4000);
        return;
      }
      action();
    };
  };
  const when = t => t == null ? '-' : fmtTime(t);
  const minMax = list => list.reduce((a, v) => [Math.min(a[0], v), Math.max(a[1], v)], [Infinity, -Infinity]);

  // =================== IRIX ===================
  const lastPoint = s => s.points[s.points.length - 1];
  // bentuk stasiun untuk Peta Monitoring
  const mapStations = () => data.irix.filter(s => s.lat != null).map(s => ({
    id: s.id, name: s.name, region: 'Impor IRIX', lat: s.lat, lon: s.lon, history: s.points, imported: true
  }));

  function addStations(found) {
    let added = 0, points = 0, double = 0;
    found.forEach(s => {
      let target = data.irix.find(v => v.key === s.key);
      if (!target) {
        let code = /^[A-Za-z0-9][A-Za-z0-9._-]{1,23}$/.test(s.code || '') ? s.code : 'IMP-' + String(data.next++).padStart(2, '0');
        if (data.irix.some(v => v.id === code) || ['AT-01', 'AT-02'].includes(code)) code += '-' + (data.next++);
        target = Object.assign({}, s, { id: code, points: [] });
        data.irix.push(target);
        added++;
      }
      const times = new Set(target.points.map(p => p[0]));
      s.points.forEach(p => {
        if (times.has(p[0])) { double++; return; }
        times.add(p[0]);
        target.points.push(p);
        points++;
      });
      target.points.sort((a, b) => a[0] - b[0]);
    });
    return `${added} stasiun baru, ${points} pengukuran ditambahkan` +
      (double ? `, ${double} dilewati karena waktunya sudah ada.` : '.');
  }

  const groupBy = (points, size) => {
    if (!size) return points;
    const groups = new Map();
    points.forEach(([t, v]) => {
      const k = Math.floor((t + 7 * 3600e3) / size) * size - 7 * 3600e3; // batas jam/hari WIB
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(v);
    });
    return [...groups].map(([t, v]) => [t, +mean(v).toFixed(2)]);
  };
  const irixView = { size: '0' };

  function irixPage(param) {
    const current = data.irix.find(s => s.id === param) || data.irix[0];
    view.innerHTML = `
      <section class="impcard">
        <div class="sthead"><h2>Impor file IRIX</h2><span class="simtag imp">DIPROSES DI BROWSER</span></div>
        <p class="muted">Untuk data laju dosis stasiun merk lain dalam format IRIX (XML, standar IAEA). File tidak dikirim ke server.</p>
        <div class="filters">
          <label class="filebtn">Pilih file IRIX<input type="file" id="ifile" accept=".xml,.irix,text/xml,application/xml" multiple></label>
          <button type="button" id="isample">Pakai contoh (simulasi)</button></div>
        <div id="ipreview" aria-live="polite">${notice ? `<p class="done">${esc(notice)}</p>` : ''}</div>
      </section>
      <section class="impcard">
        <div class="sthead"><h2>Stasiun hasil impor</h2><span>${data.irix.length} stasiun</span>
          ${data.irix.length ? '<button type="button" id="iclear">Hapus semua</button>' : ''}</div>
        ${data.irix.length ? table(['Kode', 'Nama stasiun', 'Koordinat', 'Jumlah data', 'Data terakhir', 'Nilai terakhir (nSv/h)', ''],
          data.irix.map(s => [`<a href="#impor-irix/${s.id}">${s.id}</a>`, esc(s.name),
            s.lat == null ? 'tidak ada' : `${num(s.lat, 4)}; ${num(s.lon, 4)}`, s.points.length, when(lastPoint(s)[0]),
            num(lastPoint(s)[1]), `<a href="#impor-irix/${s.id}">Tren</a>`]))
          : '<p class="muted">Belum ada data impor. Pilih file IRIX atau pakai contoh simulasi.</p>'}
        ${mapStations().length ? '<p><a class="golink" href="#peta">Lihat di Peta Monitoring &rarr;</a> <span class="muted">Penanda berbentuk kotak.</span></p>' : ''}
      </section>
      ${current ? `<section class="impcard" id="itrend">
        <div class="sthead"><h2>Analisa tren</h2><span class="simtag imp">DATA IMPOR</span></div>
        <div class="filters">
          <select id="ist" aria-label="Stasiun">${options(data.irix.map(s => [s.id, esc(`${s.id} - ${s.name}`)]), current.id)}</select>
          <select id="isize" aria-label="Interval">${options([['0', 'Data asli'], ['3600000', 'Rata-rata per jam'], ['86400000', 'Rata-rata harian']], irixView.size)}</select>
          <button type="button" id="icsv">Unduh CSV</button>
          <button type="button" id="idel">Hapus stasiun</button></div>
        <div class="tiles" id="itiles"></div>
        <div id="ichart"></div>
        <p class="muted">${current.type ? 'Jenis laju dosis pada file: ' + esc(current.type) + '. ' : ''}Nilai dikonversi ke nSv/h. Statistik ini bukan penilaian keselamatan radiasi.</p>
      </section>` : ''}`;
    notice = '';

    const finish = results => {
      const found = [], notes = [], errors = [];
      results.forEach(r => {
        if (r.error) { errors.push(`${r.name}: ${r.error}`); return; }
        found.push(...r.parsed.stations);
        Object.entries(r.parsed.warnings).forEach(([k, n]) => notes.push(`${r.name}: ${k} - ${n}`));
      });
      const box = $('ipreview');
      if (!box) return;
      box.innerHTML = `${errors.map(e => `<p class="error">${esc(e)}</p>`).join('')}
        ${notes.map(n => `<p class="warnline">${esc(n)}</p>`).join('')}
        ${found.length ? `<h3>Pratinjau (belum disimpan)</h3>
          ${table(['Nama stasiun', 'Koordinat', 'Jumlah data', 'Dari', 'Sampai'], found.map(s => [esc(s.name),
            s.lat == null ? 'tidak ada' : `${num(s.lat, 4)}; ${num(s.lon, 4)}`, s.points.length, when(s.points[0][0]), when(lastPoint(s)[0])]))}
          <div class="actions"><button type="button" class="primary" id="isave">Simpan hasil impor</button>
            <button type="button" id="icancel">Batal</button></div>` : ''}`;
      if (!found.length) return;
      $('isave').onclick = () => {
        notice = addStations(found);
        if (!save()) notice += ' ' + NOT_SAVED;
        app.rerender();
      };
      $('icancel').onclick = () => { box.innerHTML = ''; };
    };
    const parse = (name, textPromise) => textPromise
      .then(text => ({ name, parsed: READ.parseIrix(text) }))
      .catch(e => ({ name, error: e.message }));
    $('ifile').onchange = e => {
      const files = [...e.target.files];
      Promise.all(files.map(f => parse(f.name, readFile(f)))).then(finish);
      e.target.value = '';
    };
    $('isample').onclick = () => parse('contoh-irix-simulasi.xml', sample('contoh-irix-simulasi.xml')).then(r => finish([r]));

    if (!current) return;
    confirmClick($('iclear'), 'Hapus semua', () => { data.irix = []; save(); location.hash = 'impor-irix'; app.rerender(); });
    const draw = () => {
      const points = groupBy(current.points, +irixView.size);
      const vs = current.points.map(p => p[1]);
      const [low, high] = minMax(vs);
      $('itiles').innerHTML = tile('Rata-rata', num(mean(vs)), 'nSv/h') + tile('Minimum', num(low), 'nSv/h') +
        tile('Maksimum', num(high), 'nSv/h') + tile('Jumlah data', vs.length, `${when(current.points[0][0])} s.d. ${when(lastPoint(current)[0])}`);
      lineChart($('ichart'), points, 'Tren laju dosis ' + esc(current.id), 'nSv/h');
    };
    draw();
    $('ist').onchange = e => { location.hash = 'impor-irix/' + e.target.value; };
    $('isize').onchange = e => { irixView.size = e.target.value; draw(); };
    $('icsv').onclick = () => csv(`${current.id}_${current.name}`,
      [['Waktu (WIB)', 'Laju dosis (nSv/h)'], ...groupBy(current.points, +irixView.size).map(([t, v]) => [fmtTime(t), num(v, 2)])]);
    confirmClick($('idel'), 'Hapus stasiun', () => {
      data.irix = data.irix.filter(s => s !== current);
      save();
      if (location.hash === '#impor-irix') app.rerender(); else location.hash = 'impor-irix';
    });
    if (param) $('itrend').scrollIntoView({ block: 'start' });
  }

  // =================== KML (backpack) ===================
  // Kelas warna mengikuti legenda pada contoh pengguna. Skala tampilan, BUKAN ambang keselamatan.
  const SURVEY = [15, 20, 25, 30, 40];
  const COLORS = ['#4a90d9', '#2fa866', '#a8b02a', '#d58a3a', '#cc4b4b', '#b93bbd'];
  const NODATA = '#9aa2ad';
  const trackView = { scale: 'survey', base: 'osm' };
  const classesFor = points => {
    let limits = SURVEY;
    if (trackView.scale === 'auto') {
      const vs = points.map(p => p[3]).filter(v => v != null);
      const [low, high] = vs.length ? minMax(vs) : [0, 0];
      if (high > low) limits = [1, 2, 3, 4, 5].map(i => +(low + (high - low) * i / 6).toFixed(1));
    }
    return [...limits, Infinity].map((max, i) => ({ max, color: COLORS[i],
      label: i === 0 ? `≤ ${num(max, max % 1 ? 1 : 0)}`
        : max === Infinity ? `> ${num(limits[i - 1], limits[i - 1] % 1 ? 1 : 0)}`
        : `> ${num(limits[i - 1], limits[i - 1] % 1 ? 1 : 0)} - ${num(max, max % 1 ? 1 : 0)}` }));
  };
  const clock = t => {
    if (t == null) return '-';
    const d = new Date(t + 7 * 3600e3), p = n => String(n).padStart(2, '0');
    return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
  };
  const distance = points => points.reduce((sum, p, i) => {
    if (!i) return 0;
    const q = points[i - 1], r = Math.PI / 180;
    const a = Math.sin((p[1] - q[1]) * r / 2) ** 2 + Math.cos(p[1] * r) * Math.cos(q[1] * r) * Math.sin((p[2] - q[2]) * r / 2) ** 2;
    return sum + 12742000 * Math.asin(Math.min(1, Math.sqrt(a)));
  }, 0);
  const pointValue = p => p[3] == null ? 'tidak ada data' : num(p[3]) + ' nSv/h';
  const pointInfo = (p, i) => `<b>${pointValue(p)}</b><br>Titik ${i + 1}${p[0] == null ? '' : ' &middot; ' + clock(p[0]) + ' WIB'}<br>
    ${num(p[1], 5)}; ${num(p[2], 5)}`;

  // grafik nilai sepanjang track; sumbu X = waktu bila ada, bila tidak nomor titik
  function trackChart(el, points, onPick) {
    const known = points.filter(p => p[3] != null);
    if (!known.length) { el.innerHTML = '<p class="muted">Tidak ada nilai dosis pada track ini.</p>'; return () => {}; }
    const timed = points.every(p => p[0] != null) && points[points.length - 1][0] > points[0][0];
    const xs = points.map((p, i) => timed ? p[0] : i);
    const W = Math.max(el.clientWidth, 280), H = 210, L = 50, R = 12, T = 10, B = 26;
    let [low, high] = minMax(known.map(p => p[3]));
    const space = (high - low || high || 1) * 0.1;
    low = Math.max(0, low - space);
    high += space;
    const x0 = xs[0], x1 = xs[xs.length - 1];
    const x = v => L + (W - L - R) * (v - x0) / (x1 - x0 || 1);
    const y = v => T + (H - T - B) * (1 - (v - low) / (high - low || 1));
    let grid = '';
    for (let i = 0; i <= 3; i++) {
      const v = low + (high - low) * i / 3;
      grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`;
    }
    const ticks = [0, 0.5, 1].map((k, i) => {
      const v = x0 + (x1 - x0) * k;
      return `<text x="${x(v)}" y="${H - 8}" text-anchor="${['start', 'middle', 'end'][i]}">${timed ? clock(v) : 'titik ' + (Math.round(v) + 1)}</text>`;
    }).join('');
    let path = '', open = false;
    points.forEach((p, i) => {
      if (p[3] == null) { open = false; return; }
      path += `${open ? 'L' : 'M'}${x(xs[i]).toFixed(1)},${y(p[3]).toFixed(1)}`;
      open = true;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik laju dosis sepanjang track">${grid}${ticks}
      <path d="${path}" class="line"/><line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
      <circle class="dot" r="4" visibility="hidden"/></svg>`;
    const svg = el.firstChild, cross = svg.querySelector('.cross'), dot = svg.querySelector('.dot');
    const mark = i => {
      cross.setAttribute('x1', x(xs[i])); cross.setAttribute('x2', x(xs[i])); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', x(xs[i]));
      if (points[i][3] != null) dot.setAttribute('cy', y(points[i][3]));
      dot.setAttribute('visibility', points[i][3] == null ? 'hidden' : 'visible');
    };
    const nearest = e => {
      const box = svg.getBoundingClientRect(), px = (e.clientX - box.left) * W / box.width;
      let best = 0;
      xs.forEach((v, i) => { if (Math.abs(x(v) - px) < Math.abs(x(xs[best]) - px)) best = i; });
      return best;
    };
    svg.onmousemove = e => { const i = nearest(e); mark(i); onPick(i); showTip(e, pointInfo(points[i], i)); };
    svg.onmouseleave = hideTip;
    svg.onclick = e => { const i = nearest(e); mark(i); onPick(i); };
    return mark;
  }

  // peta track; mengembalikan fungsi untuk menyorot satu titik
  function trackMap(el, points, classes, onPick) {
    const color = p => p[3] == null ? NODATA : classes.find(c => p[3] <= c.max).color;
    const first = points[0], end = points[points.length - 1];
    if (!window.L) {
      const [la0, la1] = minMax(points.map(p => p[1])), [lo0, lo1] = minMax(points.map(p => p[2]));
      const k = Math.min(900 / (lo1 - lo0 || 0.001), 380 / (la1 - la0 || 0.001));
      const x = lon => 500 + (lon - (lo0 + lo1) / 2) * k, y = lat => 220 - (lat - (la0 + la1) / 2) * k;
      const pin = (p, label) => `<g class="pin"><path d="M${x(p[2])},${y(p[1])}l-9,-22a10,10 0 1 1 18,0z"/><text x="${x(p[2])}" y="${y(p[1]) - 36}" text-anchor="middle">${label}</text></g>`;
      el.innerHTML = `<svg viewBox="0 0 1000 440" class="plot track">${points.map((p, i) =>
        `<circle cx="${x(p[2]).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="5" fill="${color(p)}" data-i="${i}"/>`).join('')}
        ${pin(first, 'Mulai')}${pin(end, 'Selesai')}<circle class="pick" r="10" visibility="hidden"/>
        <text x="10" y="430">Peta dasar tidak dapat dimuat (perlu internet). Bentuk track saja.</text></svg>`;
      const svg = el.firstChild, pick = svg.querySelector('.pick');
      svg.onmousemove = e => {
        const i = e.target.dataset.i;
        if (i == null) { hideTip(); return; }
        showTip(e, pointInfo(points[i], +i));
      };
      svg.onmouseleave = hideTip;
      svg.onclick = e => { if (e.target.dataset.i != null) onPick(+e.target.dataset.i); };
      return { pick(i) {
        pick.setAttribute('cx', x(points[i][2])); pick.setAttribute('cy', y(points[i][1])); pick.setAttribute('visibility', 'visible');
      }, base() {}, fit() {}, resize() {} };
    }
    el.innerHTML = '';
    const map = L.map(el, { preferCanvas: true, zoomSnap: 0.25 });
    app.setMap(map);
    L.control.scale().addTo(map);
    let tiles = null;
    const base = () => {
      if (tiles) map.removeLayer(tiles);
      const b = BASES[trackView.base];
      tiles = L.tileLayer(b.url, { maxZoom: b.zoom, attribution: b.credit }).addTo(map);
    };
    const fit = () => map.fitBounds(points.map(p => [p[1], p[2]]), { padding: [40, 40], maxZoom: 17 });
    fit();
    base();
    points.forEach((p, i) => L.circleMarker([p[1], p[2]], { radius: 6, weight: 1, color: '#fff', fillColor: color(p), fillOpacity: 0.95 })
      .bindTooltip(pointInfo(p, i)).on('click', () => onPick(i)).addTo(map));
    [[first, 'Mulai'], [end, 'Selesai']].forEach(([p, label]) =>
      L.marker([p[1], p[2]], { icon: L.divIcon({ className: 'trkpin', iconSize: [0, 0], html: `<span>${label}</span>` }), alt: label }).addTo(map));
    let picked = null;
    return {
      pick(i) {
        const at = [points[i][1], points[i][2]];
        if (!picked) picked = L.circleMarker(at, { radius: 11, weight: 3, color: '#10242c', fill: false, interactive: false }).addTo(map);
        else picked.setLatLng(at);
      },
      base, fit, resize: () => map.invalidateSize()
    };
  }

  let pending = null; // hasil baca KML yang belum disimpan

  function kmlPage(param) {
    const current = data.tracks.find(t => t.id === param) || data.tracks[data.tracks.length - 1];
    const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const month = t => {
      const first = t.points.find(p => p[0] != null);
      if (!first) return 'Tanpa waktu';
      const d = new Date(first[0] + 7 * 3600e3);
      return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    };
    // pohon: perangkat > bulan > track
    const tree = Object.create(null);
    data.tracks.forEach(t => (((tree[t.device] ||= Object.create(null))[month(t)] ||= []).push(t)));
    const treeHtml = Object.entries(tree).map(([device, months]) => `<details open><summary class="dev">${esc(device)}</summary>
      ${Object.entries(months).map(([m, list]) => `<details open><summary>${m}</summary>
        ${list.map(t => `<a href="#impor-kml/${t.id}" class="${t === current ? 'on' : ''}">${esc(t.name)}</a>`).join('')}</details>`).join('')}</details>`).join('');

    const classes = current ? classesFor(current.points) : [];
    view.innerHTML = `
      <div class="filters mapbar">
        <div class="filters"><label class="filebtn">+ Impor file KML<input type="file" id="kfile" accept=".kml,application/vnd.google-earth.kml+xml"></label>
          <button type="button" id="ksample">Pakai contoh (simulasi)</button></div>
        <span class="muted">Data survei backpack. File diproses di browser, tidak dikirim ke server.</span></div>
      <div id="kmsg" aria-live="polite">${notice ? `<p class="done">${esc(notice)}</p>` : ''}</div>
      <section class="impcard editor" id="kedit" hidden></section>
      ${!current ? '<section><p class="muted">Belum ada track. Impor file KML dari backpack atau pakai contoh simulasi.</p></section>' : `
      <div class="trk">
        <section class="impcard trk-tree"><div class="sthead"><h2>Track</h2><span>${data.tracks.length}</span></div><div class="tree">${treeHtml}</div></section>
        <section class="mapcard trk-map">
          <div class="sthead"><h2>${esc(current.name)}</h2><span class="simtag imp">DATA IMPOR</span><span id="kcoord" class="coords"></span>
            <span class="tools"><button type="button" id="kfit">Pas-kan track</button><button type="button" id="klist" aria-pressed="false">Daftar titik</button>
              <button type="button" id="full" aria-pressed="false"></button></span></div>
          <div class="mapwrap">
            <div id="kmap" class="map"></div>
            <details class="panel layers"><summary>Layer</summary>
              ${Object.entries(BASES).map(([k, b]) => `<label class="check"><input type="radio" name="kbase" value="${k}" ${trackView.base === k ? 'checked' : ''}> ${b.label}</label>`).join('')}
              <hr><select id="kscale" aria-label="Skala warna">${options([['survey', 'Skala survei tetap'], ['auto', 'Skala sesuai data']], trackView.scale)}</select></details>
            <details class="panel legendbox"><summary>Legenda</summary><b>Laju dosis (nSv/h)</b>
              <span><i style="background:${NODATA}"></i>Tidak ada data</span>
              ${classes.map(c => `<span><i style="background:${c.color}"></i>${c.label}</span>`).join('')}
              <small>Skala tampilan, bukan ambang keselamatan.</small></details>
          </div>
        </section>
        <section class="impcard trk-chart"><div class="sthead"><h2>Grafik laju dosis (nSv/h)</h2></div><div id="kchart"></div></section>
        <section class="impcard trk-info"><div class="sthead"><h2>Informasi track</h2></div><dl id="kinfo"></dl>
          <p class="picked" id="kpicked">Arahkan ke grafik atau klik titik di peta.</p>
          <div class="actions"><button type="button" class="primary" id="kcsv">Unduh CSV</button><button type="button" id="kdel">Hapus track</button></div></section>
      </div>
      <section class="impcard" id="kpoints" hidden></section>`}`;
    notice = '';

    const showEditor = (fileName, parsed) => {
      pending = parsed;
      const box = $('kedit');
      const fields = parsed.fields;
      box.hidden = false;
      box.innerHTML = `<div class="sthead"><h2>Periksa sebelum disimpan</h2><span>${esc(fileName)}</span></div>
        <p class="muted">${parsed.records.length} titik terbaca. Pastikan kolom data dan satuannya benar.</p>
        <div class="formgrid">
          <label>Nama track <input id="kname" maxlength="60"></label>
          <label>Nama perangkat <input id="kdev" maxlength="40"></label>
          <label>Kolom laju dosis <select id="kfield">${options([['', '- pilih kolom -'],
            ...fields.map(f => [esc(f.name), esc(`${f.name} (contoh: ${f.sample}; ${f.count} titik)`)])], esc(parsed.guess))}</select></label>
          <label>Satuan di file <select id="kunit"></select></label></div>
        ${fields.length ? '' : '<p class="error">Tidak ada kolom angka di file ini. Track hanya bisa dilihat jalurnya.</p>'}
        <p id="kerr" class="error" role="alert"></p>
        <div class="actions"><button type="button" class="primary" id="ksave">Simpan track</button><button type="button" id="kcancel">Batal</button></div>`;
      $('kname').value = (parsed.name || fileName.replace(/\.kml$/i, '')).slice(0, 60);
      $('kdev').value = 'Backpack';
      const UNIT_LABELS = [['nsv/h', 'nSv/h'], ['usv/h', 'µSv/h'], ['msv/h', 'mSv/h'], ['sv/h', 'Sv/h']];
      const unitSelect = () => {
        const f = fields.find(v => v.name === $('kfield').value);
        $('kunit').innerHTML = options([['', '- pilih satuan -'], ...UNIT_LABELS], f ? f.unit : '');
        $('kunit').disabled = !!(f && f.unit); // satuan tertulis di file
      };
      unitSelect();
      $('kfield').onchange = unitSelect;
      $('kcancel').onclick = () => { box.hidden = true; box.innerHTML = ''; pending = null; };
      $('ksave').onclick = () => {
        const name = $('kname').value.trim(), field = $('kfield').value, unit = $('kunit').value;
        const error = !name ? 'Isi nama track.' : fields.length && !field ? 'Pilih kolom laju dosis.'
          : field && !unit ? 'Pilih satuan. Jangan menebak: lihat pengaturan alat backpack.' : '';
        $('kerr').textContent = error;
        if (error) return;
        const track = { id: 'trk' + Date.now().toString(36), name, device: $('kdev').value.trim() || 'Backpack',
          file: fileName, field, points: READ.buildTrack(pending, field, unit) };
        data.tracks.push(track);
        pending = null;
        notice = `Track "${name}" disimpan.` + (save() ? '' : ' ' + NOT_SAVED);
        location.hash = 'impor-kml/' + track.id;
      };
      box.scrollIntoView({ block: 'nearest' });
    };
    const load = (name, textPromise) => textPromise.then(text => {
      const parsed = READ.parseKml(text);
      if ($('kedit')) { $('kmsg').innerHTML = ''; showEditor(name, parsed); }
    }).catch(e => { if ($('kmsg')) $('kmsg').innerHTML = `<p class="error">${esc(name + ': ' + e.message)}</p>`; });
    $('kfile').onchange = e => {
      const file = e.target.files[0];
      if (file) load(file.name, readFile(file));
      e.target.value = '';
    };
    $('ksample').onclick = () => load('contoh-backpack-simulasi.kml', sample('contoh-backpack-simulasi.kml'));
    if (!current) return;

    const points = current.points;
    const values = points.map(p => p[3]).filter(v => v != null);
    const [low, high] = values.length ? minMax(values) : [null, null];
    const times = points.map(p => p[0]).filter(t => t != null);
    const [t0, t1] = times.length ? minMax(times) : [null, null];
    const minutes = t0 == null ? null : Math.round((t1 - t0) / 60000);
    const meters = distance(points);
    $('kinfo').innerHTML = [['Perangkat', esc(current.device)], ['Mulai', when(t0)], ['Selesai', when(t1)],
      ['Durasi', minutes == null ? '-' : `${minutes} menit`], ['Jarak (perkiraan)', meters < 1000 ? `${Math.round(meters)} m` : `${num(meters / 1000, 2)} km`],
      ['Jumlah titik', `${points.length} (${points.length - values.length} tanpa nilai)`],
      ['Min / rata-rata / maks', values.length ? `${num(low)} / ${num(mean(values))} / ${num(high)} nSv/h` : '-'],
      ['Kolom sumber', esc(current.field || '-')], ['File', esc(current.file)]]
      .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');

    let mapApi = null, markChart = null;
    const show = i => {
      mapApi.pick(i);
      $('kpicked').innerHTML = pointInfo(points[i], i);
      $('kcoord').textContent = `${num(points[i][1], 5)}; ${num(points[i][2], 5)}`;
    };
    const drawMapNow = () => {
      app.setMap(null);
      mapApi = trackMap($('kmap'), points, classesFor(points), i => { show(i); if (markChart) markChart(i); });
    };
    drawMapNow();
    markChart = trackChart($('kchart'), points, show);

    document.querySelectorAll('input[name=kbase]').forEach(r => { r.onchange = () => { trackView.base = r.value; mapApi.base(); }; });
    $('kscale').onchange = e => { trackView.scale = e.target.value; app.rerender(); };
    $('kfit').onclick = () => mapApi.fit();
    app.fullscreen($('kmap').closest('.mapcard'), $('full'), () => mapApi.resize());
    $('klist').onclick = () => {
      const box = $('kpoints');
      box.hidden = !box.hidden;
      $('klist').setAttribute('aria-pressed', String(!box.hidden));
      if (box.hidden) return;
      const shown = points.slice(0, 500);
      box.innerHTML = `<div class="sthead"><h2>Daftar titik</h2><span>${points.length > 500 ? '500 titik pertama; semua ada di CSV' : points.length + ' titik'}</span></div>
        <div class="pointlist">${table(['No', 'Waktu (WIB)', 'Lintang', 'Bujur', 'Laju dosis (nSv/h)'],
          shown.map((p, i) => [i + 1, clock(p[0]), num(p[1], 6), num(p[2], 6), num(p[3], 2)]))}</div>`;
      box.scrollIntoView({ block: 'nearest' });
    };
    $('kcsv').onclick = () => csv(current.name, [['No', 'Waktu', 'Lintang', 'Bujur', 'Laju dosis (nSv/h)'],
      ...points.map((p, i) => [i + 1, p[0] == null ? '' : fmtTime(p[0]) + ' ' + clock(p[0]), p[1], p[2], p[3] == null ? '' : num(p[3], 2)])]);
    confirmClick($('kdel'), 'Hapus track', () => {
      data.tracks = data.tracks.filter(t => t !== current);
      save();
      if (location.hash === '#impor-kml') app.rerender(); else location.hash = 'impor-kml';
    });
  }

  banner();
  return { irixPage, kmlPage, mapStations };
};

// Pembaca file IRIX (XML) dan KML. Semua diproses di browser; file tidak dikirim ke mana pun.
// IRIX: nama elemen mengikuti tabel dokumen IAEA "IRIX Format versi 1.0" (bagian Measurements dan Locations).
// Susunan XML dari tiap vendor BELUM diuji dengan file asli, jadi pembaca dibuat longgar terhadap namespace.
(function () {
  const MAX_POINTS = 50000;
  // faktor ke nSv/h
  const UNITS = { 'sv/h': 1e9, 'msv/h': 1e6, 'usv/h': 1e3, 'nsv/h': 1 };

  const unitKey = text => String(text || '').toLowerCase().replace(/[µμ]/g, 'u').replace(/\s+/g, '')
    .replace(/sv\.h\^?-1|svh-1|sv_h/g, 'sv/h').replace(/\/hr$/, '/h');
  const findUnit = text => {
    const m = String(text || '').match(/(?:^|[^a-z])([µμu]|n|m)?\s?sv\s?(?:\/|_| per )\s?h/i);
    return m ? unitKey((m[1] || '') + 'sv/h') : '';
  };
  const toNumber = text => {
    const t = String(text == null ? '' : text).trim().replace(',', '.');
    if (!/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?/.test(t)) return null;
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : null;
  };
  const validCoord = (lat, lon) => lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

  function parseXml(text) {
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('File berisi DOCTYPE/ENTITY, ditolak demi keamanan.');
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('File bukan XML yang valid.');
    return doc;
  }
  const all = (node, name) => [...node.getElementsByTagNameNS('*', name)];
  const kids = (node, name) => [...node.children].filter(c => c.localName === name);
  const kid = (node, name) => node ? kids(node, name)[0] || null : null;
  const textOf = node => node ? node.textContent.trim() : '';

  // ---------- IRIX ----------
  function parseIrix(text) {
    const doc = parseXml(text);
    if (doc.documentElement.localName !== 'Report' || !all(doc, 'DoseRate').length) {
      throw new Error('Bukan laporan IRIX dengan data laju dosis (elemen Report / DoseRate tidak ditemukan).');
    }
    const warnings = {};
    const warn = key => { warnings[key] = (warnings[key] || 0) + 1; };
    const readPlace = node => {
      const geo = kid(node, 'GeographicCoordinates');
      const lat = toNumber(textOf(kid(geo, 'Latitude'))), lon = toNumber(textOf(kid(geo, 'Longitude')));
      return { name: textOf(kid(node, 'Name')), lat: validCoord(lat, lon) ? lat : null, lon: validCoord(lat, lon) ? lon : null,
        code: node.getAttribute('id') || '' };
    };
    const places = new Map();
    all(doc, 'Location').forEach(node => {
      const id = node.getAttribute('id');
      if (id && (kid(node, 'GeographicCoordinates') || kid(node, 'Name'))) places.set(id, readPlace(node));
    });

    const stations = new Map();
    let count = 0;
    all(doc, 'DoseRate').forEach(set => {
      const type = textOf(kid(set, 'DoseRateType'));
      const period = kid(set, 'MeasuringPeriod');
      const t = Date.parse(textOf(kid(period, 'EndTime')) || textOf(kid(period, 'StartTime')));
      const list = kid(set, 'Measurements');
      (list ? kids(list, 'Measurement') : []).forEach(m => {
        if (!Number.isFinite(t)) { warn('Data tanpa waktu ukur (dilewati)'); return; }
        const value = kid(m, 'Value');
        const raw = toNumber(textOf(value));
        if (raw == null || raw < 0) { warn('Nilai kosong atau tidak sah (dilewati)'); return; }
        if (value.getAttribute('Constraint')) { warn('Nilai dengan tanda batas lebih besar/lebih kecil (dilewati)'); return; }
        const unit = unitKey(value.getAttribute('Unit'));
        if (!UNITS[unit]) { warn('Satuan tidak dikenal (dilewati)'); return; }
        const node = kid(m, 'Location');
        const ref = node ? (node.getAttribute('ref') || node.getAttribute('refid') || node.getAttribute('id') ||
          (node.children.length ? '' : textOf(node))).replace(/^#/, '') : '';
        const inline = node && kid(node, 'GeographicCoordinates') ? readPlace(node) : null;
        const place = inline || places.get(ref) || { name: textOf(kid(node, 'Name')), lat: null, lon: null, code: ref };
        const name = place.name || ref;
        if (!name && place.lat == null) { warn('Data tanpa lokasi (dilewati)'); return; }
        const key = [name, place.lat == null ? '' : place.lat.toFixed(4), place.lon == null ? '' : place.lon.toFixed(4), type].join('|');
        if (!stations.has(key)) {
          stations.set(key, { key, code: place.code || '', name: name || `Titik ${place.lat.toFixed(4)}; ${place.lon.toFixed(4)}`,
            lat: place.lat, lon: place.lon, type, points: [] });
        }
        if (++count > MAX_POINTS) throw new Error(`Data lebih dari ${MAX_POINTS} pengukuran. Pecah file terlebih dahulu.`);
        stations.get(key).points.push([t, +(raw * UNITS[unit]).toFixed(2)]);
      });
    });
    const result = [...stations.values()];
    result.forEach(s => s.points.sort((a, b) => a[0] - b[0]));
    if (result.some(s => s.lat == null)) warnings['Stasiun tanpa koordinat (tidak tampil di peta)'] = result.filter(s => s.lat == null).length;
    if (!result.length) throw new Error('Tidak ada pengukuran yang bisa dibaca. ' + Object.keys(warnings).join('; '));
    return { stations: result, count, warnings };
  }

  // ---------- KML ----------
  const coords = text => {
    const [lon, lat] = String(text).trim().split(/[\s,]+/).map(Number);
    return validCoord(lat, lon) && Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
  };
  const strip = html => String(html).replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ': ')
    .replace(/<(br|\/tr|\/p|\/li|\/div)[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');

  function addValue(record, name, raw) {
    const num = toNumber(raw);
    const field = String(name).trim().slice(0, 60);
    // tanggal, jam, dan teks bukan angka tidak dijadikan pilihan data
    if (num == null || !field || /^\d{4}-\d\d|^\d{1,2}[:\/.-]\d{1,2}[:\/.-]/.test(String(raw).trim())) return;
    record.values[field] = { num, unit: findUnit(raw) };
  }

  function placemarkRecord(mark, point) {
    const record = Object.assign({ t: null, values: Object.create(null) }, point);
    const when = textOf(all(mark, 'when')[0]) || textOf(all(mark, 'begin')[0]);
    if (when) record.t = Date.parse(when);
    all(mark, 'Data').forEach(d => addValue(record, d.getAttribute('name'), textOf(kid(d, 'value'))));
    all(mark, 'SimpleData').forEach(d => addValue(record, d.getAttribute('name'), textOf(d)));
    strip(textOf(kid(mark, 'description'))).split(/\n|;/).forEach(line => {
      const m = line.match(/^\s*([^:=]{1,60}?)\s*[:=]\s*(.+?)\s*$/);
      if (m) addValue(record, m[1], m[2]);
      else if (findUnit(line) && toNumber(line) != null) addValue(record, 'Nilai pada deskripsi', line);
    });
    const label = textOf(kid(mark, 'name'));
    if (findUnit(label) && toNumber(label) != null) addValue(record, 'Nilai pada nama titik', label);
    return record;
  }

  function parseKml(text) {
    const doc = parseXml(text);
    if (doc.documentElement.localName !== 'kml') throw new Error('Bukan file KML.');
    const records = [];
    all(doc, 'Placemark').forEach(mark => {
      const point = all(mark, 'Point')[0];
      if (!point) return;
      const at = coords(textOf(kid(point, 'coordinates')));
      if (at) records.push(placemarkRecord(mark, at));
    });
    // bentuk gx:Track: daftar waktu, koordinat, dan nilai yang sejajar
    all(doc, 'Track').forEach(track => {
      const when = kids(track, 'when').map(textOf), coord = kids(track, 'coord').map(textOf);
      const arrays = all(track, 'SimpleArrayData').map(a => [a.getAttribute('name'), kids(a, 'value').map(textOf)]);
      coord.forEach((c, i) => {
        const at = coords(c);
        if (!at) return;
        const record = Object.assign({ t: when[i] ? Date.parse(when[i]) : null, values: Object.create(null) }, at);
        arrays.forEach(([name, list]) => addValue(record, name, list[i]));
        records.push(record);
      });
    });
    if (!records.length) throw new Error('Tidak ada titik (Point atau gx:Track) di file KML ini.');
    if (records.length > MAX_POINTS) throw new Error(`Titik lebih dari ${MAX_POINTS}. Pecah file terlebih dahulu.`);

    const fields = new Map();
    records.forEach(r => {
      if (!Number.isFinite(r.t)) r.t = null;
      Object.entries(r.values).forEach(([name, v]) => {
        if (!fields.has(name)) fields.set(name, { name, count: 0, sample: v.num, unit: '' });
        const f = fields.get(name);
        f.count++;
        f.unit = f.unit || v.unit || findUnit(name);
      });
    });
    const list = [...fields.values()];
    // tebakan kolom dosis; pengguna tetap memeriksa dan bisa mengganti
    const score = f => (f.unit ? 4 : 0) + (/dose|dosis|laju|h\*|ambient/i.test(f.name) ? 2 : 0) + f.count / records.length;
    list.sort((a, b) => score(b) - score(a));
    const guess = list.length && score(list[0]) >= 2 ? list[0].name : '';
    if (records.every(r => r.t != null)) records.sort((a, b) => a.t - b.t);
    const title = all(doc, 'Document')[0];
    return { name: textOf(kid(title, 'name')), records, fields: list, guess };
  }

  // titik akhir: [waktu|null, lat, lon, nSv/h|null]
  const buildTrack = (parsed, field, unit) => parsed.records.map(r => {
    const v = r.values[field];
    const factor = v ? UNITS[v.unit || unit] : 0;
    return [r.t, +r.lat.toFixed(6), +r.lon.toFixed(6), factor && v.num >= 0 ? +(v.num * factor).toFixed(2) : null];
  });

  window.RDMS_BACA = { parseIrix, parseKml, buildTrack };
})();

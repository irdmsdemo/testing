// Pemilih bahasa Indonesia / English untuk prototipe I-RDMS.
// Bahasa sumber seluruh aplikasi adalah Indonesia. Saat memilih English, teks yang tampil
// diterjemahkan di lapisan DOM memakai kamus di bawah; nama stasiun, nama berkas, dan teks
// yang diketik pengguna tidak diubah. Pilihan disimpan di browser ini (localStorage).
(function () {
  'use strict';
  const KEY = 'rdmsLang';
  const PAIRS = [["data simulasi", "simulation data"], ["data impor", "imported data"], ["simulasi", "simulation"], ["impor irix", "IRIX import"], ["impor kml", "KML import"], ["impor file kml", "import KML file"], ["impor file irix", "import IRIX file"], ["pilih file irix", "choose IRIX file"], ["impor", "import"], ["angka pengukuran, status, dan pengguna adalah rekaan", "measurements, statuses, and users are fictitious"], ["at-01 dan at-02 hanya label stasiun", "AT-01 and AT-02 are only station labels"], ["bukan data operasional", "not operational data"], ["data simulasi bawaan prototipe adalah rekaan", "the prototype's built-in simulation data is fictitious"], ["data bertanda impor berasal dari file anda dan belum divalidasi", "data tagged IMPORTED DATA comes from your files and has not been validated"], ["simulasi login: isi sembarang", "login simulation: enter anything"], ["jangan memakai password asli", "do not use a real password"], ["isi username dan password", "enter username and password"], ["anda sudah logout", "you have been logged out"], ["badan pengawas tenaga nuklir", "Nuclear Energy Regulatory Agency"], ["peta indonesia dengan jaringan titik monitoring (ilustrasi)", "map of Indonesia with a network of monitoring points (illustration)"], ["prototipe i-rdms - data simulasi", "I-RDMS prototype - SIMULATION DATA"], ["prototipe tampilan", "interface prototype"], ["prototipe: peta disimpan di browser ini saja", "prototype: maps are saved in this browser only"], ["tampilkan navigasi", "show navigation"], ["sembunyikan navigasi", "hide navigation"], ["tampilkan password", "show password"], ["sembunyikan password", "hide password"], ["anda yakin ingin logout", "are you sure you want to log out"], ["anda perlu login lagi untuk membuka aplikasi", "you will need to log in again to open the application"], ["konfirmasi logout", "confirm logout"], ["ya, logout", "yes, log out"], ["batal", "cancel"], ["suara aktif (belum ada bunyi di prototipe)", "sound on (no sound in the prototype yet)"], ["suara mati (belum ada bunyi di prototipe)", "sound off (no sound in the prototype yet)"], ["ringkasan", "overview"], ["status detector", "detector status"], ["data pengukuran", "measurement data"], ["peta monitoring", "monitoring map"], ["data terkini", "latest data"], ["laporan", "reports"], ["pengaturan (belum berfungsi)", "settings (not functional yet)"], ["pengaturan", "settings"], ["log sistem", "system log"], ["administrasi", "administration"], ["logout", "logout"], ["data terakhir yang tersedia saat sinkronisasi", "latest data available at synchronization"], ["bukan real-time", "not real-time"], ["rata-rata laju dosis terkini", "current average dose rate"], ["tertinggi terkini", "current highest"], ["rekapitulasi monitoring", "monitoring summary"], ["ringkasan per stasiun", "summary per station"], ["kelengkapan data jaringan", "network data completeness"], ["kelengkapan data 30 hari", "30-day data completeness"], ["kelengkapan 30 hari", "30-day completeness"], ["kelengkapan (%)", "completeness (%)"], ["kelengkapan", "completeness"], ["status sistem", "system status"], ["status komunikasi", "communication status"], ["garis tepi: komunikasi", "outline: communication"], ["perlu perhatian", "needs attention"], ["alarm teknis", "technical alarms"], ["alarm radiologi", "radiological alarms"], ["tidak ada alarm teknis", "no technical alarms"], ["perlu dicek", "needs checking"], ["lihat di peta monitoring →", "view on the monitoring map →"], ["lihat rincian", "view details"], ["data per", "data as of"], ["sinkronisasi terakhir:", "last synchronization:"], ["sinkronisasi data", "data synchronization"], ["pada sinkronisasi terakhir", "at the last synchronization"], ["sinkronisasi", "synchronization"], ["hanya detector aktif. urutan nilai, bukan tingkat bahaya.", "active detectors only. Ordered by value, not by hazard level."], ["arahkan ke grafik atau klik titik di peta.", "hover over the chart or click a point on the map."], ["terhubung", "connected"], ["berhasil", "successful"], ["tidak ada alarm", "no alarms"], ["normal", "normal"], ["rendah", "low"], ["tidak tersedia", "not available"], ["di bawah 80%", "below 80%"], ["min. 95%", "min. 95%"], ["terlambat: 1-24 jam. tidak aktif: lebih dari 24 jam.", "late: 1-24 hours. Inactive: more than 24 hours."], ["batas status, kelengkapan, dan baterai di halaman ini hanya contoh, belum ketentuan resmi.", "status, completeness, and battery limits on this page are examples only, not official criteria."], ["aktif", "active"], ["terlambat", "late"], ["tidak aktif", "inactive"], ["nonaktif", "inactive"], ["semua status", "all statuses"], ["saring status", "filter status"], ["hanya yang bermasalah", "only problematic ones"], ["tertinggi", "highest"], ["terendah", "lowest"], ["cari id atau nama", "search ID or name"], ["cari nama, id, wilayah", "search name, ID, region"], ["cari stasiun", "search stations"], ["daftar stasiun", "station list"], ["urut id", "sort by ID"], ["klik stasiun untuk melihat detail, dataseries, dan poll data.", "click a station to see its details, dataseries, and poll data."], ["tidak ada stasiun.", "no stations."], ["tidak ada data pada periode ini.", "no data in this period."], ["tidak ada data yang diambil.", "no data retrieved."], ["tidak ada data.", "no data."], ["tidak ada data", "no data"], ["tidak ada yang dikirim ke perangkat mana pun.", "nothing is sent to any device."], ["belum ada perintah.", "no commands yet."], ["profil stasiun", "station profile"], ["tampilan stasiun", "station view"], ["belum ada foto stasiun", "no station photo yet"], ["foto belum ada", "no photo yet"], ["foto contoh untuk simulasi", "sample photo for the simulation"], ["foto", "photo"], ["alamat rekaan, belum ada data", "simulated address, no data yet"], ["alamat", "address"], ["nama perangkat", "device name"], ["perangkat", "device"], ["tipe", "type"], ["lokasi", "location"], ["wilayah", "region"], ["negara", "country"], ["koneksi", "connection"], ["komunikasi terlambat", "late communication"], ["komunikasi", "communication"], ["panggilan 30 hari", "30-day polls"], ["panggilan berikut", "next poll"], ["gagal terakhir", "last failure"], ["sukses terakhir", "last success"], ["pengukuran terakhir:", "last measurement:"], ["waktu ukur:", "measured at:"], ["data terakhir:", "last data:"], ["data terakhir", "last data"], ["data terlama", "oldest data"], ["pengukuran terakhir", "last measurement"], ["laju dosis terakhir", "latest dose rate"], ["nilai terakhir", "latest value"], ["kondisi baterai", "battery condition"], ["baterai rendah", "low battery"], ["baterai", "battery"], ["tegangan baterai", "battery voltage"], ["suhu perangkat", "device temperature"], ["curah hujan", "rainfall"], ["laju dosis", "dose rate"], ["klik parameter untuk membuka grafik tren di jendela terpisah.", "click a parameter to open its trend chart in a separate window."], ["per jam", "per hour"], ["data tambahan", "additional data"], ["data asli", "original data"], ["poll data", "poll data"], ["menghubungi", "contacting"], ["gagal: waktu habis (percobaan 1)", "failed: timed out (attempt 1)"], ["mencoba lagi (percobaan 2)", "retrying (attempt 2)"], ["selesai. data terakhir tetap", "done. Last data remains"], ["simulasi tidak menambah data", "the simulation does not add data"], ["anomali statistik 7 hari", "statistical anomalies, 7 days"], ["anomali statistik", "statistical anomalies"], ["nilai di atas rata-rata + 3 simpangan baku (dihitung dari 30 hari data) pada detector yang sama. ini penanda statistik", "a value above the average + 3 standard deviations (computed from 30 days of data) on the same detector. This is a statistical marker"], [", bukan status darurat", ", not an emergency status"], ["ambang batas resmi belum ditetapkan", "official thresholds have not been set"], ["pernyataan kejadian kedaruratan radiologi.", "a statement of a radiological emergency."], ["temuan", "findings"], ["rata-rata 30 hari", "30-day average"], ["simpangan baku", "standard deviation"], ["analisa tren", "trend analysis"], ["tren laju dosis", "dose rate trend"], ["tren", "trend"], ["grafik laju dosis sepanjang track", "dose rate chart along the track"], ["grafik laju dosis", "dose rate chart"], ["grafik", "chart"], ["distribusi laju dosis", "dose rate distribution"], ["distribusi nilai (jumlah data)", "value distribution (number of data points)"], ["jumlah data", "number of data points"], ["jumlah titik", "number of points"], ["data yang ditampilkan", "data shown"], ["klik untuk melihat spektrum", "click to view the spectrum"], ["klik untuk tren", "click for trend"], ["belum divalidasi", "not yet validated"], ["klik satu titik pada grafik untuk membuka spektrum (simulasi).", "click a point on the chart to open its spectrum (simulation)."], ["dataseries", "dataseries"], ["tutup", "close"], ["dari (wib)", "from (WIB)"], ["sampai (wib)", "to (WIB)"], ["dari", "from"], ["sampai", "to"], ["s.d.", "to"], ["muat ulang", "reload"], ["unduh csv", "download CSV"], ["rentang cepat", "quick range"], ["rentang sebelumnya", "previous range"], ["rentang berikutnya", "next range"], ["sebelumnya", "previous"], ["berikutnya", "next"], ["halaman", "page"], ["hari sebelumnya", "days earlier"], ["jam sebelumnya", "hours earlier"], ["isi tanggal dan jam dengan lengkap.", "fill in the date and time completely."], ["waktu awal harus sebelum waktu akhir.", "the start time must be before the end time."], ["pengukuran sebelumnya", "previous measurement"], ["pengukuran berikutnya", "next measurement"], ["tampilkan tabel", "show table"], ["min / rata-rata / maks", "min / average / max"], ["rata-rata harian, hari penuh", "daily average, full days"], ["rata-rata detector", "detector average"], ["rata-rata per jam", "hourly average"], ["rata-rata 24 jam", "24-hour average"], ["maksimum 24 jam", "24-hour maximum"], ["rata-rata", "average"], ["maksimum", "maximum"], ["minimum", "minimum"], ["maks", "max"], ["skala sumbu y", "y-axis scale"], ["skala linear", "linear scale"], ["skala logaritmik", "logarithmic scale"], ["skala sesuai data", "scale fitted to data"], ["skala survei tetap", "fixed survey scale"], ["skala tampilan, bukan ambang keselamatan.", "display scale, not a safety threshold."], ["skala warna", "color scale"], ["legenda", "legend"], ["hasil", "result"], ["semua stasiun (nkri)", "all stations (Indonesia)"], ["semua stasiun di wilayah ini", "all stations in this region"], ["semua stasiun", "all stations"], ["semua wilayah", "all regions"], ["semua puncak", "all peaks"], ["pilih per wilayah", "select by region"], ["+ pilih satu wilayah", "+ Choose a region"], ["pilih satu wilayah", "choose a region"], ["pilih semua", "select all"], ["pilih stasiun", "select stations"], ["pilih minimal satu stasiun.", "select at least one station."], ["kosongkan", "clear"], ["peta baru", "new map"], ["ubah peta", "edit map"], ["simpan peta", "save map"], ["nama peta sudah dipakai.", "map name is already in use."], ["isi nama peta.", "enter a map name."], ["nama peta", "map name"], ["peta dasar tidak dapat dimuat (perlu internet). bentuk track saja.", "the base map could not be loaded (internet required). Track shape only."], ["peta dasar tidak dapat dimuat (perlu internet). posisi relatif saja.", "the base map could not be loaded (internet required). Relative positions only."], ["peta dasar perlu internet", "the base map requires internet"], ["peta dasar", "base map"], ["peta", "map"], ["hapus semua", "delete all"], ["hapus stasiun", "delete station"], ["hapus track", "delete track"], ["klik lagi untuk menghapus", "click again to delete"], ["hapus", "delete"], ["ubah", "edit"], ["titik + nilai", "points + values"], ["titik saja", "points only"], ["penanda berbentuk kotak.", "square-shaped markers."], ["layar penuh", "full screen"], ["keluar layar penuh", "exit full screen"], ["keluar", "exit"], ["koordinat kursor", "cursor coordinates"], ["koordinat", "coordinates"], ["daftar titik", "point list"], ["google jalan", "Google Roads"], ["google satelit", "Google Satellite"], ["google perlu api key resmi.", "Google requires an official API key."], ["esri jalan", "Esri Roads"], ["esri satelit", "Esri Satellite"], ["esri topografi", "Esri Topography"], ["kontributor openstreetmap", "OpenStreetMap contributors"], ["sumber: esri, maxar, earthstar geographics, dan komunitas gis", "Source: Esri, Maxar, Earthstar Geographics, and the GIS community"], ["dipilih", "selected"], ["ditampilkan", "shown"], ["kalimantan", "Kalimantan"], ["jawa", "Java"], ["belum ada data impor. pilih file irix atau pakai contoh simulasi.", "no imported data yet. Choose an IRIX file or use the simulation sample."], ["belum ada track. impor file kml dari backpack atau pakai contoh simulasi.", "no tracks yet. Import a KML file from the backpack or use the simulation sample."], ["untuk data laju dosis stasiun merk lain dalam format irix (xml, standar iaea). file tidak dikirim ke server.", "For dose-rate data from other station brands in IRIX format (XML, IAEA standard). Files are not sent to a server."], ["data survei backpack. file diproses di browser, tidak dikirim ke server.", "Backpack survey data. Files are processed in the browser and not sent to a server."], ["diproses di browser", "processed in browser"], ["pakai contoh (simulasi)", "use sample (simulation)"], ["pakai contoh", "use sample"], ["pratinjau (belum disimpan)", "preview (not saved yet)"], ["periksa sebelum disimpan", "check before saving"], ["simpan hasil impor", "save import"], ["simpan track", "save track"], ["stasiun hasil impor", "imported stations"], ["wilayah: impor irix", "region: IRIX import"], ["jenis laju dosis pada file: gamma. nilai dikonversi ke nsv/h. statistik ini bukan penilaian keselamatan radiasi.", "Dose-rate type in the file: Gamma. Values are converted to nSv/h. These statistics are not a radiation safety assessment."], ["satuan di file", "unit in file"], ["satuan dosis, batas waktu status komunikasi, kategori warna, dan suara peringatan akan diatur di sini setelah disepakati. satuan sementara: nsv/h.", "The dose unit, communication-status time limits, color categories, and alert sound will be configured here once agreed. Interim unit: nSv/h."], ["satuan", "unit"], ["kolom laju dosis", "dose rate column"], ["kolom sumber", "source column"], ["- pilih kolom -", "- choose column -"], ["- pilih satuan -", "- choose unit -"], ["titik terbaca. pastikan kolom data dan satuannya benar.", "points read. Make sure the data column and its unit are correct."], ["pastikan kolom data dan satuannya benar", "make sure the data column and its unit are correct"], ["terbaca", "read"], ["dose rate (contoh:", "dose rate (example:"], ["contoh:", "example:"], ["misalnya:", "for example:"], ["kawasan nuklir", "nuclear area"], ["tanpa nilai", "without a value"], ["tanpa waktu", "without a time"], ["informasi track", "track information"], ["nama track", "track name"], ["isi nama track.", "enter a track name."], ["pilih kolom laju dosis.", "choose the dose rate column."], ["pilih satuan. jangan menebak: lihat pengaturan alat backpack.", "choose a unit. Do not guess: check the backpack device settings."], ["file lebih dari 10 mb.", "file is larger than 10 MB."], ["tidak ada nilai dosis pada track ini.", "there are no dose values on this track."], ["data terlalu besar untuk disimpan di browser; akan hilang bila halaman dimuat ulang.", "data is too large to save in the browser; it will be lost when the page is reloaded."], ["file contoh tidak bisa dimuat. buka prototipe lewat http://localhost:8082.", "the sample file could not be loaded. Open the prototype via http://localhost:8082."], ["file berisi doctype/entity, ditolak demi keamanan.", "file contains DOCTYPE/ENTITY and was rejected for security."], ["file bukan xml yang valid.", "file is not valid XML."], ["bukan laporan irix dengan data laju dosis (elemen report / doserate tidak ditemukan).", "not an IRIX report with dose-rate data (Report / DoseRate element not found)."], ["bukan file kml.", "not a KML file."], ["tidak ada titik (point atau gx:track) di file kml ini.", "there are no points (Point or gx:Track) in this KML file."], ["tidak ada pengukuran yang bisa dibaca.", "no measurements could be read."], ["data lebih dari", "data exceeds"], ["titik lebih dari", "points exceed"], ["pecah file terlebih dahulu.", "split the file first."], ["data tanpa waktu ukur (dilewati)", "data without a measurement time (skipped)"], ["nilai kosong atau tidak sah (dilewati)", "empty or invalid value (skipped)"], ["nilai dengan tanda batas lebih besar/lebih kecil (dilewati)", "value with a greater-than/less-than qualifier (skipped)"], ["satuan tidak dikenal (dilewati)", "unknown unit (skipped)"], ["data tanpa lokasi (dilewati)", "data without a location (skipped)"], ["stasiun tanpa koordinat (tidak tampil di peta)", "station without coordinates (not shown on the map)"], ["dilewati karena waktunya sudah ada", "skipped because their timestamps already exist"], ["dilewati", "skipped"], ["ditambahkan", "added"], ["disimpan", "saved"], ["nilai pada deskripsi", "value in description"], ["nilai pada nama titik", "value in point name"], ["lintang", "latitude"], ["bujur", "longitude"], ["nilai", "value"], ["skala", "scale"], ["durasi", "duration"], ["jarak (perkiraan)", "distance (estimated)"], ["interval", "interval"], ["mulai", "start"], ["selesai", "end"], ["pas-kan track", "fit track"], ["waktu (wib)", "time (WIB)"], ["waktu wib", "time (WIB)"], ["waktu pengukuran", "measurement time"], ["waktu", "time"], ["laju dosis (nsv/h)", "dose rate (nSv/h)"], ["sv/h", "Sv/h"], ["spektrum gamma simulasi", "simulated gamma spectrum"], ["spektrum gamma", "gamma spectrum"], ["spektrum dan hasil identifikasi di halaman ini", "the spectrum and identification results on this page"], ["spektrum tidak ditemukan. buka dari grafik laju dosis stasiun, lalu klik satu titik.", "spectrum not found. Open it from a station's dose rate chart, then click a point."], ["spektrum", "spectrum"], ["spektrum simulasi", "simulated spectrum"], [", dibuat dari kode stasiun dan waktu. bukan hasil pengukuran, bukan penilaian keselamatan radiasi. sorot atau klik label puncak untuk melihat rinciannya.", ", generated from the station code and time. Not a measurement result and not a radiation safety assessment. Hover over or click a peak label to see its details."], ["batas keyakinan: kira-kira ±2 simpangan baku luas puncak. ambang keputusan dan batas deteksi memakai rumus currie. semua nilai rekaan.", "Confidence limits: roughly ±2 standard deviations of the peak area. The decision threshold and detection limit use Currie's formula. All values are simulated."], ["waktu hidup", "live time"], ["waktu nyata", "real time"], ["puncak belum teridentifikasi (tanda ?)", "unidentified peaks (marked ?)"], ["puncak belum teridentifikasi", "unidentified peak"], ["nuklida teridentifikasi", "identified nuclides"], ["hasil identifikasi", "identification results"], ["tandai nuklida", "label nuclides"], ["puncak", "peak"], ["cacah / kanal", "counts / channel"], ["kanal", "channel"], ["energi (kev)", "energy (keV)"], ["energi [kev]", "energy [keV]"], ["energi", "energy"], ["ketidakpastian energi", "energy uncertainty"], ["ketidakpastian luas", "area uncertainty"], ["luas puncak (area)", "peak area"], ["ambang keputusan (decision threshold)", "decision threshold"], ["batas deteksi (detection limit)", "detection limit"], ["batas keyakinan atas", "upper confidence limit"], ["batas keyakinan bawah", "lower confidence limit"], ["batas statistik", "statistical limits"], ["batas keyakinan", "confidence limits"], ["pengukuran", "measurement"], ["kembali", "back"], ["laju dosis h*(10)", "dose rate H*(10)"], ["pengguna", "users"], ["peran", "role"], ["aktivitas", "activity"], ["audit aktivitas", "activity audit"], ["contoh tampilan saja. login dan hak akses baru dibuat di phase 11.", "Display sample only. Login and access rights will be built in Phase 11."], ["contoh tampilan", "display sample"], ["aksi manual", "manual action"], ["mengubah peran pengguna", "changed a user role"], ["mengunduh laporan csv", "downloaded a CSV report"], ["melihat data", "viewed data"], ["log sinkronisasi", "synchronization log"], ["database", "database"], ["detektor simulasi", "simulated detector"], ["cetak / simpan pdf", "print / save as PDF"], ["periode", "period"], ["rentang", "range"], ["catatan", "notes"], ["keterangan", "description"], ["proses", "process"], ["kode", "code"], ["nama stasiun", "station name"], ["nama pengguna", "username"], ["nama", "name"], ["stasiun", "station"], ["status", "status"], ["detail stasiun", "station details"], ["detector", "detector"], ["hari", "days"], ["jam", "hours"], ["menit", "min"], ["detik", "s"], ["dan", "and"], ["atau", "or"], ["bukan", "not"], ["harian", "daily"], ["rata-rata harian", "daily average"], ["hari penuh", "full days"], ["laju dosis tertinggi terkini", "highest latest dose rates"], ["survei", "survey"], ["waktu data sendiri", "data's own timestamps"], ["maksimal", "at most"], ["pada periode ini", "in this period"], ["rendah: di bawah", "low: below"], ["januari", "January"], ["februari", "February"], ["maret", "March"], ["mei", "May"], ["juni", "June"], ["juli", "July"], ["agustus", "August"], ["oktober", "October"], ["desember", "December"], ["agu", "Aug"], ["okt", "Oct"], ["des", "Dec"], ["rekaan", "simulated"], ["contoh", "sample"], ["tanpa data", "without data"], ["belum diatur", "not set"], ["masalah", "problems"], ["detector dengan masalah komunikasi", "detectors with communication problems"], ["dosis tertinggi", "highest dose"], ["persentase data per jam yang diterima.", "percentage of data received per hour."], ["data simulasi + impor", "simulation + imported data"], ["titik", "point"], ["hr", "d"], ["yang diharapkan", "expected"], ["rentang data", "data range"], ["peringkat", "rank"], ["skala batang dimulai dari 0.", "bar scale starts at 0."], ["diagram batang horizontal", "horizontal bar chart"]];
  const MAP = new Map();
  PAIRS.forEach(([k, v]) => MAP.set(k.toLowerCase(), v));
  const L = '\\p{L}\\p{N}_';
  const esc = k => k.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&').replace(/ +/g, '\\s+');
  const keys = [...MAP.keys()].sort((a, b) => b.length - a.length);
  const alt = keys.map(k => {
    const pre = /^[\p{L}\p{N}_]/u.test(k) ? `(?<![${L}])` : '';
    const post = /[\p{L}\p{N}_]$/u.test(k) ? `(?![${L}])` : '';
    return pre + esc(k) + post;
  }).join('|');
  const PHRASE = new RegExp(alt, 'giu');

  const plural = (n, one, many) => `${n} ${Number(String(n).replace(',', '.')) === 1 ? one : many}`;
  const UNITS = { stasiun: ['station', 'stations'], detector: ['detector', 'detectors'], titik: ['point', 'points'],
    pengukuran: ['measurement', 'measurements'], temuan: ['finding', 'findings'], jam: ['hour', 'hours'], hari: ['day', 'days'],
    menit: ['min', 'min'], detik: ['s', 's'], hr: ['d', 'd'] };
  const unit = (n, w) => plural(n, UNITS[w][0], UNITS[w][1]);
  // Aturan untuk kalimat dengan angka atau susunan kata yang berbeda; dijalankan sebelum kamus.
  const RULES = [
    [/(\d+) stasiun baru, (\d+) pengukuran ditambahkan(?:, (\d+) dilewati karena waktunya sudah ada)?\./g,
      (m, a, b, c) => `${plural(a, 'new station', 'new stations')}, ${plural(b, 'measurement', 'measurements')} added` +
        (c ? `, ${c} skipped because their timestamps already exist.` : '.')],
    [/(\d+) temuan pada periode ini, ditampilkan maksimal (\d+)\./g,
      (m, a, b) => `${plural(a, 'finding', 'findings')} in this period, at most ${b} shown.`],
    [/(\d+) laju dosis tertinggi terkini/g, (m, a) => `Top ${a} latest dose rates`],
    [/(\d+) data terakhir \(klik waktu untuk spektrum\)/g, (m, a) => `Last ${a} data points (click a time for its spectrum)`],
    [/(\d+) (jam|hari) sebelumnya/g, (m, a, w) => `${unit(a, w)} earlier`],
    [/(\d+) \/ (\d+) berhasil/g, (m, a, b) => `${a} / ${b} successful`],
    [/\b(Laju dosis|Curah hujan|Suhu perangkat|Tegangan baterai) (rata-rata|total) harian\b/g,
      (m, lab, w) => `Daily ${w === 'total' ? 'total' : 'average'} ${tr(lab).toLowerCase()}`],
    [/Halaman (\d+) dari (\d+)/g, (m, a, b) => `Page ${a} of ${b}`],
    [/dari (\d+) yang diharapkan/g, (m, a) => `of ${a} expected`],
  ];
  // Teks yang tidak boleh diterjemahkan: nama berkas dan nama pengguna contoh.
  const PROTECT = /[\w.\-]+\.(?:kml|xml|csv)\b|\b[a-z]+\.simulasi\b/gi;

  const cap = (m, v) => {
    if (/[A-Za-z]{3,}/.test(m) && m === m.toUpperCase()) return v.toUpperCase();
    return /^\p{Lu}/u.test(m) && /^\p{Ll}/u.test(v) ? v[0].toUpperCase() + v.slice(1) : v;
  };
  function tr(s) {
    const hold = [];
    let r = s.replace(PROTECT, m => { hold.push(m); return `\u0001${hold.length - 1}\u0002`; });
    RULES.forEach(([re, fn]) => { r = r.replace(re, fn); });
    r = r.replace(PHRASE, m => cap(m, MAP.get(m.toLowerCase().replace(/\s+/g, ' ')) ?? m));
    // jamak/tunggal setelah angka (kata sudah diterjemahkan oleh kamus)
    r = r.replace(/(\d+) (station|detector|point|measurement|finding|hour|day)s?\b/g, (m, n, w) => plural(n, w, w + 's'));
    r = r.replace(/(\d),(\d)/g, '$1.$2');
    return r.replace(/\u0001(\d+)\u0002/g, (m, i) => hold[i]);
  }

  let lang = 'id';
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'id') lang = s; } catch (e) { /* abaikan */ }
  const cache = new Map();
  const t = s => {
    if (lang !== 'en' || typeof s !== 'string' || !/[A-Za-z]|\d,\d/.test(s)) return s;
    let r = cache.get(s);
    if (r === undefined) {
      const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
      r = m[1] + tr(m[2]) + m[3];
      if (cache.size > 6000) cache.clear();
      cache.set(s, r);
    }
    return r;
  };

  // ---- Penerjemah DOM
  const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
  const ATTR_SEL = ATTRS.map(a => `[${a}]`).join(',');
  const texts = new WeakMap();   // node -> { src, out }
  const attrs = new WeakMap();   // element -> { attr: { src, out } }
  const skip = n => { const p = n.parentElement; return !p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest('.langsel,[translate="no"]'); };
  function doText(n) {
    if (skip(n)) return;
    const v = n.nodeValue, rec = texts.get(n);
    if (rec && v === rec.out) return;
    const out = t(v);
    texts.set(n, { src: v, out });
    if (out !== v) n.nodeValue = out;
  }
  function doAttr(el, a) {
    if (el.closest('.langsel,[translate="no"]')) return;
    const v = el.getAttribute(a); if (v == null) return;
    let m = attrs.get(el); if (!m) { m = {}; attrs.set(el, m); }
    if (m[a] && v === m[a].out) return;
    const out = t(v);
    m[a] = { src: v, out };
    if (out !== v) el.setAttribute(a, out);
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) doText(n);
    const els = root.matches && root.matches(ATTR_SEL) ? [root] : [];
    root.querySelectorAll(ATTR_SEL).forEach(e => els.push(e));
    els.forEach(e => ATTRS.forEach(a => { if (e.hasAttribute(a)) doAttr(e, a); }));
  }
  function restore() {
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const r = texts.get(n); if (r && n.nodeValue === r.out) n.nodeValue = r.src; }
    document.querySelectorAll(ATTR_SEL).forEach(e => {
      const m = attrs.get(e); if (!m) return;
      ATTRS.forEach(a => { if (m[a] && e.getAttribute(a) === m[a].out) e.setAttribute(a, m[a].src); });
    });
  }
  const obs = new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'childList') r.addedNodes.forEach(walk);
      else if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttr(r.target, r.attributeName);
    }
    obs.takeRecords();
  });
  const OPTS = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS };

  // ---- Pemilih bahasa
  function mount() {
    const html = `<div class="langsel" role="group" aria-label="Bahasa / Language">
      <button type="button" data-lang="id" lang="id" title="Bahasa Indonesia" aria-label="Bahasa Indonesia">ID</button>
      <button type="button" data-lang="en" lang="en" title="English" aria-label="English">EN</button></div>`;
    [document.getElementById('login'), document.querySelector('.top')].forEach(host => {
      if (!host || host.querySelector('.langsel')) return;
      host.insertAdjacentHTML('beforeend', html);
      host.querySelector('.langsel').addEventListener('click', e => {
        const b = e.target.closest('button[data-lang]'); if (b) api.setLang(b.dataset.lang);
      });
    });
    mark();
  }
  function mark() {
    document.querySelectorAll('.langsel button').forEach(b => {
      const on = b.dataset.lang === lang;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('on', on);
    });
  }

  const api = window.I18N = {
    get lang() { return lang; },
    t,
    setLang(next) {
      if (next !== 'en' && next !== 'id') return;
      if (next === lang) { mark(); return; }
      try { localStorage.setItem(KEY, next); } catch (e) { /* abaikan */ }
      obs.disconnect();
      if (lang === 'en') restore();
      lang = next; cache.clear();
      document.documentElement.lang = lang;
      if (lang === 'en') { walk(document.documentElement); obs.takeRecords(); obs.observe(document.documentElement, OPTS); }
      mark();
      document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
    },
  };
  function boot() {
    mount();
    document.documentElement.lang = lang;
    if (lang === 'en') { walk(document.documentElement); obs.takeRecords(); obs.observe(document.documentElement, OPTS); }
  }
  // dijalankan setelah seluruh skrip (termasuk app.js) dimuat, supaya semua elemen sudah ada
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

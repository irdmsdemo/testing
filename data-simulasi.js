// DATA SIMULASI - dibuat acak untuk melihat tampilan. BUKAN data pengukuran.
// Nilai dosis, baterai, status, pengguna: rekaan. Nama stasiun AT-01 dan AT-02 hanya label; koordinat perkiraan.
// Nanti file ini diganti oleh data dari Laravel API.
(function () {
  let seed = 20260131;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const HOUR = 3600e3;
  const SYNC = Date.UTC(2026, 0, 31, 5, 0); // 31 Jan 2026 12:00 WIB (tetap)
  const HOURS = 30 * 24;

  // Dua stasiun contoh. ID dan nama mengikuti stasiun yang Anda sebut; koordinat PERKIRAAN; semua angkanya rekaan.
  // Stasiun lain (ID SARA2110 dst) berasal dari file IRIX yang diimpor lewat menu Impor.
  const defs = [
    { id: 'AT-01', name: 'St.Meteo.Kls.I.Supadio.Pontianak', region: 'Kalimantan', lat: -0.15, lon: 109.40, delay: 0, battery: 12.8, photo: 'foto-at-01-profil.jpg' },
    { id: 'AT-02', name: 'BRIN KSE Achmad Baiquni Yogyakarta', region: 'Jawa', lat: -7.77, lon: 110.41, delay: 5, battery: 11.3 }
  ];
  const stations = defs.map(def => {
    const base = 0.07 + rand() * 0.07;
    const history = [];
    for (let h = HOURS - 1; h >= def.delay; h--) {
      const missing = rand() < 0.01;
      if (missing && h !== def.delay) continue;
      let value = base + Math.sin(((HOURS - h) % 24) / 24 * 2 * Math.PI) * 0.006 + (rand() - 0.5) * 0.012;
      if (rand() < 0.002) value += 0.05 + rand() * 0.05; // lonjakan rekaan
      history.push([SYNC - h * HOUR, +(value * 1000).toFixed(1)]); // nSv/h
    }
    return { photo: def.photo, id: def.id, name: def.name, region: def.region, lat: def.lat, lon: def.lon, battery: def.battery, history };
  });

  // Parameter tambahan per stasiun. Daftar parameter ini CONTOH, nanti disesuaikan dengan database asli.
  let seed2 = 7654321;
  const rand2 = () => (seed2 = (seed2 * 48271) % 2147483647) / 2147483647;
  stations.forEach(s => {
    const wibHour = t => new Date(t + 7 * HOUR).getUTCHours();
    const series = make => s.history.map(([t]) => [t, make(t)]);
    s.params = {
      battery: s.battery == null ? [] : series(() => +(s.battery + (rand2() - 0.5) * 0.12).toFixed(2)),
      temp: series(t => +(28 + 4 * Math.sin((wibHour(t) - 8) / 24 * 2 * Math.PI) + (rand2() - 0.5)).toFixed(1)),
      rain: series(() => rand2() < 0.06 ? +(rand2() * 8).toFixed(1) : 0)
    };
    // nilai terakhir disamakan dengan angka baterai di daftar dan alarm
    if (s.params.battery.length) s.params.battery[s.params.battery.length - 1][1] = s.battery;
  });

  window.RDMS_SIM = {
    syncTime: SYNC,
    periodHours: HOURS,
    unit: 'nSv/h',
    stations,
    users: [
      ['admin.simulasi', 'Administrator', 'Aktif'],
      ['operator.simulasi', 'Operator', 'Aktif'],
      ['analis.simulasi', 'Analyst', 'Aktif'],
      ['viewer.simulasi', 'Viewer', 'Nonaktif']
    ],
    audit: [
      [SYNC - 1 * HOUR, 'operator.simulasi', 'Mengunduh laporan CSV'],
      [SYNC - 3 * HOUR, 'admin.simulasi', 'Mengubah peran pengguna'],
      [SYNC - 26 * HOUR, 'analis.simulasi', 'Melihat data AT-01']
    ]
  };
})();

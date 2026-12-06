# I-RDMS — prototipe tampilan (DATA SIMULASI)

Prototipe tampilan dashboard pemantauan radiasi. **Seluruh angka, status, stasiun (AT-01, AT-02, SARA2110–SARA2112), foto, dan pengguna adalah rekaan** — bukan data operasional dan bukan penilaian keselamatan radiasi. Tidak terhubung ke database atau server apa pun.

- Situs statis (HTML + JavaScript), tanpa proses build dan tanpa server.
- Login hanya tiruan: nama pengguna berawalan `admin`, kata sandi bebas. Jangan memasukkan kata sandi asli.
- Peta dasar (OpenStreetMap/Esri) membutuhkan internet.
- Data hasil impor IRIX/KML hanya disimpan di browser pengguna.

## Menjalankan secara lokal

```
php -S localhost:8082 -t .
```

lalu buka http://localhost:8082 (fitur "Pakai contoh" memerlukan server lokal).

## Status

Prototipe untuk menilai rancangan tampilan sebelum pengembangan sistem sebenarnya. Pembaca IRIX belum diuji dengan file asli vendor; KMZ belum didukung; spektrum dan identifikasi nuklida adalah simulasi.

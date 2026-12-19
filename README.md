# TuJu+ Malaysia — Aplikasi Navigasi Pintar

Projek aplikasi web mudah alih interaktif berasaskan HTML5, CSS3, JavaScript dan Leaflet (tanpa perlu Node.js atau *build step*).

## Struktur Fail Projek

- `index.html` — Struktur antara muka utama aplikasi TuJu+.
- `styles.css` — Gaya mod gelap TuJu, bingkai telefon/paparan lebar, peta bangunan/rumah, HUD navigasi, dan *bottom sheet*.
- `data.js` — Data lokasi seluruh Malaysia (bandar utama semua negeri, R&R PLUS/LPT, kamera AWAS, zon banjir/tutup jalan, laporan komuniti, dan kenalan).
- `map.js` — Enjin peta interaktif Leaflet dengan 3 mod latar belakang: **Rumah (Gelap)**, **Rumah (Terang)**, dan **Satelit (Foto)**.
- `voice.js` — Enjin navigasi suara pintar menggunakan Web Speech API & nada amaran Web Audio API.
- `app.js` — Logik utama aplikasi (carian tempat seluruh Malaysia melalui Nominatim, laluan pintar OSRM, laporan trafik komuniti, perkongsian lokasi langsung, dan maklum balas pengguna).
- `vendor/` — Pustaka `leaflet.css` dan `leaflet.js` secara tempatan.
- `server.ps1` — Pelayan web tempatan PowerShell (`http://localhost:8765/`) lengkap dengan proksi jubin peta, carian alamat (`/api/geocode`), dan laluan memandu (`/api/route`).

## Cara Buka & Jalankan di VS Code

1. Buka **VS Code**.
2. Pilih **File → Open Folder...** dan pilih folder:
   `C:\Users\Asus\.gemini\antigravity\scratch\tuju-app`
3. Buka terminal di VS Code (`Ctrl + ~`), kemudian jalankan pelayan tempatan:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1
   ```
4. Buka pelayar web dan pergi ke:
   `http://localhost:8765/`

> **Nota:** Anda juga boleh membuka `index.html` terus atau menggunakan sambungan *Live Server* di VS Code (apabila tidak melalui `server.ps1`, carian & peta akan terus menghubungi OpenStreetMap & OSRM secara langsung).

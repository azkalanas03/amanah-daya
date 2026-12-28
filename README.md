# AMANAH-DAYA Web V2.0 — Islamic Energy Pavilion

**Dinda Restu Lailya — Universitas Islam Negeri Salatiga** · MSE 2026/2027, Subtema 1

Keputusan DG-WEB-AMANAH-02: WEB-D04 B, D05 B, D06 B, D07 B, D08 B.
Paket situs statis. Seluruh library rendering berada di folder vendor; tidak ada backend, database atau layanan API eksternal. Tidak ada tracking.

## Deploy GitHub → Vercel

1. Ekstrak ZIP. **Upload seluruh isi ZIP** (index.html, style.css, app.js, engine.js, scenes.js, folder vendor/, assets/, qa/, serta vercel.json) ke root repository GitHub baru. Jangan hanya upload index.html.
2. Di Vercel, import repository tersebut. Framework Preset: Other; Root Directory: ./; Build Command kosong; Output Directory: root/default situs statis.
3. Deploy. Pastikan halaman web dapat dimuat melalui HTTPS.
4. Untuk membuka lokal, jalankan server statis, misalnya `python -m http.server 8000` dari folder hasil ekstraksi, lalu buka `http://localhost:8000`. Membuka index.html dengan file:// tidak dianjurkan karena ES modules/import map membutuhkan konteks HTTP.

Mode ringan: tambahkan `?light=1` pada alamat atau klik tautan di footer; kontrol numerik tetap aktif ketika perangkat tidak mendukung WebGL. Pada layar sentuh, mode orbit mengutamakan swipe mendatar sementara scroll vertikal tetap bisa dilakukan. Gunakan tombol reset kamera untuk mengembalikan sudut awal.

## Isi dan batas model
- Masjid, sel PV, DSRC, jalur daya, uji beban, timbangan SERM, dan perbandingan dua masjid dirender melalui Seven WebGL scenes dengan Three.js, material standar 3D PBR, geometri prosedural, pencahayaan, dan partikel. GSAP untuk animasi komponen serta timbangan.
- Daya PV edukatif 500 Wp, G, sudut datang, faktor suhu −0,4%/°C; bukan data cuaca lokasi dan bukan bagian model SERM malam. Indikator SOC hero ilustratif.
- Power Path Challenge adalah simulasi topologi dengan asumsi energi dan verifikasi cukup. Pompa tetap AC. Tidak menyatakan transfer tanpa putus.
- SERM: port JavaScript dari path_eval.py DG-08N-R. 128 rencana; 4 jam, 16 interval; seleksi sebelum layanan. Konteks SOC dan SOH yang tersedia mengikuti kisi model. Loaded Path Verification port dari path_proof.py. Data penelitian bersifat sintetis. Model visual adalah ilustrasi arsitektur konseptual, bukan desain perangkat siap fabrikasi.
- Bukti numerik berasal dari arsip DG-08N-R; ringkasannya tersedia di assets/. Pengujian paritas tercatat di qa/.
- Naskah dan website V1.0 tidak diubah. Tidak ada penerbitan atau pengiriman ke panitia oleh asisten.

## Library pihak ketiga
- Three.js r170 (0.170.0), OrbitControls, RoomEnvironment, MIT; lihat vendor/LICENSE-three.txt.
- GSAP 3.12.5, GreenSock; header hak cipta dan tautan lisensi tetap berada di vendor/gsap.min.js.
Semua geometri 3D dibuat prosedural untuk AMANAH-DAYA. Tidak ada aset yang diambil dari NAPASVOLT.

## Uji yang dilakukan
Lihat qa/QA_REPORT.md. Uji menggunakan Chromium headless dengan WebGL software renderer; viewport desktop dan emulasi ponsel, bukan ponsel fisik. Performa FPS pada berbagai perangkat dan deployment Vercel aktual belum diuji.

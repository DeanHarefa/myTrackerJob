# MyTracker Job Application Capture

Extension Manifest V3 untuk menangkap konfirmasi lamaran di Jobstreet,
LinkedIn, Dealls, dan Kalibrr. Extension hanya mencatat lamaran baru setelah
mendeteksi konfirmasi; riwayat pekerjaan di halaman Applied Jobs Jobstreet
tidak diimpor. Extension tidak mengirim lamaran atas nama Anda.

## Instalasi lokal

1. Buka `chrome://extensions` (atau `edge://extensions`) dan aktifkan
   **Developer mode**.
2. Pilih **Load unpacked** lalu pilih folder `browser-extension`.
3. Buka pengaturan extension dan masukkan origin halaman MyTracker, contohnya
   `http://localhost:3000`. Berikan izin akses yang diminta.
4. Login ke MyTracker dan buka halaman Job Tracker.
5. Setelah sukses apply pada salah satu situs yang didukung, lamaran akan
   tersimpan di extension. Jika popup menunjukkan lamaran menunggu, klik
   **Buka Job Tracker** untuk menyinkronkannya.

Extension membaca judul/posisi dan perusahaan dari structured data atau elemen
halaman yang tersedia. Jika situs mengubah struktur atau teks konfirmasi,
deteksi mungkin perlu disesuaikan.

Setelah mengubah kode extension, klik **Reload** pada kartu extension di
`chrome://extensions`, lalu refresh halaman situs lowongan yang sedang dibuka.

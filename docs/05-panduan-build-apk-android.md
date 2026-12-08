# 05. Panduan Build APK Android (Tanpa Android Studio)

Aplikasi **Kawal PKPP** dibungkus dengan **Capacitor Android** (`id.bawaslu.kawalpkpp`) dan dikompilasi menjadi berkas **`.apk`** melalui **GitHub Actions** di cloud, sehingga Anda tidak perlu menginstal Android Studio (~10+ GB) di laptop.

Seluruh isi aplikasi (961 pasal/kutipan, 7 domain materi, kuis, kasus, flashcard, dan checklist) ikut tertanam di dalam `.apk` dan dapat berjalan **100% offline** di HP Android.

---

## Cara Menghasilkan & Mengunduh APK

1. **Buat repositori baru di GitHub** (disarankan set sebagai **Private** agar tetap pribadi).
2. **Inisialisasi Git dan unggah proyek** dari folder `d:\Aplikasi Drilling Jabatan PKPP` di PowerShell/Terminal:
   ```powershell
   git init -b main
   git add .
   git commit -m "Setup Kawal PKPP + Capacitor Android"
   git remote add origin https://github.com/<USERNAME>/<NAMA-REPO>.git
   git push -u origin main
   ```
   *(Berkas PDF sumber di `sources/*.pdf` otomatis dikecualikan oleh `.gitignore` agar unggahan ringan, sementara seluruh hasil ekstraksi JSON tetap ikut ter-commit.)*

3. **Jalankan & pantau build di GitHub:**
   - Buka repositori Anda di browser → klik tab **Actions**.
   - Workflow **Build Android APK (Kawal PKPP)** berjalan otomatis setiap kali Anda melakukan `push` ke `main`, atau bisa dipicu kapan saja lewat tombol **Run workflow**.
4. **Unduh berkas APK:**
   - Setelah workflow selesai bercentang hijau (~2–4 menit), klik run tersebut → gulir ke bagian **Artifacts** di bagian bawah → unduh **`kawal-pkpp-debug-apk`**.
   - Ekstrak file zip tersebut untuk mendapatkan **`kawal-pkpp-debug.apk`**, lalu kirim ke HP Android dan pasang *(izinkan pemasangan aplikasi dari sumber tidak dikenal sekali saat diminta Android)*.

---

## Pembaruan Konten & Mode Rilis

- **Setiap kali Anda menambah domain atau mengedit materi:** cukup jalankan `git add .`, `git commit -m "..."`, dan `git push` — GitHub Actions akan langsung membangun APK versi terbaru.
- **Menjalankan mode desktop/web di laptop tetap sama:** gunakan [mulai-kawal-pkpp.bat](file:///d:/Aplikasi%20Drilling%20Jabatan%20PKPP/mulai-kawal-pkpp.bat) di `http://localhost:5185`.
- **Jika nanti ingin dibagikan ke rekan PKPP lain (Signed Release APK):** buat berkas keystore (`.jks`) secara lokal, simpan ke **GitHub Repository Secrets**, lalu jalankan `./gradlew assembleRelease` di workflow.

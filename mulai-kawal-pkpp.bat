@echo off
title Kawal PKPP — Server Lokal
cd /d "%~dp0"

echo ==================================================
echo   Kawal PKPP — Menjalankan Server Pengujian Lokal
echo ==================================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js / npm belum terpasang di komputer ini.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Memasang dependensi pertama kali...
  call npm install
  if errorlevel 1 (
    echo [ERROR] Gagal menjalankan npm install.
    pause
    exit /b 1
  )
)

echo Membuka http://localhost:5185 di browser...
echo Untuk membuka di HP (satu Wi-Fi), gunakan alamat "Network" di bawah.
echo Tekan Ctrl+C untuk menghentikan server.
echo.

call npm run dev -- --host --open
pause

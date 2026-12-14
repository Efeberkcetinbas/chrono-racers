@echo off
setlocal
cd /d "%~dp0"
curl.exe --noproxy "*" -fsS --max-time 3 http://127.0.0.1:4174/ 2>nul | findstr /C:"<title>CHRONO RACERS" >nul
if not errorlevel 1 (
  echo CHRONO RACERS hazir: http://127.0.0.1:4174/
  if /i not "%BROWSER%"=="none" start "" "http://127.0.0.1:4174/"
  exit /b 0
)
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js ve npm bulunamadi. Once https://nodejs.org adresinden Node.js LTS kurun.
  pause
  exit /b 1
)
if not exist "node_modules\socket.io-client" (
  echo Bagimliliklar kuruluyor...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo CHRONO RACERS baslatiliyor: http://127.0.0.1:4174/
call npm run dev -- --host 127.0.0.1 --port 4174 --strictPort --open
if errorlevel 1 pause
endlocal

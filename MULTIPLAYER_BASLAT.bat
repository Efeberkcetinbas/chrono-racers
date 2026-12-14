@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
 echo Node.js 22.12+ ve npm gerekli.
 pause
 exit /b 1
)
if not exist "node_modules\socket.io" (
 call npm ci
 if errorlevel 1 exit /b 1
)
echo CHRONO RACERS 1.2 http://127.0.0.1:4174/
curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:4174/ 2>nul | findstr /C:"<title>CHRONO RACERS" >nul
if not errorlevel 1 (
 if /i not "%BROWSER%"=="none" start "" "http://127.0.0.1:4174/"
 curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:3001/health 2>nul | findstr /C:"protocol" >nul
 if not errorlevel 1 exit /b 0
 call npm run dev:server
 exit /b
)
call npm run dev:online
if errorlevel 1 pause
endlocal

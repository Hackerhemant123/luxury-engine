@echo off
setlocal
set "APP_DIR=E:\Zane-44\luxury-engine"
set "APP_URL=http://localhost:3000"
if not defined NGROK_URL if exist "%APP_DIR%\.env" (
  for /f "usebackq tokens=1,* delims==" %%A in ("%APP_DIR%\.env") do (
    if /i "%%~A"=="NGROK_URL" set "NGROK_URL=%%~B"
  )
)

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
  echo Luxury Engine Server is already running.
) else (
  echo Starting Luxury Engine Server...
  start "Luxury Engine Server" cmd /k "cd /d "%APP_DIR%" && npm start"
  timeout /t 2 /nobreak >nul
)

if "%NGROK_URL%"=="" (
  echo NGROK_URL is not set in .env. Continuing without ngrok.
) else (
  tasklist /FI "IMAGENAME eq ngrok.exe" 2>nul | find /I "ngrok.exe" >nul 2>&1
  if %errorlevel%==0 (
    echo ngrok tunnel is already running.
  ) else (
    echo Starting ngrok tunnel on port 3000...
    start "Luxury Engine Tunnel" cmd /k "ngrok http 3000 --url %NGROK_URL%"
  )
)

start "" "%APP_URL%"
exit /b 0

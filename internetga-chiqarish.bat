@echo off
chcp 65001 >nul
cd /d "%~dp0bot"

echo.
echo ========================================
echo   OXFORD — Internetga vaqtincha chiqarish
echo   (kompyuter yoniq bo'lishi kerak)
echo ========================================
echo.

where ngrok >nul 2>&1
if errorlevel 1 (
  echo [!] ngrok topilmadi.
  echo.
  echo 1. https://ngrok.com dan ro'yxatdan o'ting
  echo 2. ngrok.exe ni yuklab oling
  echo 3. ngrok authtoken YOUR_TOKEN
  echo 4. Bu faylni qayta ishga tushiring
  echo.
  pause
  exit /b 1
)

echo Avval server ishga tushirilgan bo'lishi kerak!
echo Boshqa terminalda: cd bot ^&^& npm start
echo.
timeout /t 3 >nul

echo Internet havolasi yaratilmoqda...
start "" cmd /k "cd /d %~dp0bot && npm start"
timeout /t 5 >nul
ngrok http 3000

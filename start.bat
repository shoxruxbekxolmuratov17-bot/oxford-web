@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".env" (
  if exist "bot.env" (
    echo bot.env topildi — .env ga nusxalanmoqda...
    copy bot.env .env >nul
  ) else (
    echo.
    echo [!] bot\.env topilmadi!
    echo     bot\.env.example ni nusxalab .env qiling va token kiriting.
    echo.
    copy .env.example .env >nul 2>&1
    notepad .env
    pause
    exit /b 1
  )
)

if not exist "node_modules\" (
  echo Paketlar o'rnatilmoqda...
  call npm install
)

echo.
echo Port 3000 tekshirilmoqda...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000.*LISTENING"') do (
  echo Eski server to'xtatilmoqda PID=%%a
  taskkill /PID %%a /F >nul 2>&1
)

echo.
echo Oxford bot va server ishga tushmoqda...
echo Brauzer: http://localhost:3000
echo.
call npm start

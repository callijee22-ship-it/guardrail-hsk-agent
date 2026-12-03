@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 20 이상을 설치한 다음 다시 실행하세요.
  pause
  exit /b 1
)
echo Guardrail 로컬 데모
echo 브라우저에서 http://127.0.0.1:4173 을 여세요.
echo 종료하려면 이 창에서 Ctrl+C를 누르세요.
node scripts\serve.mjs
pause

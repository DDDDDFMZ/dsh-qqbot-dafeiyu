@echo off
chcp 65001 >nul
title QQ Bot - refresh
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\qqbot-ctl.ps1" -Action refresh -Open
if errorlevel 1 (
  echo.
  echo [FAILED] See logs\qqbot-server.err.log
) else (
  echo.
  echo Done. You may close this window.
)
if not "%QQBOT_NO_PAUSE%"=="1" pause
endlocal

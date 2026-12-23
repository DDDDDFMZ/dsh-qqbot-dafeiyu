@echo off
chcp 65001 >nul
title QQ Bot - stop
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\qqbot-ctl.ps1" -Action stop
if errorlevel 1 (
  echo.
  echo [FAILED] See logs\qqbot-server.err.log
) else (
  echo.
  echo QQ Bot stopped.
)
if not "%QQBOT_NO_PAUSE%"=="1" pause
endlocal

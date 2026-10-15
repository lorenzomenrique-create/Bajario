@echo off
REM Lanzador directo para Windows (no requiere cambiar la ExecutionPolicy del sistema).
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0open-android.ps1" %*
exit /b %ERRORLEVEL%

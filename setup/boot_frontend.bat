@echo off
setlocal
cd /d "%~dp0..\frontend"
if not exist node_modules ( echo [formlingo] window packages missing, run formlingo.bat install & exit /b 1 )
call npm run dev
exit /b %ERRORLEVEL%

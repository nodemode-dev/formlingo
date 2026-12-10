@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0..\backend"
if not exist venv\Scripts\python.exe ( echo [formlingo] engine venv missing, run formlingo.bat install 1>&2 & exit /b 1 )
"venv\Scripts\python.exe" formlingo_engine.py cli %*
exit /b %ERRORLEVEL%

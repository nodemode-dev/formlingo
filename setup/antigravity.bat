@echo off
setlocal EnableExtensions DisableDelayedExpansion
if not defined FORMLINGO_CALLER_DIR set "FORMLINGO_CALLER_DIR=%CD%"
cd /d "%~dp0.."
if not exist backend\venv\Scripts\python.exe ( echo [formlingo] error: engine venv missing, run formlingo.bat install 1>&2 & exit /b 1 )
"backend\venv\Scripts\python.exe" setup\agent_launch.py antigravity %*
exit /b %ERRORLEVEL%

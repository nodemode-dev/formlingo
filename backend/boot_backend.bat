@echo off
setlocal
cd /d "%~dp0"
if not exist venv\Scripts\activate.bat ( echo [formlingo] backend venv missing, run formlingo.bat install & exit /b 1 )
call venv\Scripts\activate.bat
if not defined FORMLINGO_HOST set "FORMLINGO_HOST=127.0.0.1"
if not defined FORMLINGO_PORT set "FORMLINGO_PORT=8430"
if "%FORMLINGO_PORT%"=="5430" goto :clash
if "%FORMLINGO_PORT%"=="5431" goto :clash
python -c "import socket; socket.socket().bind(('127.0.0.1', int('%FORMLINGO_PORT%')))" 2>nul || goto :taken
set "WATCH="
if "%FORMLINGO_RELOAD%"=="1" set "WATCH=--reload --reload-dir app"
if /i "%~1"=="--reload" set "WATCH=--reload --reload-dir app"
uvicorn app.main:app %WATCH% --host %FORMLINGO_HOST% --port %FORMLINGO_PORT%
exit /b %ERRORLEVEL%
:clash
echo [formlingo] error: FORMLINGO_PORT is %FORMLINGO_PORT%, a port the window takes: 5430 for the window, 5431 for its preview. Unset FORMLINGO_PORT to use 8430, or set it to another free port.
exit /b 1
:taken
echo [formlingo] error: port %FORMLINGO_PORT%, the engine's, is taken by another program or is not a port number. Stop that program, or set FORMLINGO_PORT to a free port.
exit /b 1

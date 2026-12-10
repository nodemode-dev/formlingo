@echo off
setlocal
cd /d "%~dp0.."
if not exist frontend\dist\index.html ( call setup\build_frontend.bat || exit /b 1 )
set "FORMLINGO_DIST=%cd%\frontend\dist"
cd backend
if not exist venv\Scripts\activate.bat ( echo [formlingo] engine venv missing, run formlingo.bat install & exit /b 1 )
call venv\Scripts\activate.bat
if not defined FORMLINGO_PORT set "FORMLINGO_PORT=8360"
python -c "import socket; socket.socket().bind(('127.0.0.1', int('%FORMLINGO_PORT%')))" 2>nul || goto :taken
echo [formlingo] serving http://127.0.0.1:%FORMLINGO_PORT%
python -m uvicorn app.main:app --host 127.0.0.1 --port %FORMLINGO_PORT%
exit /b %ERRORLEVEL%
:taken
echo [formlingo] error: port %FORMLINGO_PORT%, the engine's, is taken by another program or is not a port number. Stop that program, or set FORMLINGO_PORT to a free port.
exit /b 1

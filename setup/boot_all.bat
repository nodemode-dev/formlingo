@echo off
setlocal
cd /d "%~dp0.."
if not defined FORMLINGO_PORT set "FORMLINGO_PORT=8430"
if "%FORMLINGO_PORT%"=="5430" goto :clash
if "%FORMLINGO_PORT%"=="5431" goto :clash
start "FormLingo engine" cmd /k "cd /d %cd% && setup\boot_backend.bat"
start "FormLingo frontend" cmd /k "cd /d %cd% && setup\boot_frontend.bat"
echo [formlingo] frontend http://localhost:5430 and engine http://127.0.0.1:%FORMLINGO_PORT%
exit /b 0
:clash
echo [formlingo] error: FORMLINGO_PORT is %FORMLINGO_PORT%, a port the window takes: 5430 for the window, 5431 for its preview. Unset FORMLINGO_PORT to use 8430, or set it to another free port.
exit /b 1

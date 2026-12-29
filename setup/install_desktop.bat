@echo off
setlocal
cd /d "%~dp0..\backend"
if not exist venv\Scripts\activate.bat ( echo [formlingo] engine venv missing, run formlingo.bat install & exit /b 1 )
call venv\Scripts\activate.bat
if exist requirements_desktop.txt ( python -m pip install -r requirements_desktop.txt || exit /b 1 ) else ( python -m pip install pyinstaller==6.22.3 || exit /b 1 )
call "%~dp0install_models.bat" || exit /b 1
call "%~dp0build_lgpl_av.bat" "%cd%\venv\Scripts\python.exe" || exit /b 1
where cargo >nul 2>nul || ( echo [formlingo] Rust is not installed, get it from https://rustup.rs & exit /b 1 )
if not exist ..\frontend\node_modules\.bin\tauri.cmd ( call ..\setup\install_frontend.bat || exit /b 1 )
echo [formlingo] desktop toolchain ready
exit /b 0

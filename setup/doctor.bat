@echo off
setlocal
cd /d "%~dp0.."
set "FAIL=0"
if not defined FORMLINGO_PORT set "FORMLINGO_PORT=8430"
where node >nul 2>nul && ( echo   ok     node ) || ( echo   FAIL   node, Node 22.12 or newer is required & set "FAIL=1" )
where npm >nul 2>nul && ( echo   ok     npm ) || ( echo   FAIL   npm & set "FAIL=1" )
where py >nul 2>nul && ( echo   ok     python launcher ) || ( where python >nul 2>nul && ( echo   ok     python ) || ( echo   FAIL   Python 3.12 or newer is required & set "FAIL=1" ) )
if exist backend\venv\Scripts\activate.bat ( echo   ok     engine venv ) else ( echo   warn   engine venv, run formlingo.bat install )
if exist frontend\node_modules ( echo   ok     frontend node_modules ) else ( echo   warn   frontend deps, run formlingo.bat install )
where cargo >nul 2>nul && ( echo   ok     rust for desktop builds ) || ( echo   warn   rust, desktop builds need https://rustup.rs )
if exist frontend\node_modules\.bin\tauri.cmd ( echo   ok     tauri command line ) else ( echo   warn   tauri command line, desktop builds need formlingo.bat install-desktop )
if not exist backend\venv\Scripts\python.exe ( echo   warn   pyinstaller, freezing the engine needs formlingo.bat install-desktop ) else ( "backend\venv\Scripts\python.exe" -m PyInstaller --version >nul 2>nul && ( echo   ok     pyinstaller in the engine venv ) || ( echo   warn   pyinstaller, freezing the engine needs formlingo.bat install-desktop ) )
if exist src-tauri\icons\icon.ico ( echo   ok     desktop icons ) else ( echo   warn   desktop icons, src-tauri\icons has no icon.ico )
for %%p in (5430 5431 %FORMLINGO_PORT%) do (
  netstat -an | findstr /r /c:"127.0.0.1:%%p .*LISTENING" >nul && ( echo   warn   port %%p already in use ) || ( echo   ok     port %%p free )
)
set "SAID="
if exist backend\venv\Scripts\python.exe for /f "usebackq delims=" %%s in (`"backend\venv\Scripts\python.exe" -I -c "import json,urllib.request as u;h=json.load(u.urlopen('http://127.0.0.1:%FORMLINGO_PORT%/api/health',timeout=2));print('restart' if h.get('app')=='formlingo' and h.get('restart') else 'current')" 2^>nul`) do set "SAID=%%s"
if "%SAID%"=="restart" echo   warn   running engine, it started before its code last changed, so it runs the old code: restart it to use the new code
if "%SAID%"=="current" echo   ok     running engine runs the code on disk
if "%FORMLINGO_PORT%"=="5430" set "FAIL=1"
if "%FORMLINGO_PORT%"=="5431" set "FAIL=1"
if "%FORMLINGO_PORT%"=="5430" echo   FAIL   engine port, FORMLINGO_PORT is 5430, a port the window takes; unset it to use 8430, or set it to another free port
if "%FORMLINGO_PORT%"=="5431" echo   FAIL   engine port, FORMLINGO_PORT is 5431, a port the window takes; unset it to use 8430, or set it to another free port
if "%FAIL%"=="0" ( echo [formlingo] ready ) else ( echo [formlingo] fix the FAIL lines above )
exit /b %FAIL%

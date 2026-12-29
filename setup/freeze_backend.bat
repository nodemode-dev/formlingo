@echo off
setlocal
cd /d "%~dp0.."
set "ROOT=%cd%"
if not exist backend\venv\Scripts\activate.bat ( echo [formlingo] engine venv missing, run formlingo.bat install & exit /b 1 )
call backend\venv\Scripts\activate.bat
python -c "import PyInstaller" >nul 2>nul || ( echo [formlingo] PyInstaller missing, run formlingo.bat install-desktop & exit /b 1 )
if not exist frontend\dist\index.html ( call setup\build_frontend.bat || exit /b 1 )
cd backend
set "EXTRA="
python -c "import winpty" >nul 2>nul && set "EXTRA=--hidden-import winpty --collect-binaries winpty"
if exist "%ROOT%\backend\app\data" set EXTRA=%EXTRA% --add-data "%ROOT%\backend\app\data;app\data"
if "%LGPL_FFMPEG_PREFIX%"=="" set "LGPL_FFMPEG_PREFIX=%ROOT%\backend\.lgpl-ffmpeg"
python "%ROOT%\setup\check_lgpl_av.py" "%LGPL_FFMPEG_PREFIX%" || ( echo [formlingo] speech needs PyAV built against an LGPL FFmpeg, run formlingo.bat install-desktop & exit /b 1 )
python -c "import av" >nul 2>nul && set EXTRA=%EXTRA% --collect-binaries av
python -c "import faster_whisper" >nul 2>nul && set EXTRA=%EXTRA% --collect-data faster_whisper
python -c "import llama_cpp" >nul 2>nul && set EXTRA=%EXTRA% --collect-all llama_cpp
python "%ROOT%\setup\check_engine_libraries.py" || ( echo [formlingo] the models need the engine without Intel's libraries, run formlingo.bat install-desktop with Python 3.12 & exit /b 1 )
python -c "import ctranslate2" >nul 2>nul && set EXTRA=%EXTRA% --collect-binaries ctranslate2 --copy-metadata ctranslate2
python -c "import ctranslate2" >nul 2>nul || echo [formlingo] warning: the model runtimes are not installed, so this engine will not translate, hear or talk; run formlingo.bat install-models first
if exist build\pyinstaller rmdir /s /q build\pyinstaller
if exist dist-engine rmdir /s /q dist-engine
set "PYTHONPATH=%ROOT%\backend;%PYTHONPATH%"
pyinstaller --noconfirm --clean --onedir --name formlingo-engine --distpath dist-engine --workpath build\pyinstaller --specpath build\pyinstaller --add-data "%ROOT%\frontend\dist;frontend_dist" --add-data "%ROOT%\skills;skills" --add-data "%ROOT%\backend\app\models\pins.json;app\models" --add-data "%ROOT%\backend\app\learn\courses;app\learn\courses" --paths "%ROOT%\backend" --collect-submodules app --collect-submodules uvicorn %EXTRA% "%ROOT%\backend\formlingo_engine.py" || exit /b 1
if exist "%ROOT%\src-tauri\engine" rmdir /s /q "%ROOT%\src-tauri\engine"
xcopy /e /i /y /q dist-engine\formlingo-engine "%ROOT%\src-tauri\engine" >nul || exit /b 1
"%ROOT%\src-tauri\engine\formlingo-engine.exe" --selfcheck || exit /b 1
echo [formlingo] engine folder ready: %ROOT%\src-tauri\engine
exit /b 0

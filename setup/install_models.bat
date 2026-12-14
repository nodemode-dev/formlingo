@echo off
setlocal
cd /d "%~dp0..\backend"
if not exist venv\Scripts\activate.bat ( echo [formlingo] install the engine first: formlingo.bat install & exit /b 1 )
call venv\Scripts\activate.bat
python -m pip install --disable-pip-version-check -r requirements_models.txt || exit /b 1
echo [formlingo] model runtimes installed in backend\venv: translation, speech, meaning and the tutor. Models themselves are downloaded from the Models workspace.
exit /b 0

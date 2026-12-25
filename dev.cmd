@echo off
setlocal
cd /d "%~dp0"
python tools\build.py || goto fail
if /i "%~1"=="test" goto test
start "" "dist\C.N.E-acoustic-29.1.html"
exit /b 0
:test
python tests\builder.py || exit /b 1
node tests\physics.cjs || exit /b 1
set PYTHONUTF8=1
if not defined CHROMIUM_PATH set "CHROMIUM_PATH=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
.venv\Scripts\python.exe tests\browser.py --standard-only || exit /b 1
.venv\Scripts\python.exe tests\catalog.py || exit /b 1
.venv\Scripts\python.exe tests\languages.py || exit /b 1
exit /b 0
:fail
pause
exit /b 1

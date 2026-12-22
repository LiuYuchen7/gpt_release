@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python -c "import tkinter" >nul 2>nul
if not errorlevel 1 (
  python -X utf8 -B verify.py
) else (
  py -3 -X utf8 -B verify.py
)
if errorlevel 1 (echo FAILED) else (echo OK)
pause

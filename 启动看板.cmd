@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where pythonw.exe >nul 2>nul
if not errorlevel 1 (
  python -c "import tkinter,sqlite3" >nul 2>nul
  if not errorlevel 1 (
    start "" pythonw.exe -X utf8 "%~dp0desk.py"
    exit /b
  )
)
where pyw.exe >nul 2>nul
if not errorlevel 1 (
  py -3 -c "import tkinter,sqlite3" >nul 2>nul
  if not errorlevel 1 (
    start "" pyw.exe -3 -X utf8 "%~dp0desk.py"
    exit /b
  )
)
where python.exe >nul 2>nul
if not errorlevel 1 (
  python -X utf8 "%~dp0desk.py"
  if errorlevel 1 pause
  exit /b
)
echo Python 3 with Tkinter is required. Please read README.md.
pause

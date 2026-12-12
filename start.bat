@echo off
setlocal
cd /d "%~dp0"
title Hirebase launcher

if not exist "backend\venv\Scripts\python.exe" (
  echo First run detected - running setup...
  call setup.bat
)

if not exist "backend\venv\Scripts\python.exe" (
  echo [ERROR] Backend virtual environment was not created. Run setup.bat and check for errors.
  pause
  exit /b 1
)

REM ---- Backend (port 8000) ----
netstat -ano | findstr ":8000" | findstr "LISTENING" >nul
if %errorlevel%==0 (
  echo Backend is already running on port 8000 - skipping.
) else (
  echo Starting backend on http://localhost:8000 ...
  start "Hirebase Backend" /D "%~dp0backend" cmd /k "venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"
)

REM ---- Frontend (port 5173) ----
netstat -ano | findstr ":5173" | findstr "LISTENING" >nul
if %errorlevel%==0 (
  echo Frontend is already running on port 5173 - skipping.
) else (
  echo Starting frontend on http://localhost:5173 ...
  start "Hirebase Frontend" /D "%~dp0frontend" cmd /k "npm run dev"
)

echo Waiting for servers to start...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173

echo.
echo Both servers run in their own windows. Close them (or run stop.bat) to stop the app.
timeout /t 5 >nul

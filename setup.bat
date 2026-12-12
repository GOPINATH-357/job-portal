@echo off
setlocal
cd /d "%~dp0"
title Hirebase - First-time setup

echo ================================================
echo   Hirebase - first-time setup
echo ================================================

where python >nul 2>nul || (echo [ERROR] Python is not installed or not in PATH. & pause & exit /b 1)
where node   >nul 2>nul || (echo [ERROR] Node.js is not installed or not in PATH. & pause & exit /b 1)

echo.
echo [1/4] Backend: virtual environment and packages
cd backend
if not exist venv python -m venv venv
call venv\Scripts\activate
python -m pip install --upgrade pip >nul
pip install -r requirements.txt || (echo [ERROR] pip install failed. & pause & exit /b 1)

echo.
echo [2/4] Backend: .env file
if not exist .env (
  copy .env.example .env >nul
  echo A new .env file was created. Set DB_PASSWORD to your MySQL password
  echo and JWT_SECRET to a long random text, then save and close Notepad.
  notepad .env
) else (
  echo .env already exists - keeping it.
)

echo.
echo [3/4] Database: create tables and demo data
echo MySQL must be running now.
set /p SEED="Load demo data? (Y/N): "
if /i "%SEED%"=="Y" (
  python seed.py || (echo [ERROR] Seeding failed. Check MySQL is running and .env is correct. & pause & exit /b 1)
)
cd ..

echo.
echo [4/4] Frontend: npm packages
cd frontend
call npm install || (echo [ERROR] npm install failed. & pause & exit /b 1)
cd ..

echo.
echo Setup complete. Run start.bat to launch the app.
pause

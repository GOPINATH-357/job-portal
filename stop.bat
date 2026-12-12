@echo off
echo Stopping Hirebase servers...
taskkill /FI "WINDOWTITLE eq Hirebase Backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Hirebase Frontend*" /T /F >nul 2>nul
echo Done.
timeout /t 2 >nul

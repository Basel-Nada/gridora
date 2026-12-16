@echo off
setlocal
title Gridora
cd /d "%~dp0"

if not exist "%~dp0launcher\server.js" goto missing

node -v >nul 2>nul
if errorlevel 1 goto nonode

echo.
echo   Starting Gridora local server...
echo   Your browser will open on http://localhost:8123
echo   Keep this window open while you play. Close it to stop the server.
echo.

node "%~dp0launcher\server.js"
set RC=%ERRORLEVEL%
if not "%RC%"=="0" goto failed
exit /b 0

:missing
echo.
echo   File launcher\server.js is missing.
echo   Please unzip the whole folder again and keep all files together.
echo.
pause
exit /b 1

:failed
echo.
echo   The local server stopped with an error. Read the messages above.
echo   Common fix: close other Gridora windows, then run this file again.
echo.
pause
exit /b 1

:nonode
echo.
echo   Node.js is not installed on this computer.
echo   Download it from https://nodejs.org - pick the LTS version - then run this file again.
echo.
echo   You can still play alone without Node.js: just open index.html by double-click.
echo.
pause
exit /b 1

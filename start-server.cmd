@echo off
rem Double-click to serve the game on your local network. Close this window to stop.
cd /d "%~dp0"
node serve.js %*
pause

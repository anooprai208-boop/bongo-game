@echo off
title BONGO - Multiplayer Number Strategy Server
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
cd /d "%~dp0server"
start "" "http://localhost:3001"
node src/index.js
pause

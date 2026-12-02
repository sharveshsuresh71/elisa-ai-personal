@echo off
title ELISA AI Desktop
cd /d "%~dp0"
echo Installing / synchronizing Elisa dependencies (first run may take a few minutes)...
call npm install
if errorlevel 1 pause & exit /b 1
echo Building Elisa web interface...
call npm run build
if errorlevel 1 pause & exit /b 1
echo Starting Elisa desktop companion...
call npm run desktop

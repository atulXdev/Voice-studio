@echo off
cd /d "%~dp0"
node --use-system-ca server.cjs
if errorlevel 1 pause

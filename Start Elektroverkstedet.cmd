@echo off
rem Dobbeltklikk for å starte Elektroverkstedet i nettleseren.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  rem Uten Node: åpne filen direkte (alt virker, bortsett fra at lagringen er per fil)
  start "" "%~dp0studie.html"
  exit /b
)
start "" http://localhost:5180
node server.js

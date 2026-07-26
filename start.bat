@echo off
echo Starting SunoGov...
echo.

echo Starting frontend on :3000 (includes API routes)
start "SunoGov" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Server starting in a new window.
echo   Frontend: http://localhost:3000
echo   API:      http://localhost:3000/api
echo.
echo Close that window to stop the server.

@echo off
cd /d "%~dp0"
.venv\Scripts\activate
echo.
echo =================================
echo   🤖  Starting RON Web App...
echo =================================
echo.
uvicorn server:app --host 0.0.0.0 --port 8501 --reload
pause

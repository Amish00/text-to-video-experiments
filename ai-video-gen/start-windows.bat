@echo off
echo.
echo =============================================
echo   AI Video Generator - Quick Start (Windows)
echo =============================================
echo.

REM Check Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python 3.10+ from https://python.org
    pause
    exit /b 1
)

REM Check Node is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install from https://nodejs.org
    pause
    exit /b 1
)

echo [1/4] Creating Python virtual environment...
cd backend
if not exist venv (
    python -m venv venv
)
call venv\Scripts\activate.bat

echo [2/4] Installing Python packages (first time takes 5-10 min)...
pip install -r requirements.txt

echo [3/4] Starting backend server...
start "AI Video Backend" cmd /k "call venv\Scripts\activate.bat && python app.py"

echo [4/4] Installing frontend & starting...
cd ..\frontend
if not exist node_modules (
    npm install
)
start "AI Video Frontend" cmd /k "npm run dev"

echo.
echo =============================================
echo  Backend  : http://localhost:5000
echo  Frontend : http://localhost:5173
echo =============================================
echo.
echo Both servers started in separate windows.
echo Open http://localhost:5173 in your browser.
echo.
pause

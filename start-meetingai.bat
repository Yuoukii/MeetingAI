@echo off
setlocal
title MeetingAI Launcher

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "PYTHON=%BACKEND%\.venv\Scripts\python.exe"

echo ==========================================
echo          MeetingAI - Starting
echo ==========================================
echo.

if not exist "%PYTHON%" (
    echo [ERROR] Backend virtual environment was not found:
    echo %PYTHON%
    echo.
    echo Create it and install backend requirements first.
    pause
    exit /b 1
)

if not exist "%FRONTEND%\node_modules" (
    echo [ERROR] Frontend dependencies were not found.
    echo Run "npm install" inside the frontend folder first.
    pause
    exit /b 1
)

where ollama >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Ollama was not found in PATH.
    echo Install Ollama and make sure the "ollama" command is available.
    pause
    exit /b 1
)

echo [1/4] Checking Ollama...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$listener = Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue; if (-not $listener) { exit 1 }"
if errorlevel 1 (
    echo Starting Ollama service...
    start "MeetingAI - Ollama" cmd /k "ollama serve"
) else (
    echo Ollama is already running.
)

echo Waiting for Ollama API...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ready = $false; for ($i=0; $i -lt 30; $i++) { try { Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2 | Out-Null; $ready = $true; break } catch { Start-Sleep -Seconds 1 } }; if (-not $ready) { exit 1 }"
if errorlevel 1 (
    echo [ERROR] Ollama API did not become available.
    echo Check the Ollama window and try again.
    pause
    exit /b 1
)

echo Checking required model qwen2.5:7b...
ollama list | findstr /i "qwen2.5:7b" >nul
if errorlevel 1 (
    echo [ERROR] Model qwen2.5:7b is not installed.
    echo Run: ollama pull qwen2.5:7b
    pause
    exit /b 1
)

echo [2/4] Starting Backend...
start "MeetingAI - Backend" cmd /k "cd /d ""%BACKEND%"" && ""%PYTHON%"" -m uvicorn app.main:app --reload --port 8000"

echo [3/4] Starting Frontend...
start "MeetingAI - Frontend" cmd /k "cd /d ""%FRONTEND%"" && npm.cmd run dev"

echo [4/4] Waiting for Frontend...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ready = $false; for ($i=0; $i -lt 40; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { $ready = $true; break } } catch { Start-Sleep -Seconds 1 } }; if (-not $ready) { exit 1 }"

if errorlevel 1 (
    echo Frontend is still starting. Open http://localhost:5173 manually in a moment.
) else (
    start "" "http://localhost:5173"
)

echo.
echo MeetingAI startup commands have been launched.
echo Keep the Ollama, Backend, and Frontend windows open while using the app.
echo.
pause
endlocal

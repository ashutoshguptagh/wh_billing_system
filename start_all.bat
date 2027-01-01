@echo off
title WebTern Billing - Launcher
echo Starting WebTern Billing Services...

:: 1. Start FastAPI Backend
start "WebTern Backend (FastAPI)" /D "%~dp0backend" cmd /k "venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

:: 2. Start React/Vite Frontend
start "WebTern Frontend (Vite)" /D "%~dp0frontend" cmd /k "pnpm run dev"

:: 3. Start WhatsApp Service
start "WebTern WhatsApp Service" /D "%~dp0whatsapp-service" cmd /k "npm start"

echo All services launched in separate windows!

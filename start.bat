@echo off
title Discord Admin Superuser - Bot
color 0a

echo ====================================================
echo          STARTING DISCORD ADMIN SUPERUSER BOT
echo ====================================================
echo.

:: Check if Node.js is installed
node -v >nul 2>&1
if %errorlevel% neq 0 (
    color 0c
    echo [ERROR] Node.js is not installed on this system!
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b
)

:: Check if node_modules exists
if not exist node_modules (
    echo [INFO] Dependencies not found. Installing packages...
    npm install
    if %errorlevel% neq 0 (
        color 0c
        echo [ERROR] Failed to install packages!
        pause
        exit /b
    )
)

echo [INFO] Starting the bot...
echo.

node index.js

if %errorlevel% neq 0 (
    echo.
    color 0c
    echo [ERROR] Bot exited with an error. Check the message above.
)

echo.
pause

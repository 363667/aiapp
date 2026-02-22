@echo off
cls
echo =========================================
echo AI Assistant App - Simple Build Script
echo =========================================
echo.

:: 检查Node.js
echo Checking Node.js...
node -v >nul 2>&1
if %errorlevel% equ 0 (
    echo Node.js: Found
) else (
    echo Node.js: Not found
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

:: 检查npm
echo Checking npm...
npm -v >nul 2>&1
if %errorlevel% equ 0 (
    echo npm: Found
) else (
    echo npm: Not found
    pause
    exit /b 1
)

echo.
echo =========================================
echo All prerequisites are met!
echo.
echo You can now:
echo 1. Use Android Studio to build the APK
echo 2. Run: npx expo start
echo 3. Run: npx expo export --platform android
echo =========================================
echo.

echo Press any key to exit...
pause
@echo off
cls
echo Environment Check Tool
echo =====================
echo.

:: Check Node.js
echo Checking Node.js...
node -v >nul 2>nul
if %errorlevel% equ 0 (
    echo [OK] Node.js found
    node -v
    npm -v
) else (
    echo [ERROR] Node.js not found
    echo Please download from: https://nodejs.org/
)
echo.

:: Check Java
echo Checking Java...
java -version >nul 2>nul
if %errorlevel% equ 0 (
    echo [OK] Java found
    java -version
) else (
    echo [ERROR] Java not found
    echo Please download JDK from: https://adoptium.net/
)
echo.

:: Check Android SDK
echo Checking Android SDK...
if exist "%LOCALAPPDATA%\Android\Sdk" (
    echo [OK] Android SDK found at: %LOCALAPPDATA%\Android\Sdk
    if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
        echo [OK] ADB found
        "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" version
    ) else (
        echo [WARNING] ADB not found
    )
) else if exist "C:\Android\sdk" (
    echo [OK] Android SDK found at: C:\Android\sdk
) else (
    echo [ERROR] Android SDK not found
    echo Please install Android Studio: https://developer.android.com/studio
)
echo.

:: Check Gradle
echo Checking Gradle...
if exist "android\gradlew.bat" (
    echo [OK] Gradle wrapper found
) else (
    echo [ERROR] Gradle wrapper not found
    echo Please check if android folder exists
)
echo.

echo Environment check completed.
echo Please fix any errors before building.
echo.
pause
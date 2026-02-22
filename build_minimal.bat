@echo off
cls
echo AI Assistant Build Script
echo ========================
echo.

:: Check Node.js
echo 1. Checking Node.js...
node -v >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found
    echo Please install Node.js from: https://nodejs.org/
    pause
    exit /b 1
)
node -v
npm -v
echo Node.js OK
echo.

:: Set Java path
echo 2. Setting Java path...
set "JAVA_HOME=C:\Program Files\Java\jdk-21"
if not exist "%JAVA_HOME%" (
    set "JAVA_HOME=C:\Program Files\Java\jdk-17"
)
if not exist "%JAVA_HOME%" (
    set "JAVA_HOME=C:\Program Files\Java\jdk-11"
)
if not exist "%JAVA_HOME%" (
    echo ERROR: JDK not found
    echo Please install JDK 11+
    pause
    exit /b 1
)
echo JAVA_HOME=%JAVA_HOME%
set PATH=%PATH%;%JAVA_HOME%\bin
java -version
echo Java OK
echo.

:: Set Android SDK path
echo 3. Setting Android SDK path...
set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not exist "%ANDROID_HOME%" (
    set "ANDROID_HOME=C:\Android\sdk"
)
if not exist "%ANDROID_HOME%" (
    echo ERROR: Android SDK not found
    echo Please install Android Studio
    pause
    exit /b 1
)
echo ANDROID_HOME=%ANDROID_HOME%
set PATH=%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools
echo Android SDK OK
echo.

:: Install dependencies
echo 4. Installing dependencies...
if not exist "node_modules" (
    echo Installing npm packages...
    npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo Dependencies installed
) else (
    echo Dependencies already exist
)
echo.

:: Create keystore if needed
echo 5. Checking signing key...
if not exist "release.keystore" (
    echo Creating signing key...
    keytool -genkey -v -keystore release.keystore -alias aiassistant -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=AI Assistant, OU=AI Team, O=AI Assistant Inc, L=Beijing, ST=Beijing, C=CN" -storepass 123456 -keypass 123456
    if %errorlevel% neq 0 (
        echo ERROR: Failed to create signing key
        pause
        exit /b 1
    )
    echo Signing key created
) else (
    echo Signing key exists
)
echo.

:: Build app
echo 6. Building app...
cd android
call gradlew assembleRelease
if %errorlevel% neq 0 (
    echo ERROR: Build failed
    pause
    exit /b 1
)

echo.
echo BUILD SUCCESSFUL!
echo APK Location: app\build\outputs\apk\release\app-release.apk
echo.
echo To install: adb install app\build\outputs\apk\release\app-release.apk
echo.
pause
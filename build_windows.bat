@echo off
echo =========================================
echo AI助手应用 - Windows一键打包脚本
echo =========================================

:: 设置颜色
color 0A

:: 开启调试模式
setlocal enabledelayedexpansion

:: 检查Node.js
echo [1/5] 检查Node.js环境...
node -v >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 未找到Node.js，请先安装Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
) else (
    node -v
    npm -v
    echo ✅ Node.js环境正常
)

:: 设置Java环境变量
echo.
echo [2/5] 设置Java环境变量...

:: 尝试多个可能的Java路径
set "java_paths[0]=C:\Program Files\Java\jdk-21"
set "java_paths[1]=C:\Program Files\Java\jdk-17"
set "java_paths[2]=C:\Program Files\Java\jdk-11"
set "java_paths[3]=%ProgramFiles%\Java\jdk-21"
set "java_paths[4]=%ProgramFiles%\Java\jdk-17"
set "java_paths[5]=%ProgramFiles%\Java\jdk-11"

set "JAVA_HOME="
for /l %%i in (0,1,5) do (
    if exist "!java_paths[%%i]!" (
        set "JAVA_HOME=!java_paths[%%i]!"
        echo 找到Java: !JAVA_HOME!
        goto java_found
    )
)

:java_found
if not defined JAVA_HOME (
    echo ❌ 未找到JDK，请安装JDK 11或更高版本
    echo 下载地址: https://adoptium.net/
    pause
    exit /b 1
)
echo JAVA_HOME=%JAVA_HOME%
set PATH=%PATH%;%JAVA_HOME%\bin
java -version
echo ✅ Java环境设置完成

:: 设置Android SDK环境变量
echo.
echo [3/5] 设置Android SDK环境变量...

:: 尝试多个可能的Android SDK路径
set "android_paths[0]=C:\Android\sdk"
set "android_paths[1]=%LOCALAPPDATA%\Android\Sdk"
set "android_paths[2]=C:\Users\%username%\AppData\Local\Android\Sdk"
set "android_paths[3]=D:\Android\sdk"

set "ANDROID_HOME="
for /l %%i in (0,1,3) do (
    if exist "!android_paths[%%i]!" (
        set "ANDROID_HOME=!android_paths[%%i]!"
        echo 找到Android SDK: !ANDROID_HOME!
        goto android_found
    )
)

:android_found
if not defined ANDROID_HOME (
    echo ❌ 未找到Android SDK，请安装Android Studio
    echo 下载地址: https://developer.android.com/studio
    pause
    exit /b 1
)
echo ANDROID_HOME=%ANDROID_HOME%
set PATH=%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools
adb version >nul 2>nul
if %errorlevel% neq 0 (
    echo ⚠️ ADB未找到，但不影响打包
) else (
    echo ✅ Android SDK环境设置完成
)

:: 安装依赖
echo.
echo [4/5] 安装项目依赖...
if not exist "node_modules" (
    echo 正在安装依赖...
    npm install --legacy-peer-deps
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败，请检查网络连接
        pause
        exit /b 1
    )
    echo ✅ 依赖安装完成
) else (
    echo ✅ 依赖已存在
)

:: 创建签名密钥（如果不存在）
echo.
echo [5/5] 检查签名密钥...
if not exist "release.keystore" (
    echo 正在创建签名密钥...
    echo 使用默认配置创建签名密钥...
    keytool -genkey -v -keystore release.keystore -alias aiassistant -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=AI Assistant, OU=AI Team, O=AI Assistant Inc, L=Beijing, ST=Beijing, C=CN" -storepass 123456 -keypass 123456
    if %errorlevel% neq 0 (
        echo ❌ 签名密钥创建失败
        echo 请确保JDK已正确安装
        pause
        exit /b 1
    )
    echo ✅ 签名密钥创建完成
) else (
    echo ✅ 签名密钥已存在
)

:: 开始打包
echo.
echo 🚀 开始打包应用...
cd android
call gradlew assembleRelease
if %errorlevel% neq 0 (
    echo ❌ 打包失败，请检查错误信息
    pause
    exit /b 1
)

:: 打包完成
echo.
echo 🎉 打包成功！
echo APK文件位置: android\app\build\outputs\apk\release\app-release.apk
echo.
echo 安装到手机命令:
echo adb install app\build\outputs\apk\release\app-release.apk
echo.
pause
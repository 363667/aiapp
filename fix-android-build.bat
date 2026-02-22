@echo off
echo === 开始清理和修复Android构建错误 ===
echo.

:: 1. 清理node_modules和package-lock.json
echo 1. 清理node_modules和package-lock.json...
if exist "node_modules" (
    rmdir /s /q "node_modules"
    echo    ✅ 已清理node_modules
) else (
    echo    ℹ️ node_modules不存在
)

if exist "package-lock.json" (
    del "package-lock.json"
    echo    ✅ 已清理package-lock.json
) else (
    echo    ℹ️ package-lock.json不存在
)

:: 2. 重新安装依赖
echo.
echo 2. 重新安装依赖...
npm install --legacy-peer-deps
if %errorlevel% equ 0 (
    echo    ✅ 依赖安装完成
) else (
    echo    ❌ 依赖安装失败
    pause
    exit /b 1
)

:: 3. 修复Expo依赖
echo.
echo 3. 修复Expo依赖...
npx expo install --fix --  --legacy-peer-deps
npx expo install react-native-web react-dom @expo/metro-runtime
if %errorlevel% equ 0 (
    echo    ✅ Expo依赖修复完成
) else (
    echo    ❌ Expo依赖修复失败
    pause
    exit /b 1
)

:: 4. 清理Android构建缓存
echo.
echo 4. 清理Android构建缓存...
if exist "android" (
    cd android
    gradlew clean
    cd ..
    if %errorlevel% equ 0 (
        echo    ✅ Android构建缓存清理完成
    ) else (
        echo    ❌ Android构建缓存清理失败
    )
) else (
    echo    ⚠️ 未找到android目录
)

:: 5. 检查并更新Android构建配置
echo.
echo 5. 检查并更新Android构建配置...
if exist "android\app\build.gradle" (
    :: 使用PowerShell来检查和更新配置
    powershell -Command "$content = Get-Content 'android\app\build.gradle' -Raw; if (-not $content.Contains('ndkVersion')) { $updated = $content -replace '(android\s*{)', '$1' + '\n    ndkVersion \"25.1.8937393\"'; Set-Content 'android\app\build.gradle' $updated; Write-Host '   ✅ 已添加ndkVersion配置' } else { Write-Host '   ℹ️ ndkVersion配置已存在' }"
) else (
    echo    ⚠️ 未找到android\app\build.gradle文件
)

echo.
echo === 清理和修复完成 ===
echo 现在可以尝试重新构建Android应用：
echo npx expo run:android --no-build-cache

echo.
echo 按任意键退出...
pause > nul
# 清理和修复Android构建错误的PowerShell脚本

Write-Host "=== 开始清理和修复Android构建错误 ===" -ForegroundColor Green
Write-Host ""

# 1. 清理node_modules和package-lock.json
Write-Host "1. 清理node_modules和package-lock.json..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
    Write-Host "   ✅ 已清理node_modules" -ForegroundColor Green
}
else {
    Write-Host "   ℹ️ node_modules不存在" -ForegroundColor Cyan
}

if (Test-Path "package-lock.json") {
    Remove-Item "package-lock.json" -ErrorAction SilentlyContinue
    Write-Host "   ✅ 已清理package-lock.json" -ForegroundColor Green
}
else {
    Write-Host "   ℹ️ package-lock.json不存在" -ForegroundColor Cyan
}

# 2. 重新安装依赖
Write-Host ""
Write-Host "2. 重新安装依赖..." -ForegroundColor Yellow
npm install --legacy-peer-deps
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ 依赖安装完成" -ForegroundColor Green
}
else {
    Write-Host "   ❌ 依赖安装失败" -ForegroundColor Red
    Read-Host "按Enter键退出..."
    exit
}

# 3. 修复Expo依赖
Write-Host ""
Write-Host "3. 修复Expo依赖..." -ForegroundColor Yellow
npx expo install --fix --  --legacy-peer-deps
npx expo install react-native-web react-dom @expo/metro-runtime
if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Expo依赖修复完成" -ForegroundColor Green
}
else {
    Write-Host "   ❌ Expo依赖修复失败" -ForegroundColor Red
    Read-Host "按Enter键退出..."
    exit
}

# 4. 清理Android构建缓存
Write-Host ""
Write-Host "4. 清理Android构建缓存..." -ForegroundColor Yellow
if (Test-Path "android") {
    Set-Location "android"
    ./gradlew clean
    Set-Location ".."
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Android构建缓存清理完成" -ForegroundColor Green
    }
    else {
        Write-Host "   ❌ Android构建缓存清理失败" -ForegroundColor Red
    }
}
else {
    Write-Host "   ⚠️ 未找到android目录" -ForegroundColor Yellow
}

# 5. 检查并更新Android构建配置
Write-Host ""
Write-Host "5. 检查并更新Android构建配置..." -ForegroundColor Yellow
if (Test-Path "android\app\build.gradle") {
    $content = Get-Content "android\app\build.gradle" -Raw
    if (-not $content.Contains("ndkVersion")) {
        $updated = $content -replace '(android\s*{)', '$1\n    ndkVersion \"25.1.8937393\"'
        Set-Content "android\app\build.gradle" $updated
        Write-Host "   ✅ 已添加ndkVersion配置" -ForegroundColor Green
    }
    else {
        Write-Host "   ℹ️ ndkVersion配置已存在" -ForegroundColor Cyan
    }
}
else {
    Write-Host "   ⚠️ 未找到android\app\build.gradle文件" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== 清理和修复完成 ===" -ForegroundColor Green
Write-Host "现在可以尝试重新构建Android应用：" -ForegroundColor Cyan
Write-Host "npx expo run:android --no-build-cache" -ForegroundColor Cyan

Write-Host ""
Write-Host "按Enter键退出..." -ForegroundColor Gray
Read-Host
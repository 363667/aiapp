#!/bin/bash

echo "=== AI助手应用 - 打包环境检查工具 ==="
echo ""

# 检查系统信息
echo "🔍 系统信息："
uname -a
echo ""

# 检查Node.js版本
echo "📦 Node.js 版本检查："
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo "✅ Node.js 已安装: $NODE_VERSION"
    
    # 检查Node.js版本是否满足要求
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d. -f1 | sed 's/v//')
    if [ "$NODE_MAJOR" -ge 16 ]; then
        echo "✅ Node.js 版本满足要求 (需要 16+, 当前 $NODE_MAJOR)"
    else
        echo "❌ Node.js 版本过低 (需要 16+, 当前 $NODE_MAJOR)"
        echo "   请更新 Node.js 到 16 或更高版本"
    fi
else
    echo "❌ Node.js 未安装"
    echo "   请安装 Node.js 16 或更高版本"
fi
echo ""

# 检查npm版本
echo "📦 npm 版本检查："
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo "✅ npm 已安装: $NPM_VERSION"
else
    echo "❌ npm 未安装"
    echo "   npm 通常随 Node.js 一起安装"
fi
echo ""

# 检查Java版本
echo "☕ Java 版本检查："
if command -v java &> /dev/null; then
    JAVA_VERSION=$(java -version 2>&1 | head -1 | cut -d'"' -f2)
    echo "✅ Java 已安装: $JAVA_VERSION"
    
    # 检查Java版本是否满足要求
    JAVA_MAJOR=$(echo $JAVA_VERSION | cut -d. -f1)
    if [ "$JAVA_MAJOR" -ge 11 ]; then
        echo "✅ Java 版本满足要求 (需要 11+, 当前 $JAVA_MAJOR)"
    else
        echo "❌ Java 版本过低 (需要 11+, 当前 $JAVA_MAJOR)"
        echo "   请更新 Java 到 11 或更高版本"
    fi
else
    echo "❌ Java 未安装"
    echo "   请安装 JDK 11 或更高版本"
fi
echo ""

# 检查Android Studio
echo "📱 Android Studio 检查："
if [ -d "/Applications/Android Studio.app" ] || [ -d "~/Applications/Android Studio.app" ]; then
    echo "✅ Android Studio 可能已安装 (macOS)"
elif [ -d "/opt/android-studio" ] || [ -d "~/Android Studio" ]; then
    echo "✅ Android Studio 可能已安装 (Linux)"
elif [ -d "C:\\Program Files\\Android\\Android Studio" ]; then
    echo "✅ Android Studio 可能已安装 (Windows)"
else
    echo "❓ Android Studio 状态未知"
    echo "   请手动检查 Android Studio 是否已安装"
fi
echo ""

# 检查Android SDK
echo "📦 Android SDK 检查："
if [ -d "$HOME/Android/Sdk" ] || [ -d "$ANDROID_HOME" ]; then
    echo "✅ Android SDK 可能已安装"
    
    # 检查SDK版本
    if [ -d "$HOME/Android/Sdk/platforms/android-34" ] || [ -d "$ANDROID_HOME/platforms/android-34" ]; then
        echo "✅ Android SDK API 34 已安装"
    else
        echo "⚠️ Android SDK API 34 可能未安装"
        echo "   请在 Android Studio SDK Manager 中安装 API 34"
    fi
else
    echo "❌ Android SDK 路径未找到"
    echo "   请确保 ANDROID_HOME 环境变量已设置"
fi
echo ""

# 检查项目依赖
echo "🔧 项目依赖检查："
if [ -f "package.json" ]; then
    echo "✅ package.json 存在"
    
    # 检查node_modules
    if [ -d "node_modules" ]; then
        echo "✅ node_modules 目录存在"
        
        # 检查关键依赖
        echo "   检查关键依赖..."
        
        if [ -d "node_modules/expo" ]; then
            echo "   ✅ expo 已安装"
        else
            echo "   ❌ expo 未安装"
        fi
        
        if [ -d "node_modules/react-native" ]; then
            echo "   ✅ react-native 已安装"
        else
            echo "   ❌ react-native 未安装"
        fi
        
        if [ -d "node_modules/@reduxjs/toolkit" ]; then
            echo "   ✅ @reduxjs/toolkit 已安装"
        else
            echo "   ❌ @reduxjs/toolkit 未安装"
        fi
        
    else
        echo "❌ node_modules 目录不存在"
        echo "   请运行: npm install"
    fi
else
    echo "❌ package.json 不存在"
    echo "   请确保在正确的项目目录中"
fi
echo ""

# 检查Android目录
echo "📱 Android 项目检查："
if [ -d "android" ]; then
    echo "✅ android 目录存在"
    
    # 检查关键文件
    if [ -f "android/build.gradle" ]; then
        echo "   ✅ android/build.gradle 存在"
    else
        echo "   ❌ android/build.gradle 不存在"
    fi
    
    if [ -f "android/app/build.gradle" ]; then
        echo "   ✅ android/app/build.gradle 存在"
    else
        echo "   ❌ android/app/build.gradle 不存在"
    fi
    
    if [ -f "android/gradle.properties" ]; then
        echo "   ✅ android/gradle.properties 存在"
    else
        echo "   ❌ android/gradle.properties 不存在"
    fi
    
    if [ -f "android/local.properties" ]; then
        echo "   ✅ android/local.properties 存在"
    else
        echo "   ❌ android/local.properties 不存在"
    fi
    
    if [ -f "android/app/src/main/AndroidManifest.xml" ]; then
        echo "   ✅ AndroidManifest.xml 存在"
    else
        echo "   ❌ AndroidManifest.xml 不存在"
    fi
    
else
    echo "❌ android 目录不存在"
    echo "   请先导出 Android 项目: npx expo export --platform android"
fi
echo ""

# 检查签名密钥
echo "🔐 签名密钥检查："
if [ -f "android/app/release.keystore" ]; then
    echo "✅ release.keystore 存在"
else
    echo "⚠️ release.keystore 不存在"
    echo "   请按照指南创建签名密钥"
fi

if [ -f "android/app/debug.keystore" ]; then
    echo "✅ debug.keystore 存在"
else
    echo "⚠️ debug.keystore 不存在"
    echo "   调试版本可能会使用默认密钥"
fi
echo ""

# 环境变量检查
echo "🌐 环境变量检查："
if [ -n "$ANDROID_HOME" ]; then
    echo "✅ ANDROID_HOME 已设置: $ANDROID_HOME"
else
    echo "❌ ANDROID_HOME 未设置"
    echo "   请设置 ANDROID_HOME 环境变量"
fi

if [ -n "$JAVA_HOME" ]; then
    echo "✅ JAVA_HOME 已设置: $JAVA_HOME"
else
    echo "❌ JAVA_HOME 未设置"
    echo "   请设置 JAVA_HOME 环境变量"
fi
echo ""

# 网络连接检查
echo "🌍 网络连接检查："
if ping -q -c 1 -W 1 google.com >/dev/null; then
    echo "✅ 网络连接正常"
else
    echo "❌ 网络连接异常"
    echo "   打包过程需要网络下载依赖"
fi
echo ""

# 磁盘空间检查
echo "💾 磁盘空间检查："
if command -v df &> /dev/null; then
    FREE_SPACE=$(df -h . | awk 'NR==2 {print $4}')
    echo "✅ 可用磁盘空间: $FREE_SPACE"
    
    # 检查是否有足够空间
    FREE_SPACE_NUM=$(df -k . | awk 'NR==2 {print $4}')
    if [ "$FREE_SPACE_NUM" -gt 5242880 ]; then  # 5GB
        echo "✅ 磁盘空间充足 (需要至少 5GB)"
    else
        echo "⚠️ 磁盘空间可能不足 (需要至少 5GB)"
    fi
else
    echo "❓ 无法检查磁盘空间"
fi
echo ""

# 总结
echo "📋 检查总结："
echo "==============="
echo "请检查上面的输出，确保所有标记为 ❌ 的项目都已解决"
echo "标记为 ⚠️ 的项目可能需要注意，但不会阻止基本构建"
echo ""
echo "📝 下一步建议："
echo "1. 解决所有 ❌ 错误"
echo "2. 运行: npm install (如果依赖未安装)"
echo "3. 导出Android项目: npx expo export --platform android"
echo "4. 按照 ANDROID_STUDIO_BUILD_GUIDE.md 指南进行打包"
echo ""
echo "✅ 检查完成！"
# Android Studio 打包详细指南

本指南将帮助您使用 Android Studio 将 AI 助手应用打包成正式的 Android APK 文件。

## 📋 前置要求

- ✅ Android Studio Arctic Fox (2020.3.1) 或更高版本
- ✅ Java Development Kit (JDK) 11 或更高版本
- ✅ Android SDK API Level 26+ (Android 8.0+)
- ✅ Node.js 16+ 和 npm
- ✅ 已完成项目依赖安装

## 🚀 步骤 1：导出到裸机 React Native

首先，需要将 Expo 项目导出为裸机 React Native 项目：

```bash
# 进入项目目录
cd /home/user/vibecoding/workspace/ai-assistant-app

# 安装必要的依赖
npx expo install --fix --  --legacy-peer-deps
npx expo install react-native-web react-dom @expo/metro-runtime

# 导出 Android 项目
npx expo export --platform android
```

导出成功后，会在项目根目录生成 `android` 文件夹。

## 📱 步骤 2：配置签名密钥

### 创建签名密钥

1. 打开 Android Studio
2. 点击 `Build > Generate Signed Bundle / APK`
3. 选择 `APK` 并点击 `Next`
4. 点击 `Create new...` 创建新的签名密钥
5. 填写密钥信息：
   - Key store path: 选择保存密钥的位置
   - Key store password: 设置密钥库密码
   - Key alias: 设置密钥别名（建议使用 `ai-assistant-key`）
   - Key password: 设置密钥密码
   - Validity (years): 设置有效期（建议 25 年）
   - 填写其他信息（姓名、组织等）
6. 点击 `OK` 保存密钥

### 配置签名信息

将生成的签名密钥文件复制到 `android/app` 目录下，并命名为 `release.keystore`。

## 🔧 步骤 3：配置 Android 项目

### 1. 打开项目

1. 打开 Android Studio
2. 点击 `Open an existing project`
3. 选择 `android` 目录
4. 等待 Gradle 同步完成

### 2. 配置 build.gradle

检查 `android/app/build.gradle` 文件中的配置：

```gradle
// 应用配置
defaultConfig {
    applicationId "com.aiapp.assistant"
    minSdkVersion 26
    targetSdkVersion 34
    versionCode 1
    versionName "1.0.0"
}

// 签名配置
signingConfigs {
    release {
        storeFile file('release.keystore')
        storePassword '你的密钥库密码'
        keyAlias 'ai-assistant-key'
        keyPassword '你的密钥密码'
    }
}
```

### 3. 配置权限

确保 `AndroidManifest.xml` 包含所有必要的权限：

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
```

## 📦 步骤 4：生成 APK

### 生成调试版本（用于测试）

1. 点击 `Build > Build Bundle(s) / APK(s) > Build APK(s)`
2. 等待构建完成
3. 点击 `locate` 查看生成的 APK 文件

### 生成发布版本（用于发布）

1. 点击 `Build > Generate Signed Bundle / APK`
2. 选择 `APK` 并点击 `Next`
3. 选择您的签名密钥
4. 选择构建变体：
   - `release` - 发布版本（推荐）
   - `debug` - 调试版本
5. 点击 `Finish`
6. 等待构建完成
7. 点击 `locate` 查看生成的 APK 文件

## 🎯 步骤 5：优化 APK

### 生成 AAB（Android App Bundle）

对于 Google Play 发布，推荐使用 AAB 格式：

1. 点击 `Build > Generate Signed Bundle / APK`
2. 选择 `Android App Bundle` 并点击 `Next`
3. 选择您的签名密钥
4. 点击 `Finish`

### 配置 APK 拆分

在 `build.gradle` 中配置 APK 拆分为不同架构生成单独的 APK：

```gradle
splits {
    abi {
        reset()
        enable true
        universalApk true
        include 'armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64'
    }
}
```

## 📲 步骤 6：安装和测试

### 使用 ADB 安装

```bash
# 安装调试版本
adb install app/build/outputs/apk/debug/app-debug.apk

# 安装发布版本
adb install app/build/outputs/apk/release/app-release.apk
```

### 手动安装

1. 将 APK 文件传输到手机
2. 在手机上找到 APK 文件
3. 点击安装（可能需要允许"安装未知来源应用"）

## 🔍 常见问题排查

### 问题 1：Gradle 同步失败

- 检查网络连接
- 确保 Android SDK 和 Gradle 版本兼容
- 检查 `gradle-wrapper.properties` 中的 Gradle 版本

### 问题 2：签名错误

- 确保签名密钥文件路径正确
- 检查密钥密码和别名是否正确
- 确保密钥没有过期

### 问题 3：构建失败

- 检查 `build.gradle` 中的依赖版本
- 查看详细的错误日志
- 确保所有必要的权限都已添加

### 问题 4：应用崩溃

- 检查是否所有权限都已正确配置
- 查看 Logcat 日志获取错误信息
- 确保所有原生模块都已正确链接

## 📝 构建配置参考

### 推荐的 build.gradle 配置

```gradle
android {
    compileSdkVersion 34
    buildToolsVersion "34.0.0"

    defaultConfig {
        applicationId "com.aiapp.assistant"
        minSdkVersion 26
        targetSdkVersion 34
        versionCode 1
        versionName "1.0.0"
        multiDexEnabled true
    }

    signingConfigs {
        release {
            storeFile file('release.keystore')
            storePassword 'your-keystore-password'
            keyAlias 'ai-assistant-key'
            keyPassword 'your-key-password'
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

### 支持的 Android 版本

- **最低支持版本**: Android 8.0 (API 26)
- **目标版本**: Android 14.0 (API 34)
- **推荐设备**: Android 10.0+ (API 29+)

## 🎯 最佳实践

1. **使用版本控制系统**：将签名密钥信息存储在环境变量中，不要提交到代码仓库
2. **定期更新版本号**：每次发布时增加 `versionCode`
3. **测试不同设备**：在不同架构和Android版本的设备上测试
4. **优化应用大小**：使用 ProGuard 和 R8 进行代码混淆和优化
5. **备份签名密钥**：安全存储签名密钥和密码

---

**AI助手团队 © 2024**
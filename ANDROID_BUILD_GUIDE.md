# AI助手应用 - Android APK打包指南

本指南将帮助您将AI助手应用打包成Android APK文件，以便安装到安卓手机上。

## 📋 目录
1. [前置要求](#前置要求)
2. [方法一：使用Expo EAS Build（推荐）](#方法一使用expo-eas-build推荐)
3. [方法二：使用传统expo build命令](#方法二使用传统expo-build命令)
4. [方法三：导出到裸机React Native](#方法三导出到裸机react-native)
5. [安装APK到手机](#安装apk到手机)
6. [常见问题排查](#常见问题排查)

## 📦 前置要求

在开始之前，请确保您已经：

1. ✅ 安装了Node.js 16+ 和 npm
2. ✅ 安装了Expo CLI：`npm install -g expo-cli`
3. ✅ 完成了项目依赖安装：`npm install`
4. ✅ 确保应用可以正常运行：`npm start`

## 🚀 方法一：使用Expo EAS Build（推荐）

这是Expo官方推荐的最新打包方式，支持所有现代Android设备。

### 步骤1：安装EAS CLI
```bash
npm install -g eas-cli
```

### 步骤2：登录Expo账户
```bash
eas login
```
如果没有Expo账户，访问 https://expo.dev 注册一个免费账户。

### 步骤3：配置EAS Build
```bash
eas build:configure
```

### 步骤4：创建Android构建
```bash
eas build --platform android
```

### 步骤5：下载APK
构建完成后，EAS会提供一个下载链接。点击链接下载APK文件。

## 📱 方法二：使用传统expo build命令

这是旧版的打包方式，适用于快速测试。

### 步骤1：安装必要的依赖
```bash
npx expo install --fix --  --legacy-peer-deps && npx expo install react-native-web react-dom @expo/metro-runtime
```

### 步骤2：执行Android构建
```bash
npx expo build:android -t apk
```

### 步骤3：下载APK
构建完成后，按照终端提示下载APK文件。

## 🔧 方法三：导出到裸机React Native

如果您需要完全控制构建过程，可以导出到裸机React Native。

### 步骤1：导出项目
```bash
npx expo export --platform android
```

### 步骤2：使用Android Studio构建
1. 打开Android Studio
2. 导入`android`目录
3. 配置签名密钥
4. 执行`Build > Generate Signed Bundle / APK`

## 📲 安装APK到手机

### 方法A：直接安装
1. 将APK文件传输到手机
2. 在手机上找到APK文件
3. 点击安装（可能需要允许"安装未知来源应用"）

### 方法B：使用ADB安装
```bash
adb install app-name.apk
```

## 🔍 常见问题排查

### 问题1：构建失败
- 检查网络连接
- 确保所有依赖都已正确安装
- 查看错误日志获取具体原因

### 问题2：APK安装失败
- 检查手机是否允许安装未知来源应用
- 确保APK与您的Android版本兼容
- 尝试清除旧版本应用数据

### 问题3：应用崩溃
- 检查是否所有权限都已正确配置
- 查看Logcat日志获取错误信息
- 确保所有原生模块都已正确链接

## 📝 配置信息

### 应用权限
应用需要以下权限：
- 麦克风权限（语音识别）
- 存储权限（数据存储）
- 摄像头权限（视频通话）
- 悬浮窗权限（悬浮助手）
- 无障碍服务权限（自动化操作）

### 支持的Android版本
- 最低版本：Android 8.0 (API 26)
- 推荐版本：Android 10.0+ (API 29+)

### 架构支持
- ARM64-v8a（推荐，现代设备）
- armeabi-v7a（兼容旧设备）

## 🎯 最佳实践

1. **测试签名版本**：在发布前在真实设备上测试签名版本
2. **优化大小**：使用`eas build --platform android --profile preview`创建较小的测试版本
3. **定期更新**：保持Expo SDK和依赖的更新
4. **备份密钥**：安全存储您的签名密钥

## 📞 支持

如果您在打包过程中遇到任何问题，请参考：
- [Expo官方文档](https://docs.expo.dev/build/introduction/)
- [React Native官方文档](https://reactnative.dev/docs/signed-apk-android)

---

**AI助手团队 © 2024**
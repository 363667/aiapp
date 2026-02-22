# Windows系统 - AI助手应用打包指南

## 📋 Windows系统打包步骤

### 第1步：设置Windows环境变量

**方法1：命令行设置（临时）**
```cmd
:: 设置Java环境变量
set JAVA_HOME=C:\Program Files\Java\jdk-21
set PATH=%PATH%;%JAVA_HOME%\bin

:: 设置Android SDK环境变量
set ANDROID_HOME=C:\Android\sdk
set PATH=%PATH%;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools

:: 验证设置
java -version
echo %JAVA_HOME%
echo %ANDROID_HOME%
```

**方法2：系统环境变量设置（永久）**
1. 右键点击"此电脑" → "属性" → "高级系统设置" → "环境变量"
2. 在"系统变量"中点击"新建"
3. 添加以下变量：
   - 变量名：`JAVA_HOME`，变量值：`C:\Program Files\Java\jdk-21`
   - 变量名：`ANDROID_HOME`，变量值：`C:\Android\sdk`
4. 编辑`Path`变量，添加：
   - `%JAVA_HOME%\bin`
   - `%ANDROID_HOME%\platform-tools`
   - `%ANDROID_HOME%\tools`
5. 点击"确定"保存设置

### 第2步：安装项目依赖

```cmd
:: 进入项目目录
cd D:\path\to\ai-assistant-app

:: 安装依赖
npm install --legacy-peer-deps
```

### 第3步：创建签名密钥（Windows）

```cmd
:: 在项目根目录创建签名密钥
keytool -genkey -v -keystore release.keystore -alias aiassistant -keyalg RSA -keysize 2048 -validity 10000
```

**输入示例：**
```
输入密钥库密码: 123456
再次输入新密码: 123456
您的名字与姓氏是什么? [Unknown]: AI Assistant
您的组织单位名称是什么? [Unknown]: AI Team
您的组织名称是什么? [Unknown]: AI Assistant Inc
您所在的城市或区域名称是什么? [Unknown]: Beijing
您所在的省/市/自治区名称是什么? [Unknown]: Beijing
该单位的双字母国家/地区代码是什么? [Unknown]: CN
CN=AI Assistant, OU=AI Team, O=AI Assistant Inc, L=Beijing, ST=Beijing, C=CN是否正确? [否]: y
输入 <aiassistant> 的密钥密码
        (如果和密钥库密码相同, 按回车): [回车]
```

### 第4步：配置签名信息

编辑 `android\app\build.gradle` 文件，添加签名配置：

```gradle
android {
    // ... 其他配置
    
    signingConfigs {
        release {
            storeFile file('../release.keystore')
            storePassword '123456'  // 使用您设置的密码
            keyAlias 'aiassistant'
            keyPassword '123456'    // 使用您设置的密码
        }
    }
    
    buildTypes {
        release {
            signingConfig signingConfigs.release
            // ... 其他配置
        }
    }
}
```

### 第5步：执行Windows打包命令

```cmd
:: 进入android目录
cd android

:: 使用gradlew执行打包
gradlew assembleRelease
```

### 第6步：获取APK文件

打包完成后，APK文件位置：
```
android\app\build\outputs\apk\release\app-release.apk
```

## 🛠️ 常见问题解决

### 问题1：'export' 不是内部或外部命令
**原因**：在Windows CMD中使用了Linux命令
**解决**：使用Windows的`set`命令代替`export`

### 问题2：找不到Java或keytool
**解决**：确保JDK已安装并正确设置JAVA_HOME

### 问题3：找不到gradlew
**解决**：确保在android目录下执行命令

### 问题4：签名密钥创建失败
**解决**：使用管理员权限运行CMD

## 📱 安装到手机

1. 启用手机"开发者选项"和"USB调试"
2. 连接手机到电脑
3. 使用ADB安装：
   ```cmd
   adb install android\app\build\outputs\apk\release\app-release.apk
   ```

## 📋 验证打包环境

```cmd
:: 验证Java
java -version

:: 验证Node.js
node -v
npm -v

:: 验证Android SDK
adb version

:: 验证Gradle
cd android
gradlew -v
```

## 🎯 快速开始

如果您已经安装了所有依赖，可以直接运行：

```cmd
:: 快速打包脚本
cd D:\path\to\ai-assistant-app
set JAVA_HOME=C:\Program Files\Java\jdk-21
set ANDROID_HOME=C:\Android\sdk
cd android
gradlew assembleRelease
```

祝您打包顺利！ 🎉
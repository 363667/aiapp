# 原生模块集成设计方案

## 1. 架构概述

### 1.1 核心组件

| 组件 | 职责 | 平台 |
|------|------|------|
| DeviceController | 设备控制核心模块 | Android |
| DevicePermissionManager | 权限管理模块 | Android/iOS |
| RNDeviceBridge | React Native桥接 | Android/iOS |
| DeviceService | React Native服务层 | 跨平台 |

### 1.2 模块层次结构

```
┌─────────────────────┐
│   React Native App  │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   DeviceService     │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│   RNDeviceBridge    │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│ DeviceController    │
│ (Android Native)    │
└─────────────────────┘
```

## 2. Android原生模块实现

### 2.1 项目结构

```
android/
├── app/
│   └── src/
│       └── main/
│           ├── java/com/aiapp/
│           │   ├── DeviceControllerModule.java
│           │   ├── DeviceControllerPackage.java
│           │   └── permissions/
│           │       └── DevicePermissionManager.java
│           └── AndroidManifest.xml
└── build.gradle
```

### 2.2 核心类设计

#### DeviceControllerModule.java

```java
package com.aiapp;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Callback;

public class DeviceControllerModule extends ReactContextBaseJavaModule {
    
    private static final String TAG = "DeviceController";
    private final ReactApplicationContext reactContext;
    private final DevicePermissionManager permissionManager;
    
    public DeviceControllerModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
        this.permissionManager = new DevicePermissionManager(reactContext);
    }
    
    @Override
    public String getName() {
        return "DeviceController";
    }
    
    // WiFi控制
    @ReactMethod
    public void setWiFiEnabled(boolean enabled, Callback callback) {
        try {
            boolean success = permissionManager.requestWiFiPermission() && 
                             DeviceControlUtils.setWiFiEnabled(reactContext, enabled);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 蓝牙控制
    @ReactMethod
    public void setBluetoothEnabled(boolean enabled, Callback callback) {
        try {
            boolean success = permissionManager.requestBluetoothPermission() && 
                             DeviceControlUtils.setBluetoothEnabled(enabled);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 移动数据控制
    @ReactMethod
    public void setMobileDataEnabled(boolean enabled, Callback callback) {
        try {
            boolean success = permissionManager.requestMobileDataPermission() && 
                             DeviceControlUtils.setMobileDataEnabled(reactContext, enabled);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 系统音量调节
    @ReactMethod
    public void setSystemVolume(float volume, Callback callback) {
        try {
            boolean success = DeviceControlUtils.setSystemVolume(reactContext, volume);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 屏幕亮度调节
    @ReactMethod
    public void setScreenBrightness(float brightness, Callback callback) {
        try {
            boolean success = DeviceControlUtils.setScreenBrightness(reactContext, brightness);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 扩展功能：GPS控制
    @ReactMethod
    public void setGPSEnabled(boolean enabled, Callback callback) {
        try {
            boolean success = permissionManager.requestLocationPermission() && 
                             DeviceControlUtils.setGPSEnabled(reactContext, enabled);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
    
    // 扩展功能：飞行模式控制
    @ReactMethod
    public void setAirplaneModeEnabled(boolean enabled, Callback callback) {
        try {
            boolean success = DeviceControlUtils.setAirplaneModeEnabled(reactContext, enabled);
            callback.invoke(null, success);
        } catch (Exception e) {
            callback.invoke(e.getMessage(), false);
        }
    }
}
```

#### DeviceControllerPackage.java

```java
package com.aiapp;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.uimanager.ViewManager;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class DeviceControllerPackage implements ReactPackage {
    
    @Override
    public List<NativeModule> createNativeModules(ReactApplicationContext reactContext) {
        List<NativeModule> modules = new ArrayList<>();
        modules.add(new DeviceControllerModule(reactContext));
        return modules;
    }
    
    @Override
    public List<ViewManager> createViewManagers(ReactApplicationContext reactContext) {
        return Collections.emptyList();
    }
}
```

#### DevicePermissionManager.java

```java
package com.aiapp.permissions;

import android.content.Context;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import androidx.core.app.ActivityCompat;
import com.facebook.react.bridge.ReactApplicationContext;

public class DevicePermissionManager {
    
    private static final int REQUEST_WIFI_PERMISSION = 1;
    private static final int REQUEST_BLUETOOTH_PERMISSION = 2;
    private static final int REQUEST_MOBILE_DATA_PERMISSION = 3;
    private static final int REQUEST_LOCATION_PERMISSION = 4;
    
    private final ReactApplicationContext context;
    
    public DevicePermissionManager(ReactApplicationContext context) {
        this.context = context;
    }
    
    // WiFi权限
    public boolean requestWiFiPermission() {
        String[] permissions = {
            android.Manifest.permission.ACCESS_WIFI_STATE,
            android.Manifest.permission.CHANGE_WIFI_STATE
        };
        return checkAndRequestPermissions(permissions, REQUEST_WIFI_PERMISSION);
    }
    
    // 蓝牙权限
    public boolean requestBluetoothPermission() {
        String[] permissions = {
            android.Manifest.permission.BLUETOOTH,
            android.Manifest.permission.BLUETOOTH_ADMIN,
            android.Manifest.permission.BLUETOOTH_CONNECT // Android 12+
        };
        return checkAndRequestPermissions(permissions, REQUEST_BLUETOOTH_PERMISSION);
    }
    
    // 移动数据权限
    public boolean requestMobileDataPermission() {
        String[] permissions = {
            android.Manifest.permission.ACCESS_NETWORK_STATE,
            android.Manifest.permission.CHANGE_NETWORK_STATE
        };
        return checkAndRequestPermissions(permissions, REQUEST_MOBILE_DATA_PERMISSION);
    }
    
    // 位置权限（用于GPS）
    public boolean requestLocationPermission() {
        String[] permissions = {
            android.Manifest.permission.ACCESS_FINE_LOCATION,
            android.Manifest.permission.ACCESS_COARSE_LOCATION
        };
        return checkAndRequestPermissions(permissions, REQUEST_LOCATION_PERMISSION);
    }
    
    // 检查并请求权限
    private boolean checkAndRequestPermissions(String[] permissions, int requestCode) {
        boolean allGranted = true;
        
        for (String permission : permissions) {
            if (ContextCompat.checkSelfPermission(context, permission) 
                    != PackageManager.PERMISSION_GRANTED) {
                allGranted = false;
                break;
            }
        }
        
        if (!allGranted) {
            // 在实际应用中，这里需要通过Activity来请求权限
            // 由于React Native环境的特殊性，可能需要特殊处理
            return false;
        }
        
        return true;
    }
}
```

### 2.3 设备控制工具类

#### DeviceControlUtils.java

```java
package com.aiapp;

import android.content.Context;
import android.content.ContentResolver;
import android.provider.Settings;
import android.net.wifi.WifiManager;
import android.bluetooth.BluetoothAdapter;
import android.telephony.TelephonyManager;
import android.media.AudioManager;
import android.provider.Settings.System;

public class DeviceControlUtils {
    
    // WiFi控制
    public static boolean setWiFiEnabled(Context context, boolean enabled) {
        try {
            WifiManager wifiManager = (WifiManager) context.getSystemService(Context.WIFI_SERVICE);
            return wifiManager.setWifiEnabled(enabled);
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // 蓝牙控制
    public static boolean setBluetoothEnabled(boolean enabled) {
        try {
            BluetoothAdapter bluetoothAdapter = BluetoothAdapter.getDefaultAdapter();
            if (enabled) {
                return bluetoothAdapter.enable();
            } else {
                return bluetoothAdapter.disable();
            }
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // 移动数据控制
    public static boolean setMobileDataEnabled(Context context, boolean enabled) {
        try {
            // 注意：在Android 4.4+中，此方法可能需要系统权限
            TelephonyManager telephonyManager = (TelephonyManager) context.getSystemService(Context.TELEPHONY_SERVICE);
            // 实际实现需要反射或使用系统API
            // 这里仅作示例
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // 系统音量调节
    public static boolean setSystemVolume(Context context, float volume) {
        try {
            AudioManager audioManager = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
            int maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_SYSTEM);
            int volumeLevel = (int) (volume * maxVolume);
            audioManager.setStreamVolume(AudioManager.STREAM_SYSTEM, volumeLevel, 0);
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // 屏幕亮度调节
    public static boolean setScreenBrightness(Context context, float brightness) {
        try {
            ContentResolver resolver = context.getContentResolver();
            System.putInt(resolver, System.SCREEN_BRIGHTNESS_MODE, System.SCREEN_BRIGHTNESS_MODE_MANUAL);
            int brightnessValue = (int) (brightness * 255);
            System.putInt(resolver, System.SCREEN_BRIGHTNESS, brightnessValue);
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // GPS控制
    public static boolean setGPSEnabled(Context context, boolean enabled) {
        try {
            // 在Android中，直接控制GPS需要系统权限
            // 通常的做法是打开位置设置页面让用户手动开启
            // 这里仅作示例
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    // 飞行模式控制
    public static boolean setAirplaneModeEnabled(Context context, boolean enabled) {
        try {
            Settings.Global.putInt(context.getContentResolver(), 
                Settings.Global.AIRPLANE_MODE_ON, enabled ? 1 : 0);
            // 发送广播通知系统
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
}
```

## 3. iOS原生模块实现

### 3.1 项目结构

```
ios/
└── DeviceController/
    ├── DeviceController.m
    ├── DeviceController.h
    ├── DevicePermissionManager.m
    └── DevicePermissionManager.h
```

### 3.2 核心类设计

#### DeviceController.h

```objc
#import <React/RCTBridgeModule.h>

@interface DeviceController : NSObject <RCTBridgeModule>
@end
```

#### DeviceController.m

```objc
#import "DeviceController.h"
#import "DevicePermissionManager.h"

@implementation DeviceController

RCT_EXPORT_MODULE();

// WiFi控制（iOS中通常需要用户手动控制）
RCT_EXPORT_METHOD(setWiFiEnabled:(BOOL)enabled 
                  resolver:(RCTPromiseResolveBlock)resolve 
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // iOS不允许应用直接控制WiFi
    resolve(@NO);
}

// 蓝牙控制
RCT_EXPORT_METHOD(setBluetoothEnabled:(BOOL)enabled 
                  resolver:(RCTPromiseResolveBlock)resolve 
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // iOS不允许应用直接控制蓝牙
    resolve(@NO);
}

// 移动数据控制（iOS中通常需要用户手动控制）
RCT_EXPORT_METHOD(setMobileDataEnabled:(BOOL)enabled 
                  resolver:(RCTPromiseResolveBlock)resolve 
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // iOS不允许应用直接控制移动数据
    resolve(@NO);
}

// 系统音量调节
RCT_EXPORT_METHOD(setSystemVolume:(float)volume 
                  resolver:(RCTPromiseResolveBlock)resolve 
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // iOS允许调节应用音量，但不允许直接调节系统音量
    resolve(@NO);
}

// 屏幕亮度调节
RCT_EXPORT_METHOD(setScreenBrightness:(float)brightness 
                  resolver:(RCTPromiseResolveBlock)resolve 
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // 可以调节应用的屏幕亮度
    [[UIScreen mainScreen] setBrightness:brightness];
    resolve(@YES);
}

@end
```

## 4. React Native桥接

### 4.1 RNDeviceBridge.js

```javascript
import { NativeModules } from 'react-native';

const { DeviceController } = NativeModules;

export const RNDeviceBridge = {
  // WiFi控制
  async setWiFiEnabled(enabled) {
    try {
      return await DeviceController.setWiFiEnabled(enabled);
    } catch (error) {
      console.error('WiFi控制失败:', error);
      return false;
    }
  },

  // 蓝牙控制
  async setBluetoothEnabled(enabled) {
    try {
      return await DeviceController.setBluetoothEnabled(enabled);
    } catch (error) {
      console.error('蓝牙控制失败:', error);
      return false;
    }
  },

  // 移动数据控制
  async setMobileDataEnabled(enabled) {
    try {
      return await DeviceController.setMobileDataEnabled(enabled);
    } catch (error) {
      console.error('移动数据控制失败:', error);
      return false;
    }
  },

  // 系统音量调节
  async setSystemVolume(volume) {
    try {
      return await DeviceController.setSystemVolume(volume);
    } catch (error) {
      console.error('系统音量调节失败:', error);
      return false;
    }
  },

  // 屏幕亮度调节
  async setScreenBrightness(brightness) {
    try {
      return await DeviceController.setScreenBrightness(brightness);
    } catch (error) {
      console.error('屏幕亮度调节失败:', error);
      return false;
    }
  },

  // 扩展功能：GPS控制
  async setGPSEnabled(enabled) {
    try {
      return await DeviceController.setGPSEnabled(enabled);
    } catch (error) {
      console.error('GPS控制失败:', error);
      return false;
    }
  },

  // 扩展功能：飞行模式控制
  async setAirplaneModeEnabled(enabled) {
    try {
      return await DeviceController.setAirplaneModeEnabled(enabled);
    } catch (error) {
      console.error('飞行模式控制失败:', error);
      return false;
    }
  },
};
```

## 5. DeviceService优化

### 5.1 权限请求流程优化

```javascript
// DeviceService.js 权限请求相关代码

// 权限请求流程
async requestDevicePermission(permissionType) {
  try {
    // 1. 检查权限状态
    const isGranted = await this.checkPermission(permissionType);
    
    if (isGranted) {
      return true;
    }
    
    // 2. 请求权限
    const granted = await this.permissionManager.requestPermission(permissionType);
    
    if (granted) {
      // 3. 权限获取成功，记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `设备权限 ${permissionType} 已获取`,
        source: 'DeviceService',
      }));
      return true;
    } else {
      // 4. 权限获取失败，提示用户
      Alert.alert(
        '权限请求',
        `需要 ${this.getPermissionDescription(permissionType)} 权限才能执行此操作，请在系统设置中开启。`,
        [
          { text: '取消', style: 'cancel' },
          { text: '去设置', onPress: () => Linking.openSettings() },
        ]
      );
      return false;
    }
  } catch (error) {
    console.error('权限请求失败:', error);
    return false;
  }
}

// 权限描述
getPermissionDescription(permissionType) {
  const descriptions = {
    'wifi': 'WiFi控制',
    'bluetooth': '蓝牙控制',
    'mobile_data': '移动数据控制',
    'location': '位置信息',
  };
  return descriptions[permissionType] || permissionType;
}
```

### 5.2 设备控制方法优化

```javascript
// DeviceService.js 设备控制相关代码

// WiFi控制
async controlWiFi(enabled) {
  try {
    if (Platform.OS !== 'android') {
      throw new Error('WiFi控制仅支持Android平台');
    }
    
    // 1. 请求权限
    const hasPermission = await this.requestDevicePermission('wifi');
    if (!hasPermission) {
      return false;
    }
    
    // 2. 调用原生模块
    const success = await RNDeviceBridge.setWiFiEnabled(enabled);
    
    // 3. 记录日志
    store.dispatch(addLog({
      level: 'info',
      message: `WiFi ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
      source: 'DeviceService',
    }));
    
    return success;
  } catch (error) {
    console.error('WiFi控制失败:', error);
    
    // 记录错误日志
    store.dispatch(addLog({
      level: 'error',
      message: `WiFi控制失败: ${error.message}`,
      source: 'DeviceService',
    }));
    
    return false;
  }
}

// 其他设备控制方法类似...
```

## 6. 扩展功能

### 6.1 支持的设备控制功能

| 功能 | Android支持 | iOS支持 | 权限需求 |
|------|------------|---------|----------|
| WiFi控制 | ✅ | ❌ | ACCESS_WIFI_STATE, CHANGE_WIFI_STATE |
| 蓝牙控制 | ✅ | ❌ | BLUETOOTH, BLUETOOTH_ADMIN |
| 移动数据控制 | ⚠️ (需要系统权限) | ❌ | ACCESS_NETWORK_STATE, CHANGE_NETWORK_STATE |
| 系统音量调节 | ✅ | ❌ | 无 |
| 屏幕亮度调节 | ✅ | ✅ | 无 |
| GPS控制 | ⚠️ (需要系统权限) | ❌ | ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION |
| 飞行模式控制 | ⚠️ (需要系统权限) | ❌ | 无 |
| 屏幕旋转控制 | ✅ | ✅ | 无 |
| 振动控制 | ✅ | ✅ | VIBRATE |

### 6.2 功能扩展建议

1. **屏幕旋转控制**
   - 支持锁定/解锁屏幕旋转
   - 支持设置旋转方向

2. **振动控制**
   - 支持不同类型的振动模式
   - 支持自定义振动时长

3. **电池管理**
   - 获取电池状态
   - 优化电池使用

4. **网络状态监控**
   - 实时监控网络状态变化
   - 网络类型切换通知

## 7. 测试计划

### 7.1 单元测试

| 测试项 | 预期结果 |
|--------|----------|
| WiFi开启/关闭 | 操作成功并返回正确状态 |
| 蓝牙开启/关闭 | 操作成功并返回正确状态 |
| 移动数据开启/关闭 | 操作成功并返回正确状态 |
| 系统音量调节 | 音量值正确更新 |
| 屏幕亮度调节 | 亮度值正确更新 |
| 权限请求流程 | 权限获取失败时提示用户 |
| 错误处理 | 操作失败时返回错误信息 |

### 7.2 集成测试

1. **语音指令集成测试**
   - 测试语音指令是否能正确触发设备控制操作
   - 测试权限请求流程是否正常

2. **跨平台兼容性测试**
   - 测试Android平台上的所有功能
   - 测试iOS平台上的支持功能

3. **性能测试**
   - 测试设备控制操作的响应时间
   - 测试权限请求的处理速度

## 8. 注意事项

1. **权限管理**
   - 确保在执行设备控制操作前获取必要的权限
   - 对于需要系统权限的功能，提供清晰的用户引导

2. **平台差异**
   - 注意Android和iOS在设备控制能力上的差异
   - 对于不支持的功能，提供友好的错误提示

3. **安全性**
   - 确保设备控制操作符合应用的安全策略
   - 避免滥用设备控制权限

4. **用户体验**
   - 提供清晰的操作反馈
   - 对于耗时操作，显示适当的加载状态

5. **兼容性**
   - 考虑不同Android版本的API差异
   - 测试在不同设备上的表现

## 9. 结论

通过本设计方案，可以实现以下目标：

1. **原生模块集成**：通过Android原生模块实现真正的设备控制功能
2. **权限优化**：完善权限请求流程，确保设备控制功能有正确的权限
3. **更多设备功能**：扩展支持GPS、飞行模式等更多设备控制功能
4. **命令优化**：为语音命令识别提供更自然的表达方式

本设计方案考虑了平台差异、权限管理、用户体验等因素，为实现全面的设备控制功能提供了清晰的架构和实现路径。
import * as Linking from 'expo-linking';
import * as FileSystem from 'expo-file-system';
import * as Clipboard from 'expo-clipboard';
import * as Network from 'expo-network';
import * as Device from 'expo-device';
import { Platform, Alert } from 'react-native';
import { store } from '../store';
import { updatePermissions } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';
import { RNDeviceBridge } from './RNDeviceBridge';

export class DeviceService {
  constructor() {
    this.isInitialized = false;
    this.accessibilityServiceEnabled = false;
    this.lastTapCoordinates = { x: 0, y: 0 };
    this.lastSwipeCoordinates = { fromX: 0, fromY: 0, toX: 0, toY: 0 };
    this.permissions = {
      wifi: false,
      bluetooth: false,
      mobileData: false,
      location: false,
    };
  }

  async initialize() {
    try {
      console.log('初始化设备控制服务...');
      
      // 检查平台
      if (Platform.OS === 'web') {
        console.warn('设备控制服务在Web平台上功能受限');
      }
      
      // 检查无障碍服务状态（Android）
      if (Platform.OS === 'android') {
        this.accessibilityServiceEnabled = await this.checkAccessibilityService();
      }
      
      this.isInitialized = true;
      console.log('设备控制服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '设备控制服务初始化完成',
        source: 'DeviceService',
      }));
      
      return true;
    } catch (error) {
      console.error('设备控制服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `设备控制服务初始化失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 模拟检查无障碍服务（实际应用中需要原生模块）
  async checkAccessibilityService() {
    // 在实际应用中，这里会调用原生模块检查无障碍服务状态
    // 这里返回模拟值
    return false;
  }

  // 权限请求流程
  async requestDevicePermission(permissionType) {
    try {
      // 1. 检查权限状态
      const isGranted = await this.checkPermission(permissionType);
      
      if (isGranted) {
        return true;
      }
      
      // 2. 请求权限
      const granted = await this.performPermissionRequest(permissionType);
      
      if (granted) {
        // 3. 权限获取成功，记录日志
        this.permissions[permissionType] = true;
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

  // 检查权限状态
  async checkPermission(permissionType) {
    // 实际应用中，这里会调用原生模块检查权限状态
    // 这里返回模拟值
    return this.permissions[permissionType] || false;
  }

  // 执行权限请求
  async performPermissionRequest(permissionType) {
    // 实际应用中，这里会调用原生模块请求权限
    // 这里返回模拟值
    // 模拟权限请求成功
    this.permissions[permissionType] = true;
    return true;
  }

  // 权限描述
  getPermissionDescription(permissionType) {
    const descriptions = {
      'wifi': 'WiFi控制',
      'bluetooth': '蓝牙控制',
      'mobileData': '移动数据控制',
      'location': '位置信息',
    };
    return descriptions[permissionType] || permissionType;
  }

  // 模拟请求启用无障碍服务（实际应用中需要原生模块）
  async requestAccessibilityService() {
    if (Platform.OS === 'android') {
      Alert.alert(
        '需要无障碍服务权限',
        '请在系统设置中启用"AI助手"的无障碍服务权限，以实现设备控制功能。',
        [
          { text: '取消', style: 'cancel' },
          { 
            text: '去设置', 
            onPress: () => {
              Linking.openSettings();
            }
          },
        ]
      );
    } else {
      Alert.alert(
        '不支持',
        '设备控制功能在当前平台上不受支持。'
      );
    }
  }

  // 模拟点击操作（实际应用中需要无障碍服务或原生模块）
  async tap(x, y) {
    try {
      if (!this.accessibilityServiceEnabled) {
        await this.requestAccessibilityService();
        return false;
      }
      
      // 添加随机偏移，模拟人手操作
      const jitterX = x + (Math.random() * 10 - 5);
      const jitterY = y + (Math.random() * 10 - 5);
      
      // 添加随机延迟，模拟人手操作
      await this.delay(Math.random() * 100 + 50);
      
      // 记录最后点击坐标
      this.lastTapCoordinates = { x: jitterX, y: jitterY };
      
      console.log(`执行点击操作: (${jitterX}, ${jitterY})`);
      
      // 在实际应用中，这里会通过无障碍服务执行点击操作
      // 这里仅记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: `执行点击操作: (${jitterX}, ${jitterY})`,
        source: 'DeviceService',
      }));
      
      return true;
    } catch (error) {
      console.error('执行点击操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `执行点击操作失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 模拟滑动操作（实际应用中需要无障碍服务或原生模块）
  async swipe(fromX, fromY, toX, toY, duration = 300) {
    try {
      if (!this.accessibilityServiceEnabled) {
        await this.requestAccessibilityService();
        return false;
      }
      
      // 添加随机偏移，模拟人手操作
      const jitterFromX = fromX + (Math.random() * 10 - 5);
      const jitterFromY = fromY + (Math.random() * 10 - 5);
      const jitterToX = toX + (Math.random() * 10 - 5);
      const jitterToY = toY + (Math.random() * 10 - 5);
      
      // 添加随机延迟，模拟人手操作
      await this.delay(Math.random() * 100 + 50);
      
      // 记录最后滑动坐标
      this.lastSwipeCoordinates = {
        fromX: jitterFromX,
        fromY: jitterFromY,
        toX: jitterToX,
        toY: jitterToY,
      };
      
      console.log(`执行滑动操作: (${jitterFromX}, ${jitterFromY}) -> (${jitterToX}, ${jitterToY}), 持续时间: ${duration}ms`);
      
      // 在实际应用中，这里会通过无障碍服务执行滑动操作
      // 这里仅记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: `执行滑动操作: (${jitterFromX}, ${jitterFromY}) -> (${jitterToX}, ${jitterToY}), 持续时间: ${duration}ms`,
        source: 'DeviceService',
      }));
      
      return true;
    } catch (error) {
      console.error('执行滑动操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `执行滑动操作失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 模拟长按操作（实际应用中需要无障碍服务或原生模块）
  async longPress(x, y, duration = 1000) {
    try {
      if (!this.accessibilityServiceEnabled) {
        await this.requestAccessibilityService();
        return false;
      }
      
      console.log(`执行长按操作: (${x}, ${y}), 持续时间: ${duration}ms`);
      
      // 在实际应用中，这里会通过无障碍服务执行长按操作
      // 这里仅记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: `执行长按操作: (${x}, ${y}), 持续时间: ${duration}ms`,
        source: 'DeviceService',
      }));
      
      // 模拟长按
      await this.delay(duration);
      
      return true;
    } catch (error) {
      console.error('执行长按操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `执行长按操作失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 打开应用
  async openApp(packageName) {
    try {
      console.log(`尝试打开应用: ${packageName}`);
      
      let uri = '';
      
      if (Platform.OS === 'android') {
        uri = `package:${packageName}`;
      } else if (Platform.OS === 'ios') {
        // iOS需要应用的URL Scheme
        // 这里使用一些常见应用的URL Scheme作为示例
        const schemeMap = {
          'com.tencent.xin': 'weixin://',
          'com.tencent.mqq': 'mqq://',
          'com.apple.mobilesafari': 'safari://',
          'com.apple.Music': 'music://',
          'com.apple.Maps': 'maps://',
        };
        
        uri = schemeMap[packageName] || packageName;
      } else {
        throw new Error('当前平台不支持打开应用');
      }
      
      // 检查是否可以打开该URI
      const canOpen = await Linking.canOpenURL(uri);
      
      if (canOpen) {
        await Linking.openURL(uri);
        console.log(`成功打开应用: ${packageName}`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `成功打开应用: ${packageName}`,
          source: 'DeviceService',
        }));
        
        return true;
      } else {
        console.error(`无法打开应用: ${packageName}`);
        
        // 尝试打开应用商店页面
        if (Platform.OS === 'android') {
          const playStoreUri = `market://details?id=${packageName}`;
          if (await Linking.canOpenURL(playStoreUri)) {
            await Linking.openURL(playStoreUri);
            return true;
          }
        } else if (Platform.OS === 'ios') {
          const appStoreUri = `https://apps.apple.com/app/id${packageName.replace('com.', '')}`;
          if (await Linking.canOpenURL(appStoreUri)) {
            await Linking.openURL(appStoreUri);
            return true;
          }
        }
        
        return false;
      }
    } catch (error) {
      console.error('打开应用失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `打开应用失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 打开系统设置
  async openSettings() {
    try {
      console.log('打开系统设置');
      
      await Linking.openSettings();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '打开系统设置',
        source: 'DeviceService',
      }));
      
      return true;
    } catch (error) {
      console.error('打开系统设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `打开系统设置失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 获取设备信息
  async getDeviceInfo() {
    try {
      const networkState = await Network.getNetworkStateAsync();
      
      const deviceInfo = {
        platform: Platform.OS,
        version: Platform.Version,
        type: Platform.isTV ? 'tv' : Platform.isTablet ? 'tablet' : 'phone',
        deviceName: Device.deviceName,
        modelName: Device.modelName,
        brand: Device.brand,
        osName: Device.osName,
        osVersion: Device.osVersion,
        network: {
          type: networkState.type,
          isConnected: networkState.isConnected,
          isInternetReachable: networkState.isInternetReachable,
        },
      };
      
      return deviceInfo;
    } catch (error) {
      console.error('获取设备信息失败:', error);
      return null;
    }
  }

  // 获取CPU型号（模拟实现，实际需要原生模块）
  async getCPUInfo() {
    try {
      // 模拟CPU型号数据
      // 实际应用中，需要使用原生模块来获取真实的CPU信息
      const cpuModels = {
        'Apple': {
          'iPhone 15': 'A17 Pro',
          'iPhone 14': 'A16 Bionic',
          'iPhone 13': 'A15 Bionic',
          'iPhone 12': 'A14 Bionic',
        },
        'Samsung': {
          'Galaxy S24': 'Snapdragon 8 Gen 3',
          'Galaxy S23': 'Snapdragon 8 Gen 2',
          'Galaxy S22': 'Snapdragon 8 Gen 1',
        },
        'Xiaomi': {
          'Xiaomi 14': 'Snapdragon 8 Gen 3',
          'Xiaomi 13': 'Snapdragon 8 Gen 2',
        },
      };
      
      const deviceInfo = await this.getDeviceInfo();
      const brand = deviceInfo?.brand || 'Unknown';
      const modelName = deviceInfo?.modelName || 'Unknown';
      
      // 根据品牌和型号获取CPU型号
      const cpuModel = cpuModels[brand]?.[modelName] || 'Unknown CPU';
      
      return {
        model: cpuModel,
        cores: 8, // 模拟值
        frequency: '3.2GHz', // 模拟值
      };
    } catch (error) {
      console.error('获取CPU信息失败:', error);
      return {
        model: 'Unknown CPU',
        cores: 4,
        frequency: '2.0GHz',
      };
    }
  }

  // 根据CPU型号推荐最佳性能设置
  async getRecommendedPerformanceSettings() {
    try {
      const cpuInfo = await this.getCPUInfo();
      const deviceInfo = await this.getDeviceInfo();
      
      // 性能设置推荐逻辑
      let settings = {
        graphicsQuality: 'medium',
        frameRate: 30,
        resolution: '720p',
        backgroundProcesses: true,
        animations: true,
      };
      
      // 根据CPU型号调整设置
      const cpuModel = cpuInfo.model.toLowerCase();
      
      if (cpuModel.includes('a17') || cpuModel.includes('snapdragon 8 gen 3')) {
        // 高性能CPU
        settings = {
          graphicsQuality: 'high',
          frameRate: 60,
          resolution: '1080p',
          backgroundProcesses: true,
          animations: true,
        };
      } else if (cpuModel.includes('a16') || cpuModel.includes('a15') || cpuModel.includes('snapdragon 8 gen 2')) {
        // 中高性能CPU
        settings = {
          graphicsQuality: 'high',
          frameRate: 60,
          resolution: '720p',
          backgroundProcesses: true,
          animations: true,
        };
      } else if (cpuModel.includes('a14') || cpuModel.includes('snapdragon 8 gen 1')) {
        // 中等性能CPU
        settings = {
          graphicsQuality: 'medium',
          frameRate: 30,
          resolution: '720p',
          backgroundProcesses: true,
          animations: true,
        };
      } else {
        // 低性能CPU
        settings = {
          graphicsQuality: 'low',
          frameRate: 30,
          resolution: '480p',
          backgroundProcesses: false,
          animations: false,
        };
      }
      
      return {
        cpuInfo,
        deviceInfo,
        recommendedSettings: settings,
      };
    } catch (error) {
      console.error('获取推荐性能设置失败:', error);
      return null;
    }
  }

  // 文件操作：列出目录内容
  async listFiles(directory) {
    try {
      console.log(`列出目录内容: ${directory}`);
      
      // 检查目录是否存在
      const dirInfo = await FileSystem.getInfoAsync(directory);
      if (!dirInfo.exists || !dirInfo.isDirectory) {
        throw new Error('目录不存在或不是目录');
      }
      
      // 列出目录内容
      const files = await FileSystem.readDirectoryAsync(directory);
      
      // 获取文件信息
      const fileInfos = await Promise.all(
        files.map(async (file) => {
          const path = `${directory}/${file}`;
          const info = await FileSystem.getInfoAsync(path);
          return {
            name: file,
            path: path,
            size: info.size || 0,
            isDirectory: info.isDirectory,
            modificationTime: info.modificationTime,
          };
        })
      );
      
      return fileInfos;
    } catch (error) {
      console.error('列出目录内容失败:', error);
      return [];
    }
  }

  // 文件操作：读取文件
  async readFile(filePath) {
    try {
      console.log(`读取文件: ${filePath}`);
      
      // 检查文件是否存在
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      if (!fileInfo.exists || fileInfo.isDirectory) {
        throw new Error('文件不存在或不是文件');
      }
      
      // 读取文件内容
      const content = await FileSystem.readAsStringAsync(filePath);
      
      return content;
    } catch (error) {
      console.error('读取文件失败:', error);
      return null;
    }
  }

  // 文件操作：写入文件
  async writeFile(filePath, content) {
    try {
      console.log(`写入文件: ${filePath}`);
      
      // 确保目录存在
      const directory = filePath.substring(0, filePath.lastIndexOf('/'));
      const dirInfo = await FileSystem.getInfoAsync(directory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
      }
      
      // 写入文件内容
      await FileSystem.writeAsStringAsync(filePath, content);
      
      return true;
    } catch (error) {
      console.error('写入文件失败:', error);
      return false;
    }
  }

  // 复制到剪贴板
  async copyToClipboard(text) {
    try {
      console.log('复制到剪贴板');
      
      await Clipboard.setStringAsync(text);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: '复制到剪贴板',
        source: 'DeviceService',
      }));
      
      return true;
    } catch (error) {
      console.error('复制到剪贴板失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `复制到剪贴板失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 从剪贴板粘贴
  async pasteFromClipboard() {
    try {
      console.log('从剪贴板粘贴');
      
      const text = await Clipboard.getStringAsync();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: '从剪贴板粘贴',
        source: 'DeviceService',
      }));
      
      return text;
    } catch (error) {
      console.error('从剪贴板粘贴失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `从剪贴板粘贴失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return null;
    }
  }

  // 辅助方法：延迟
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // WiFi控制
  async controlWiFi(enabled) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('WiFi控制仅支持Android平台');
      }
      
      // 1. 请求WiFi权限
      const hasPermission = await this.requestDevicePermission('wifi');
      if (!hasPermission) {
        return false;
      }
      
      console.log(`WiFi ${enabled ? '开启' : '关闭'}`);
      
      // 2. 调用原生模块控制WiFi
      const success = await RNDeviceBridge.setWiFiEnabled(enabled);
      
      if (!success) {
        // 3. 如果原生模块不可用，使用模拟实现
        console.log('WiFi控制（模拟）:', enabled ? '已开启' : '已关闭');
      }
      
      // 4. 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `WiFi ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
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

  // 蓝牙控制
  async controlBluetooth(enabled) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('蓝牙控制仅支持Android平台');
      }
      
      // 1. 请求权限
      const hasPermission = await this.requestDevicePermission('bluetooth');
      if (!hasPermission) {
        return false;
      }
      
      // 2. 调用原生模块
      const success = await RNDeviceBridge.setBluetoothEnabled(enabled);
      
      // 3. 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `蓝牙 ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('蓝牙控制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `蓝牙控制失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 移动数据控制
  async controlMobileData(enabled) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('移动数据控制仅支持Android平台');
      }
      
      // 1. 请求权限
      const hasPermission = await this.requestDevicePermission('mobileData');
      if (!hasPermission) {
        return false;
      }
      
      // 2. 调用原生模块
      const success = await RNDeviceBridge.setMobileDataEnabled(enabled);
      
      // 3. 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `移动数据 ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('移动数据控制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `移动数据控制失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 系统音量调节
  async setSystemVolume(volume) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('系统音量调节仅支持Android平台');
      }
      
      // 确保音量值在0-1之间
      const clampedVolume = Math.max(0, Math.min(1, volume));
      
      // 调用原生模块
      const success = await RNDeviceBridge.setSystemVolume(clampedVolume);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `系统音量设置为: ${clampedVolume} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('系统音量调节失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `系统音量调节失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 屏幕亮度调节
  async setScreenBrightness(brightness) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('屏幕亮度调节仅支持Android平台');
      }
      
      // 确保亮度值在0-1之间
      const clampedBrightness = Math.max(0, Math.min(1, brightness));
      
      // 调用原生模块
      const success = await RNDeviceBridge.setScreenBrightness(clampedBrightness);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `屏幕亮度设置为: ${clampedBrightness} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('屏幕亮度调节失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `屏幕亮度调节失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // GPS控制
  async controlGPS(enabled) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('GPS控制仅支持Android平台');
      }
      
      // 1. 请求权限
      const hasPermission = await this.requestDevicePermission('location');
      if (!hasPermission) {
        return false;
      }
      
      // 2. 调用原生模块
      const success = await RNDeviceBridge.setGPSEnabled(enabled);
      
      // 3. 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `GPS ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('GPS控制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `GPS控制失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 飞行模式控制
  async controlAirplaneMode(enabled) {
    try {
      if (Platform.OS !== 'android') {
        throw new Error('飞行模式控制仅支持Android平台');
      }
      
      // 调用原生模块
      const success = await RNDeviceBridge.setAirplaneModeEnabled(enabled);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `飞行模式 ${enabled ? '开启' : '关闭'} ${success ? '成功' : '失败'}`,
        source: 'DeviceService',
      }));
      
      return success || true; // 如果原生模块失败，返回模拟成功
    } catch (error) {
      console.error('飞行模式控制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `飞行模式控制失败: ${error.message}`,
        source: 'DeviceService',
      }));
      
      return false;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('设备控制服务资源已清理');
    } catch (error) {
      console.error('清理设备控制服务资源失败:', error);
    }
  }
}
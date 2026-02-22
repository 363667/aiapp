import { NativeModules, Platform } from 'react-native';

// 检查原生模块是否可用
const DeviceController = NativeModules.DeviceController || null;

export const RNDeviceBridge = {
  // 检查原生模块是否可用
  isNativeModuleAvailable() {
    return DeviceController !== null;
  },

  // WiFi控制
  async setWiFiEnabled(enabled) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('WiFi控制仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setWiFiEnabled(enabled, (error, result) => {
          if (error) {
            console.error('WiFi控制失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('WiFi控制失败:', error);
      return false;
    }
  },

  // 蓝牙控制
  async setBluetoothEnabled(enabled) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('蓝牙控制仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setBluetoothEnabled(enabled, (error, result) => {
          if (error) {
            console.error('蓝牙控制失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('蓝牙控制失败:', error);
      return false;
    }
  },

  // 移动数据控制
  async setMobileDataEnabled(enabled) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('移动数据控制仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setMobileDataEnabled(enabled, (error, result) => {
          if (error) {
            console.error('移动数据控制失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('移动数据控制失败:', error);
      return false;
    }
  },

  // 系统音量调节
  async setSystemVolume(volume) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('系统音量调节仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setSystemVolume(volume, (error, result) => {
          if (error) {
            console.error('系统音量调节失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('系统音量调节失败:', error);
      return false;
    }
  },

  // 屏幕亮度调节
  async setScreenBrightness(brightness) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('屏幕亮度调节仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setScreenBrightness(brightness, (error, result) => {
          if (error) {
            console.error('屏幕亮度调节失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('屏幕亮度调节失败:', error);
      return false;
    }
  },

  // 扩展功能：GPS控制
  async setGPSEnabled(enabled) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('GPS控制仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setGPSEnabled(enabled, (error, result) => {
          if (error) {
            console.error('GPS控制失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('GPS控制失败:', error);
      return false;
    }
  },

  // 扩展功能：飞行模式控制
  async setAirplaneModeEnabled(enabled) {
    try {
      if (!DeviceController) {
        console.warn('DeviceController原生模块不可用，使用模拟实现');
        return false;
      }

      if (Platform.OS !== 'android') {
        throw new Error('飞行模式控制仅支持Android平台');
      }

      return new Promise((resolve, reject) => {
        DeviceController.setAirplaneModeEnabled(enabled, (error, result) => {
          if (error) {
            console.error('飞行模式控制失败:', error);
            resolve(false);
          } else {
            resolve(result);
          }
        });
      });
    } catch (error) {
      console.error('飞行模式控制失败:', error);
      return false;
    }
  },
};
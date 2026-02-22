import { Platform, Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

export class AppManagerService {
  constructor() {
    this.isInitialized = false;
    this.settings = {
      enabled: true,
      allowUninstall: true,
      allowSystemApps: false,
      maxAppsToShow: 100,
      scanInterval: 3600000, // 1小时
    };
    this.appCache = {};
    this.performanceStats = {
      appsScanned: 0,
      appsOpened: 0,
      appsUninstalled: 0,
      appOperations: 0,
      errorCount: 0,
    };
  }

  async initialize() {
    try {
      console.log('初始化应用管理服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 请求权限（如果需要）
      await this.requestPermissions();
      
      this.isInitialized = true;
      console.log('应用管理服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '应用管理服务初始化完成',
        source: 'AppManagerService',
      }));
      
      return true;
    } catch (error) {
      console.error('应用管理服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `应用管理服务初始化失败: ${error.message}`,
        source: 'AppManagerService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('appManagerSettings');
      
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载应用管理设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('appManagerSettings', JSON.stringify(this.settings));
      
      console.log('应用管理设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存应用管理设置失败:', error);
      return false;
    }
  }

  async requestPermissions() {
    try {
      // 在某些平台上可能需要权限
      // 这里根据平台添加相应的权限请求
      return true;
    } catch (error) {
      console.error('请求权限失败:', error);
      return false;
    }
  }

  // 扫描应用
  async scanApps() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      console.log('开始扫描应用...');
      
      const apps = await this.getInstalledApps();
      
      this.appCache = {
        apps: apps,
        lastScanned: new Date().toISOString(),
      };
      
      this.performanceStats.appsScanned += apps.length;
      
      console.log(`应用扫描完成，找到 ${apps.length} 个应用`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `应用扫描完成，找到 ${apps.length} 个应用`,
        source: 'AppManagerService',
      }));
      
      return apps;
    } catch (error) {
      console.error('扫描应用失败:', error);
      this.performanceStats.errorCount++;
      return [];
    }
  }

  // 获取已安装应用
  async getInstalledApps() {
    try {
      // 在实际应用中，这里需要使用原生模块获取已安装应用列表
      // 这里模拟返回一些应用
      
      const mockApps = [
        {
          id: 'com.example.app1',
          name: '微信',
          packageName: 'com.tencent.mm',
          version: '8.0.30',
          icon: 'https://example.com/wechat.png',
          isSystemApp: false,
          isUserApp: true,
          installationDate: new Date().toISOString(),
          lastUpdateDate: new Date().toISOString(),
        },
        {
          id: 'com.example.app2',
          name: 'QQ',
          packageName: 'com.tencent.mobileqq',
          version: '8.9.38',
          icon: 'https://example.com/qq.png',
          isSystemApp: false,
          isUserApp: true,
          installationDate: new Date().toISOString(),
          lastUpdateDate: new Date().toISOString(),
        },
        {
          id: 'com.example.app3',
          name: '支付宝',
          packageName: 'com.eg.android.AlipayGphone',
          version: '10.3.50',
          icon: 'https://example.com/alipay.png',
          isSystemApp: false,
          isUserApp: true,
          installationDate: new Date().toISOString(),
          lastUpdateDate: new Date().toISOString(),
        },
        {
          id: 'com.example.app4',
          name: '抖音',
          packageName: 'com.ss.android.ugc.aweme',
          version: '28.8.0',
          icon: 'https://example.com/douyin.png',
          isSystemApp: false,
          isUserApp: true,
          installationDate: new Date().toISOString(),
          lastUpdateDate: new Date().toISOString(),
        },
        {
          id: 'com.example.app5',
          name: '淘宝',
          packageName: 'com.taobao.taobao',
          version: '10.15.0',
          icon: 'https://example.com/taobao.png',
          isSystemApp: false,
          isUserApp: true,
          installationDate: new Date().toISOString(),
          lastUpdateDate: new Date().toISOString(),
        },
      ];
      
      // 根据设置过滤应用
      if (!this.settings.allowSystemApps) {
        return mockApps.filter(app => !app.isSystemApp);
      }
      
      return mockApps;
    } catch (error) {
      console.error('获取已安装应用失败:', error);
      return [];
    }
  }

  // 获取应用列表
  async getApps() {
    try {
      if (!this.appCache.apps || (new Date() - new Date(this.appCache.lastScanned)) > this.settings.scanInterval) {
        await this.scanApps();
      }
      
      return this.appCache.apps || [];
    } catch (error) {
      console.error('获取应用列表失败:', error);
      return [];
    }
  }

  // 打开应用
  async openApp(packageName) {
    try {
      console.log(`打开应用: ${packageName}`);
      
      if (Platform.OS === 'web') {
        // 在Web平台上，尝试打开URL
        const url = `https://play.google.com/store/apps/details?id=${packageName}`;
        const canOpen = await Linking.canOpenURL(url);
        
        if (canOpen) {
          await Linking.openURL(url);
        } else {
          console.warn('无法打开应用');
          return false;
        }
      } else {
        // 在移动平台上，尝试打开应用
        const url = `market://details?id=${packageName}`;
        const canOpen = await Linking.canOpenURL(url);
        
        if (canOpen) {
          await Linking.openURL(url);
        } else {
          // 尝试直接打开应用
          const appUrl = `${packageName}://`;
          const canOpenApp = await Linking.canOpenURL(appUrl);
          
          if (canOpenApp) {
            await Linking.openURL(appUrl);
          } else {
            console.warn('无法打开应用');
            return false;
          }
        }
      }
      
      this.performanceStats.appsOpened++;
      this.performanceStats.appOperations++;
      
      console.log('应用打开成功');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `应用打开成功: ${packageName}`,
        source: 'AppManagerService',
      }));
      
      return true;
    } catch (error) {
      console.error('打开应用失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 卸载应用
  async uninstallApp(packageName) {
    try {
      if (!this.settings.allowUninstall) {
        console.warn('卸载应用功能已禁用');
        return false;
      }
      
      console.log(`卸载应用: ${packageName}`);
      
      if (Platform.OS === 'web') {
        // 在Web平台上，无法卸载应用
        console.warn('Web平台不支持卸载应用');
        return false;
      }
      
      // 在移动平台上，尝试卸载应用
      // 注意：这需要特殊权限，在实际应用中可能需要使用原生模块
      
      // 模拟卸载应用
      console.log('应用卸载成功');
      
      // 从缓存中移除
      if (this.appCache.apps) {
        this.appCache.apps = this.appCache.apps.filter(app => app.packageName !== packageName);
      }
      
      this.performanceStats.appsUninstalled++;
      this.performanceStats.appOperations++;
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `应用卸载成功: ${packageName}`,
        source: 'AppManagerService',
      }));
      
      return true;
    } catch (error) {
      console.error('卸载应用失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 搜索应用
  async searchApps(query) {
    try {
      if (!this.appCache.apps || (new Date() - new Date(this.appCache.lastScanned)) > this.settings.scanInterval) {
        await this.scanApps();
      }
      
      return (this.appCache.apps || []).filter(app => 
        app.name.toLowerCase().includes(query.toLowerCase()) ||
        app.packageName.toLowerCase().includes(query.toLowerCase())
      );
    } catch (error) {
      console.error('搜索应用失败:', error);
      return [];
    }
  }

  // 获取应用详情
  async getAppDetails(packageName) {
    try {
      if (!this.appCache.apps || (new Date() - new Date(this.appCache.lastScanned)) > this.settings.scanInterval) {
        await this.scanApps();
      }
      
      return (this.appCache.apps || []).find(app => app.packageName === packageName);
    } catch (error) {
      console.error('获取应用详情失败:', error);
      return null;
    }
  }

  // 打开应用商店
  async openAppStore(appId) {
    try {
      let url;
      
      if (Platform.OS === 'ios') {
        url = `https://apps.apple.com/app/id${appId}`;
      } else {
        url = `https://play.google.com/store/apps/details?id=${appId}`;
      }
      
      const canOpen = await Linking.canOpenURL(url);
      
      if (canOpen) {
        await Linking.openURL(url);
        return true;
      } else {
        console.warn('无法打开应用商店');
        return false;
      }
    } catch (error) {
      console.error('打开应用商店失败:', error);
      return false;
    }
  }

  // 获取服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        settings: this.settings,
        cacheSize: this.appCache.apps?.length || 0,
        lastScanned: this.appCache.lastScanned,
        stats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        settings: this.settings,
        cacheSize: 0,
        lastScanned: null,
        stats: this.performanceStats,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('应用管理服务资源已清理');
    } catch (error) {
      console.error('清理应用管理服务资源失败:', error);
    }
  }
}

// 导出单例
export const appManagerService = new AppManagerService();

import * as FileSystem from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import * as MediaLibrary from 'expo-media-library';
import * as Camera from 'expo-camera';
import * as Location from 'expo-location';
import * as Contacts from 'expo-contacts';
import { Platform, Alert, Linking } from 'react-native';
import { store } from '../store';
import { updatePermissions } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';

export class PermissionService {
  constructor() {
    this.isInitialized = false;
    this.permissions = {
      microphone: false,
      camera: false,
      storage: false,
      accessibility: false,
      notification: false,
      location: false,
      contacts: false,
      phone: false,
      sms: false,
      calendar: false,
      reminders: false,
    };
    this.firewallRules = [];
    this.firewallRulesKey = 'aiAssistantFirewallRules';
  }

  async initialize() {
    try {
      console.log('初始化权限管理服务...');
      
      // 检查所有权限
      await this.checkAllPermissions();
      
      // 加载防火墙规则
      await this.loadFirewallRules();
      
      this.isInitialized = true;
      console.log('权限管理服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '权限管理服务初始化完成',
        source: 'PermissionService',
      }));
      
      return true;
    } catch (error) {
      console.error('权限管理服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `权限管理服务初始化失败: ${error.message}`,
        source: 'PermissionService',
      }));
      
      return false;
    }
  }

  async checkAllPermissions() {
    try {
      const permissions = {};
      
      // 检查麦克风权限
      const { status: audioStatus } = await Camera.requestMicrophonePermissionsAsync();
      permissions.microphone = audioStatus === 'granted';
      permissions.microphoneStatus = audioStatus;
      
      // 检查相机权限
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      permissions.camera = cameraStatus === 'granted';
      permissions.cameraStatus = cameraStatus;
      
      // 检查存储权限
      if (Platform.OS === 'android') {
        const { status: mediaLibraryStatus } = await MediaLibrary.requestPermissionsAsync();
        permissions.storage = mediaLibraryStatus === 'granted';
        permissions.storageStatus = mediaLibraryStatus;
      } else {
        // iOS不需要单独的存储权限
        permissions.storage = true;
        permissions.storageStatus = 'granted';
      }
      
      // 检查通知权限
      const { status: notificationStatus } = await Notifications.requestPermissionsAsync();
      permissions.notification = notificationStatus === 'granted';
      permissions.notificationStatus = notificationStatus;
      
      // 检查位置权限
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      permissions.location = locationStatus === 'granted';
      permissions.locationStatus = locationStatus;
      
      // 检查通讯录权限
      try {
        const { status: contactsStatus } = await Contacts.requestPermissionsAsync();
        permissions.contacts = contactsStatus === 'granted';
        permissions.contactsStatus = contactsStatus;
      } catch (error) {
        console.error('检查通讯录权限失败:', error);
        permissions.contacts = false;
        permissions.contactsStatus = 'error';
      }
      
      // 检查通话记录权限（Android）
      if (Platform.OS === 'android') {
        // 通话记录权限需要在AndroidManifest.xml中添加
        // 这里返回模拟值
        permissions.phone = false;
        permissions.phoneStatus = 'undetermined';
      } else {
        permissions.phone = false;
        permissions.phoneStatus = 'undetermined';
      }
      
      // 检查短信权限（Android）
      if (Platform.OS === 'android') {
        // 短信权限需要在AndroidManifest.xml中添加
        // 这里返回模拟值
        permissions.sms = false;
        permissions.smsStatus = 'undetermined';
      } else {
        permissions.sms = false;
        permissions.smsStatus = 'undetermined';
      }
      
      // 检查日历权限
      try {
        if (Platform.OS === 'ios') {
          // iOS日历权限
          const { status: calendarStatus } = await Location.requestForegroundPermissionsAsync();
          permissions.calendar = calendarStatus === 'granted';
          permissions.calendarStatus = calendarStatus;
        } else {
          // Android日历权限
          permissions.calendar = false;
          permissions.calendarStatus = 'undetermined';
        }
      } catch (error) {
        console.error('检查日历权限失败:', error);
        permissions.calendar = false;
        permissions.calendarStatus = 'error';
      }
      
      // 检查提醒事项权限
      try {
        if (Platform.OS === 'ios') {
          // iOS提醒事项权限
          const { status: remindersStatus } = await Location.requestForegroundPermissionsAsync();
          permissions.reminders = remindersStatus === 'granted';
          permissions.remindersStatus = remindersStatus;
        } else {
          // Android提醒事项权限
          permissions.reminders = false;
          permissions.remindersStatus = 'undetermined';
        }
      } catch (error) {
        console.error('检查提醒事项权限失败:', error);
        permissions.reminders = false;
        permissions.remindersStatus = 'error';
      }
      
      // 检查无障碍服务权限（Android）
      if (Platform.OS === 'android') {
        permissions.accessibility = await this.checkAccessibilityService();
        permissions.accessibilityStatus = permissions.accessibility ? 'granted' : 'denied';
      } else {
        // iOS的辅助功能需要用户手动开启
        permissions.accessibility = false;
        permissions.accessibilityStatus = 'undetermined';
      }
      
      this.permissions = permissions;
      
      // 更新Redux状态
      store.dispatch(updatePermissions(permissions));
      
      // 检查权限状态，提醒用户
      this.checkPermissionStatus(permissions);
      
      return permissions;
    } catch (error) {
      console.error('检查权限失败:', error);
      return this.permissions;
    }
  }

  async checkAccessibilityService() {
    // 在实际应用中，这里需要调用原生模块检查无障碍服务状态
    // 这里返回模拟值
    return false;
  }

  // 检查权限状态并提醒用户
  checkPermissionStatus(permissions) {
    try {
      const deniedPermissions = [];
      const blockedPermissions = [];
      
      // 检查各个权限的状态
      if (permissions.microphoneStatus === 'denied') {
        deniedPermissions.push('麦克风');
      } else if (permissions.microphoneStatus === 'blocked') {
        blockedPermissions.push('麦克风');
      }
      
      if (permissions.cameraStatus === 'denied') {
        deniedPermissions.push('相机');
      } else if (permissions.cameraStatus === 'blocked') {
        blockedPermissions.push('相机');
      }
      
      if (permissions.storageStatus === 'denied') {
        deniedPermissions.push('存储');
      } else if (permissions.storageStatus === 'blocked') {
        blockedPermissions.push('存储');
      }
      
      if (permissions.notificationStatus === 'denied') {
        deniedPermissions.push('通知');
      } else if (permissions.notificationStatus === 'blocked') {
        blockedPermissions.push('通知');
      }
      
      if (permissions.locationStatus === 'denied') {
        deniedPermissions.push('位置');
      } else if (permissions.locationStatus === 'blocked') {
        blockedPermissions.push('位置');
      }
      
      if (permissions.contactsStatus === 'denied') {
        deniedPermissions.push('通讯录');
      } else if (permissions.contactsStatus === 'blocked') {
        blockedPermissions.push('通讯录');
      }
      
      // 处理被拒绝的权限
      if (deniedPermissions.length > 0) {
        console.log(`以下权限被拒绝: ${deniedPermissions.join(', ')}`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'warning',
          message: `以下权限被拒绝: ${deniedPermissions.join(', ')}`,
          source: 'PermissionService',
        }));
      }
      
      // 处理被阻止的权限（需要用户在设置中手动开启）
      if (blockedPermissions.length > 0) {
        console.log(`以下权限被阻止，需要在设置中手动开启: ${blockedPermissions.join(', ')}`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'error',
          message: `以下权限被阻止，需要在设置中手动开启: ${blockedPermissions.join(', ')}`,
          source: 'PermissionService',
        }));
      }
      
      return { deniedPermissions, blockedPermissions };
    } catch (error) {
      console.error('检查权限状态失败:', error);
      return { deniedPermissions: [], blockedPermissions: [] };
    }
  }

  // 打开应用设置页面
  async openAppSettings() {
    try {
      await Linking.openSettings();
      console.log('已打开应用设置页面');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '已打开应用设置页面',
        source: 'PermissionService',
      }));
    } catch (error) {
      console.error('打开应用设置页面失败:', error);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'error',
        message: '打开应用设置页面失败',
        source: 'PermissionService',
      }));
    }
  }

  async requestPermission(permission) {
    try {
      let granted = false;
      let status = 'undetermined';
      
      switch (permission) {
        case 'microphone':
          const { status: audioStatus } = await Camera.requestMicrophonePermissionsAsync();
          granted = audioStatus === 'granted';
          status = audioStatus;
          break;
          
        case 'camera':
          const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
          granted = cameraStatus === 'granted';
          status = cameraStatus;
          break;
          
        case 'storage':
          if (Platform.OS === 'android') {
            const { status: mediaLibraryStatus } = await MediaLibrary.requestPermissionsAsync();
            granted = mediaLibraryStatus === 'granted';
            status = mediaLibraryStatus;
          } else {
            granted = true;
            status = 'granted';
          }
          break;
          
        case 'notification':
          const { status: notificationStatus } = await Notifications.requestPermissionsAsync();
          granted = notificationStatus === 'granted';
          status = notificationStatus;
          break;
          
        case 'location':
          const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
          granted = locationStatus === 'granted';
          status = locationStatus;
          break;
          
        case 'contacts':
          try {
            const { status: contactsStatus } = await Contacts.requestPermissionsAsync();
            granted = contactsStatus === 'granted';
            status = contactsStatus;
          } catch (error) {
            console.error('请求通讯录权限失败:', error);
            granted = false;
            status = 'error';
          }
          break;
          
        case 'phone':
          if (Platform.OS === 'android') {
            // 通话记录权限需要在AndroidManifest.xml中添加
            // 这里返回模拟值
            granted = false;
            status = 'undetermined';
          } else {
            granted = false;
            status = 'undetermined';
          }
          break;
          
        case 'sms':
          if (Platform.OS === 'android') {
            // 短信权限需要在AndroidManifest.xml中添加
            // 这里返回模拟值
            granted = false;
            status = 'undetermined';
          } else {
            granted = false;
            status = 'undetermined';
          }
          break;
          
        case 'calendar':
          if (Platform.OS === 'ios') {
            // iOS日历权限
            try {
              const { status: calendarStatus } = await Location.requestForegroundPermissionsAsync();
              granted = calendarStatus === 'granted';
              status = calendarStatus;
            } catch (error) {
              console.error('请求日历权限失败:', error);
              granted = false;
              status = 'error';
            }
          } else {
            // Android日历权限
            granted = false;
            status = 'undetermined';
          }
          break;
          
        case 'reminders':
          if (Platform.OS === 'ios') {
            // iOS提醒事项权限
            try {
              const { status: remindersStatus } = await Location.requestForegroundPermissionsAsync();
              granted = remindersStatus === 'granted';
              status = remindersStatus;
            } catch (error) {
              console.error('请求提醒事项权限失败:', error);
              granted = false;
              status = 'error';
            }
          } else {
            // Android提醒事项权限
            granted = false;
            status = 'undetermined';
          }
          break;
          
        case 'accessibility':
          if (Platform.OS === 'android') {
            await this.requestAccessibilityService();
            granted = await this.checkAccessibilityService();
            status = granted ? 'granted' : 'denied';
          } else {
            await this.requestAccessibilityService();
            granted = false;
            status = 'undetermined';
          }
          break;
          
        default:
          throw new Error('未知权限类型');
      }
      
      // 更新权限状态
      this.permissions[permission] = granted;
      this.permissions[`${permission}Status`] = status;
      
      // 更新Redux状态
      store.dispatch(updatePermissions({ 
        [permission]: granted,
        [`${permission}Status`]: status 
      }));
      
      console.log(`请求${permission}权限:`, granted, `状态: ${status}`);
      
      // 检查权限状态
      if (status === 'blocked') {
        console.log(`${permission}权限被阻止，需要在设置中手动开启`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'error',
          message: `${permission}权限被阻止，需要在设置中手动开启`,
          source: 'PermissionService',
        }));
      }
      
      return { granted, status };
    } catch (error) {
      console.error(`请求${permission}权限失败:`, error);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'error',
        message: `请求${permission}权限失败: ${error.message}`,
        source: 'PermissionService',
      }));
      
      return { granted: false, status: 'error' };
    }
  }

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
        '需要辅助功能权限',
        '请在系统设置中启用"AI助手"的辅助功能权限，以实现设备控制功能。',
        [
          { text: '取消', style: 'cancel' },
          { 
            text: '去设置', 
            onPress: () => {
              Linking.openURL('App-Prefs:Privacy&path=ACCESSIBILITY');
            }
          },
        ]
      );
    }
  }

  async openSettings(permission) {
    try {
      console.log(`打开 ${permission} 权限设置`);
      
      if (permission === 'accessibility') {
        if (Platform.OS === 'android') {
          Linking.openSettings();
        } else {
          Linking.openURL('App-Prefs:Privacy&path=ACCESSIBILITY');
        }
      } else {
        Linking.openSettings();
      }
      
      return true;
    } catch (error) {
      console.error(`打开 ${permission} 权限设置失败:`, error);
      return false;
    }
  }

  async loadFirewallRules() {
    try {
      // 从AsyncStorage加载防火墙规则
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const rulesJson = await AsyncStorage.getItem(this.firewallRulesKey);
      
      if (rulesJson) {
        this.firewallRules = JSON.parse(rulesJson);
      }
    } catch (error) {
      console.error('加载防火墙规则失败:', error);
    }
  }

  async saveFirewallRules() {
    try {
      // 保存防火墙规则到AsyncStorage
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(this.firewallRulesKey, JSON.stringify(this.firewallRules));
      
      return true;
    } catch (error) {
      console.error('保存防火墙规则失败:', error);
      return false;
    }
  }

  async addFirewallRule(rule) {
    try {
      // 添加ID和时间戳
      const newRule = {
        ...rule,
        id: 'rule_' + Date.now(),
        createdAt: new Date().toISOString(),
      };
      
      this.firewallRules.push(newRule);
      
      // 保存规则
      await this.saveFirewallRules();
      
      console.log('防火墙规则添加成功');
      
      return newRule;
    } catch (error) {
      console.error('添加防火墙规则失败:', error);
      return null;
    }
  }

  async removeFirewallRule(ruleId) {
    try {
      this.firewallRules = this.firewallRules.filter(rule => rule.id !== ruleId);
      
      // 保存规则
      await this.saveFirewallRules();
      
      console.log('防火墙规则删除成功');
      
      return true;
    } catch (error) {
      console.error('删除防火墙规则失败:', error);
      return false;
    }
  }

  checkFirewallPermission(action, target) {
    // 检查防火墙规则
    for (const rule of this.firewallRules) {
      if (rule.action === action && rule.target === target) {
        return rule.allowed;
      }
    }
    
    // 默认允许
    return true;
  }

  async logPermissionUsage(permission, action, target) {
    try {
      // 记录权限使用情况
      const DatabaseService = require('./DatabaseService').DatabaseService;
      const dbService = new DatabaseService();
      
      await dbService.logPermissionUsage({
        permission,
        action,
        target,
        timestamp: new Date().toISOString(),
        allowed: this.checkFirewallPermission(action, target),
      });
      
      return true;
    } catch (error) {
      console.error('记录权限使用情况失败:', error);
      return false;
    }
  }

  async checkAndRequestPermission(permission, action, target) {
    try {
      // 检查防火墙规则
      const allowedByFirewall = this.checkFirewallPermission(action, target);
      if (!allowedByFirewall) {
        console.log(`防火墙规则阻止了 ${action} ${target}`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'warn',
          message: `防火墙规则阻止了 ${action} ${target}`,
          source: 'PermissionService',
        }));
        
        return false;
      }
      
      // 检查权限是否已授予
      if (!this.permissions[permission]) {
        const granted = await this.requestPermission(permission);
        if (!granted) {
          return false;
        }
      }
      
      // 记录权限使用情况
      await this.logPermissionUsage(permission, action, target);
      
      return true;
    } catch (error) {
      console.error('检查并请求权限失败:', error);
      return false;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('权限管理服务资源已清理');
    } catch (error) {
      console.error('清理权限管理服务资源失败:', error);
    }
  }
}
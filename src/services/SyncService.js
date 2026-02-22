import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { store } from '../store';
import {
  setIsServer,
  setIsClient,
  setIsSyncing,
  setAvailableDevices,
  addAvailableDevice,
  removeAvailableDevice,
  setConnectedDevices,
  addConnectedDevice,
  removeConnectedDevice,
  setSyncStatus,
  setLastSyncTime,
  setSyncProgress,
} from '../store/slices/syncSlice';
import { addLog } from '../store/slices/devSlice';
import { personalizationService } from './PersonalizationService';
import { gameService } from './GameService';
import { databaseService } from './DatabaseService';
import { modelService } from './ModelService';
import { offlineService } from './OfflineService';

export class SyncService {
  constructor() {
    this.isInitialized = false;
    this.isServerRunning = false;
    this.isClientConnected = false;
    this.server = null;
    this.client = null;
    this.peers = [];
    this.availableDevices = [];
    this.connectedDevices = [];
    this.syncInterval = null;
    this.discoveryInterval = null;
    this.serverPort = 8080;
    this.syncDataKey = 'aiAssistantSyncData';
    this.backupDirectory = `${FileSystem.documentDirectory}backups/`;
    this.maxBackupCount = 5;
  }

  async initialize() {
    try {
      console.log('初始化跨设备同步服务...');
      
      // 创建备份目录
      await this.createBackupDirectory();
      
      // 检查网络状态
      const networkState = await Network.getNetworkStateAsync();
      if (!networkState.isConnected || networkState.type !== 'wifi') {
        console.warn('跨设备同步需要WiFi连接');
      }
      
      // 加载同步设置
      await this.loadSyncSettings();
      
      this.isInitialized = true;
      console.log('跨设备同步服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '跨设备同步服务初始化完成',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('跨设备同步服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `跨设备同步服务初始化失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  async loadSyncSettings() {
    try {
      // 从AsyncStorage加载同步设置
      const settingsJson = await AsyncStorage.getItem(this.syncDataKey);
      
      if (settingsJson) {
        const settings = JSON.parse(settingsJson);
        // 应用设置
        if (settings.lastSyncTime) {
          store.dispatch(setLastSyncTime(settings.lastSyncTime));
        }
      }
    } catch (error) {
      console.error('加载同步设置失败:', error);
    }
  }

  async saveSyncSettings(settings) {
    try {
      // 加载现有设置
      const existingJson = await AsyncStorage.getItem(this.syncDataKey);
      const existingSettings = existingJson ? JSON.parse(existingJson) : {};
      
      // 合并设置
      const updatedSettings = { ...existingSettings, ...settings };
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(this.syncDataKey, JSON.stringify(updatedSettings));
      
      return true;
    } catch (error) {
      console.error('保存同步设置失败:', error);
      return false;
    }
  }

  async startServer() {
    try {
      if (this.isServerRunning) {
        throw new Error('服务器已经在运行');
      }
      
      console.log('启动同步服务器...');
      
      // 检查网络状态
      const networkState = await Network.getNetworkStateAsync();
      if (!networkState.isConnected || networkState.type !== 'wifi') {
        throw new Error('需要WiFi连接才能启动服务器');
      }
      
      // 在实际应用中，这里会启动WebSocket服务器
      // 这里使用模拟实现
      this.isServerRunning = true;
      store.dispatch(setIsServer(true));
      
      // 开始设备发现
      this.startDeviceDiscovery();
      
      console.log('同步服务器已启动');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '同步服务器已启动',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('启动同步服务器失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `启动同步服务器失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  async stopServer() {
    try {
      if (!this.isServerRunning) {
        return true;
      }
      
      console.log('停止同步服务器...');
      
      // 停止设备发现
      this.stopDeviceDiscovery();
      
      // 断开所有连接
      this.disconnectAllPeers();
      
      this.isServerRunning = false;
      store.dispatch(setIsServer(false));
      
      console.log('同步服务器已停止');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '同步服务器已停止',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('停止同步服务器失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止同步服务器失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  async connectToServer(serverAddress) {
    try {
      if (this.isClientConnected) {
        throw new Error('已经连接到服务器');
      }
      
      console.log(`连接到同步服务器: ${serverAddress}`);
      
      // 检查网络状态
      const networkState = await Network.getNetworkStateAsync();
      if (!networkState.isConnected || networkState.type !== 'wifi') {
        throw new Error('需要WiFi连接才能连接到服务器');
      }
      
      // 在实际应用中，这里会连接到WebSocket服务器
      // 这里使用模拟实现
      this.isClientConnected = true;
      store.dispatch(setIsClient(true));
      
      // 模拟连接成功
      const serverDevice = {
        id: 'server_' + Date.now(),
        name: '同步服务器',
        address: serverAddress,
        connected: true,
      };
      
      this.connectedDevices.push(serverDevice);
      store.dispatch(addConnectedDevice(serverDevice));
      
      console.log('已连接到同步服务器');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `已连接到同步服务器: ${serverAddress}`,
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('连接到同步服务器失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `连接到同步服务器失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  async disconnectFromServer() {
    try {
      if (!this.isClientConnected) {
        return true;
      }
      
      console.log('断开与同步服务器的连接...');
      
      // 移除所有连接的设备
      this.connectedDevices.forEach(device => {
        store.dispatch(removeConnectedDevice(device.id));
      });
      
      this.connectedDevices = [];
      this.isClientConnected = false;
      store.dispatch(setIsClient(false));
      
      console.log('已断开与同步服务器的连接');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '已断开与同步服务器的连接',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('断开与同步服务器的连接失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `断开与同步服务器的连接失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  startDeviceDiscovery() {
    console.log('开始设备发现...');
    
    // 模拟设备发现
    this.discoveryInterval = setInterval(async () => {
      try {
        // 模拟发现新设备
        const random = Math.random();
        if (random < 0.3) { // 30%的概率发现新设备
          const newDevice = {
            id: 'device_' + Date.now(),
            name: `设备 ${Math.floor(Math.random() * 1000)}`,
            address: `192.168.1.${Math.floor(Math.random() * 255) + 1}`,
            connected: false,
          };
          
          // 检查是否已存在
          const exists = this.availableDevices.some(device => device.id === newDevice.id);
          if (!exists) {
            this.availableDevices.push(newDevice);
            store.dispatch(addAvailableDevice(newDevice));
            
            console.log(`发现新设备: ${newDevice.name}`);
          }
        }
        
        // 模拟设备离开
        if (this.availableDevices.length > 0 && Math.random() < 0.1) { // 10%的概率设备离开
          const randomIndex = Math.floor(Math.random() * this.availableDevices.length);
          const removedDevice = this.availableDevices.splice(randomIndex, 1)[0];
          store.dispatch(removeAvailableDevice(removedDevice.id));
          
          console.log(`设备离开: ${removedDevice.name}`);
        }
      } catch (error) {
        console.error('设备发现失败:', error);
      }
    }, 5000); // 每5秒扫描一次
  }

  stopDeviceDiscovery() {
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
      this.discoveryInterval = null;
    }
    
    // 清空可用设备列表
    this.availableDevices = [];
    store.dispatch(setAvailableDevices([]));
    
    console.log('设备发现已停止');
  }

  async startSync() {
    try {
      if (!this.isServerRunning && !this.isClientConnected) {
        throw new Error('需要先启动服务器或连接到服务器');
      }
      
      console.log('开始同步数据...');
      
      // 更新Redux状态
      store.dispatch(setIsSyncing(true));
      store.dispatch(setSyncStatus('syncing'));
      store.dispatch(setSyncProgress(0));
      
      // 收集同步数据
      const syncData = await this.collectSyncData();
      
      // 模拟同步过程
      let progress = 0;
      const syncInterval = setInterval(() => {
        progress += 10;
        store.dispatch(setSyncProgress(Math.min(progress, 100)));
        
        if (progress >= 100) {
          clearInterval(syncInterval);
          
          // 同步完成
          const now = new Date().toISOString();
          store.dispatch(setSyncStatus('success'));
          store.dispatch(setLastSyncTime(now));
          store.dispatch(setIsSyncing(false));
          
          // 保存同步时间
          this.saveSyncSettings({ lastSyncTime: now });
          
          console.log('数据同步完成');
          
          // 记录日志
          store.dispatch(addLog({
            level: 'info',
            message: '数据同步完成',
            source: 'SyncService',
          }));
        }
      }, 300);
      
      return true;
    } catch (error) {
      console.error('开始同步数据失败:', error);
      
      // 更新Redux状态
      store.dispatch(setSyncStatus('error'));
      store.dispatch(setIsSyncing(false));
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始同步数据失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  async collectSyncData() {
    try {
      // 收集设置数据
      const settings = await personalizationService.exportSettings();
      
      // 收集游戏数据
      const savedGames = await gameService.loadSavedGames();
      
      return {
        settings: settings ? JSON.parse(settings) : null,
        games: savedGames,
        timestamp: new Date().toISOString(),
        deviceInfo: {
          name: Platform.OS === 'ios' ? 'iOS设备' : Platform.OS === 'android' ? 'Android设备' : '其他设备',
          platform: Platform.OS,
          version: Platform.Version,
        },
      };
    } catch (error) {
      console.error('收集同步数据失败:', error);
      return null;
    }
  }

  async applySyncData(syncData) {
    try {
      console.log('应用同步数据...');
      
      // 应用设置
      if (syncData.settings) {
        await personalizationService.importSettings(JSON.stringify(syncData.settings));
      }
      
      // 应用游戏数据
      if (syncData.games && Array.isArray(syncData.games)) {
        for (const game of syncData.games) {
          await gameService.saveGame(game);
        }
        
        // 重新加载游戏列表
        await gameService.loadSavedGames();
      }
      
      console.log('同步数据应用完成');
      
      return true;
    } catch (error) {
      console.error('应用同步数据失败:', error);
      return false;
    }
  }

  disconnectAllPeers() {
    // 断开所有对等设备连接
    this.peers.forEach(peer => {
      try {
        peer.close();
      } catch (error) {
        console.error('断开对等设备连接失败:', error);
      }
    });
    
    this.peers = [];
  }

  // 创建备份目录
  async createBackupDirectory() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.backupDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.backupDirectory, { intermediates: true });
        console.log('备份目录创建成功:', this.backupDirectory);
      }
    } catch (error) {
      console.error('创建备份目录失败:', error);
      throw error;
    }
  }

  // 创建完整的数据备份
  async createBackup() {
    try {
      console.log('开始创建数据备份...');
      
      // 更新Redux状态
      store.dispatch(setIsSyncing(true));
      store.dispatch(setSyncStatus('backing_up'));
      store.dispatch(setSyncProgress(0));
      
      // 收集所有数据
      const backupData = await this.collectAllData();
      
      // 生成备份文件名
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFileName = `backup_${timestamp}.json`;
      const backupPath = `${this.backupDirectory}${backupFileName}`;
      
      // 保存备份文件
      await FileSystem.writeAsStringAsync(backupPath, JSON.stringify(backupData, null, 2));
      
      // 清理旧备份
      await this.cleanUpOldBackups();
      
      // 更新Redux状态
      store.dispatch(setSyncStatus('success'));
      store.dispatch(setSyncProgress(100));
      store.dispatch(setIsSyncing(false));
      
      console.log('数据备份创建完成:', backupFileName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `数据备份创建完成: ${backupFileName}`,
        source: 'SyncService',
      }));
      
      return backupFileName;
    } catch (error) {
      console.error('创建数据备份失败:', error);
      
      // 更新Redux状态
      store.dispatch(setSyncStatus('error'));
      store.dispatch(setIsSyncing(false));
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `创建数据备份失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return null;
    }
  }

  // 收集所有数据
  async collectAllData() {
    try {
      console.log('开始收集所有数据...');
      
      // 收集设置数据
      const settings = await personalizationService.exportSettings();
      
      // 收集游戏数据
      const savedGames = await gameService.loadSavedGames();
      
      // 收集数据库数据
      const databaseData = await databaseService.exportData();
      
      // 收集模型数据
      const models = modelService.getModels();
      
      // 收集离线数据
      const offlineData = await offlineService.exportOfflineData();
      
      // 收集AsyncStorage数据
      const asyncStorageData = await this.exportAsyncStorage();
      
      return {
        version: '1.0',
        timestamp: new Date().toISOString(),
        deviceInfo: {
          name: Platform.OS === 'ios' ? 'iOS设备' : Platform.OS === 'android' ? 'Android设备' : '其他设备',
          platform: Platform.OS,
          version: Platform.Version,
        },
        settings: settings ? JSON.parse(settings) : null,
        games: savedGames,
        database: databaseData,
        models: models,
        offline: offlineData,
        asyncStorage: asyncStorageData,
      };
    } catch (error) {
      console.error('收集所有数据失败:', error);
      throw error;
    }
  }

  // 导出AsyncStorage数据
  async exportAsyncStorage() {
    try {
      // 获取所有键
      const keys = await AsyncStorage.getAllKeys();
      
      // 过滤掉不需要备份的键
      const relevantKeys = keys.filter(key => {
        // 排除系统键和临时键
        return !key.startsWith('@Expo') && !key.startsWith('react-native');
      });
      
      // 获取对应的值
      const values = await AsyncStorage.multiGet(relevantKeys);
      
      // 转换为对象
      const data = {};
      values.forEach(([key, value]) => {
        try {
          data[key] = JSON.parse(value);
        } catch {
          data[key] = value;
        }
      });
      
      return data;
    } catch (error) {
      console.error('导出AsyncStorage数据失败:', error);
      return {};
    }
  }

  // 列出所有备份
  async listBackups() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.backupDirectory);
      if (!dirInfo.exists) {
        return [];
      }
      
      const files = await FileSystem.readDirectoryAsync(this.backupDirectory);
      
      // 过滤出备份文件
      const backupFiles = files.filter(file => file.startsWith('backup_') && file.endsWith('.json'));
      
      // 按时间排序（最新的在前）
      backupFiles.sort((a, b) => {
        const dateA = new Date(a.replace('backup_', '').replace('.json', ''));
        const dateB = new Date(b.replace('backup_', '').replace('.json', ''));
        return dateB - dateA;
      });
      
      // 获取详细信息
      const backups = [];
      for (const file of backupFiles) {
        const filePath = `${this.backupDirectory}${file}`;
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        
        try {
          const content = await FileSystem.readAsStringAsync(filePath);
          const backupData = JSON.parse(content);
          
          backups.push({
            fileName: file,
            path: filePath,
            size: fileInfo.size,
            timestamp: backupData.timestamp,
            deviceInfo: backupData.deviceInfo,
            version: backupData.version,
          });
        } catch (error) {
          console.error(`读取备份文件失败: ${file}`, error);
        }
      }
      
      return backups;
    } catch (error) {
      console.error('列出备份失败:', error);
      return [];
    }
  }

  // 从备份恢复数据
  async restoreFromBackup(backupFilePath) {
    try {
      console.log('开始从备份恢复数据...', backupFilePath);
      
      // 更新Redux状态
      store.dispatch(setIsSyncing(true));
      store.dispatch(setSyncStatus('restoring'));
      store.dispatch(setSyncProgress(0));
      
      // 读取备份文件
      const content = await FileSystem.readAsStringAsync(backupFilePath);
      const backupData = JSON.parse(content);
      
      // 应用备份数据
      await this.applyBackupData(backupData);
      
      // 更新Redux状态
      store.dispatch(setSyncStatus('success'));
      store.dispatch(setSyncProgress(100));
      store.dispatch(setIsSyncing(false));
      
      console.log('数据恢复完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '数据恢复完成',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('从备份恢复数据失败:', error);
      
      // 更新Redux状态
      store.dispatch(setSyncStatus('error'));
      store.dispatch(setIsSyncing(false));
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `从备份恢复数据失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  // 应用备份数据
  async applyBackupData(backupData) {
    try {
      console.log('开始应用备份数据...');
      
      // 应用设置
      if (backupData.settings) {
        await personalizationService.importSettings(JSON.stringify(backupData.settings));
      }
      
      // 应用游戏数据
      if (backupData.games && Array.isArray(backupData.games)) {
        for (const game of backupData.games) {
          await gameService.saveGame(game);
        }
        
        // 重新加载游戏列表
        await gameService.loadSavedGames();
      }
      
      // 应用数据库数据
      if (backupData.database) {
        await databaseService.importData(backupData.database);
      }
      
      // 应用离线数据
      if (backupData.offline) {
        await offlineService.importOfflineData(backupData.offline);
      }
      
      // 应用AsyncStorage数据
      if (backupData.asyncStorage) {
        await this.importAsyncStorage(backupData.asyncStorage);
      }
      
      console.log('备份数据应用完成');
      
      return true;
    } catch (error) {
      console.error('应用备份数据失败:', error);
      throw error;
    }
  }

  // 导入AsyncStorage数据
  async importAsyncStorage(data) {
    try {
      // 准备批量设置数据
      const pairs = [];
      for (const [key, value] of Object.entries(data)) {
        pairs.push([key, JSON.stringify(value)]);
      }
      
      // 批量设置
      if (pairs.length > 0) {
        await AsyncStorage.multiSet(pairs);
      }
      
      console.log('AsyncStorage数据导入完成');
    } catch (error) {
      console.error('导入AsyncStorage数据失败:', error);
    }
  }

  // 导出备份文件
  async exportBackup(backupFilePath) {
    try {
      console.log('开始导出备份文件...', backupFilePath);
      
      // 检查是否可以分享
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        throw new Error('当前设备不支持文件分享');
      }
      
      // 分享文件
      await Sharing.shareAsync(backupFilePath, {
        mimeType: 'application/json',
        dialogTitle: '导出备份文件',
      });
      
      console.log('备份文件导出完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '备份文件导出完成',
        source: 'SyncService',
      }));
      
      return true;
    } catch (error) {
      console.error('导出备份文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导出备份文件失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  // 导入备份文件
  async importBackup() {
    try {
      console.log('开始导入备份文件...');
      
      // 打开文件选择器
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        console.log('导入备份文件取消');
        return false;
      }
      
      const file = result.assets[0];
      console.log('选择的备份文件:', file.name, file.uri);
      
      // 验证文件是否为有效的备份文件
      try {
        const content = await FileSystem.readAsStringAsync(file.uri);
        const backupData = JSON.parse(content);
        
        if (!backupData.version || !backupData.timestamp) {
          throw new Error('无效的备份文件格式');
        }
      } catch (error) {
        throw new Error('无效的备份文件');
      }
      
      // 从备份恢复数据
      const success = await this.restoreFromBackup(file.uri);
      
      if (success) {
        console.log('备份文件导入完成');
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `备份文件导入完成: ${file.name}`,
          source: 'SyncService',
        }));
      }
      
      return success;
    } catch (error) {
      console.error('导入备份文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导入备份文件失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  // 删除备份文件
  async deleteBackup(backupFileName) {
    try {
      const backupPath = `${this.backupDirectory}${backupFileName}`;
      const fileInfo = await FileSystem.getInfoAsync(backupPath);
      
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(backupPath);
        console.log('备份文件删除完成:', backupFileName);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `备份文件删除完成: ${backupFileName}`,
          source: 'SyncService',
        }));
        
        return true;
      } else {
        console.warn('备份文件不存在:', backupFileName);
        return false;
      }
    } catch (error) {
      console.error('删除备份文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `删除备份文件失败: ${error.message}`,
        source: 'SyncService',
      }));
      
      return false;
    }
  }

  // 清理旧备份
  async cleanUpOldBackups() {
    try {
      const backups = await this.listBackups();
      
      if (backups.length > this.maxBackupCount) {
        // 按时间排序（最旧的在前）
        const sortedBackups = [...backups].sort((a, b) => {
          const dateA = new Date(a.timestamp);
          const dateB = new Date(b.timestamp);
          return dateA - dateB;
        });
        
        // 删除多余的旧备份
        const backupsToDelete = sortedBackups.slice(0, backups.length - this.maxBackupCount);
        
        for (const backup of backupsToDelete) {
          await this.deleteBackup(backup.fileName);
        }
        
        console.log(`清理了 ${backupsToDelete.length} 个旧备份`);
      }
    } catch (error) {
      console.error('清理旧备份失败:', error);
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止服务器
      await this.stopServer();
      
      // 断开客户端连接
      await this.disconnectFromServer();
      
      console.log('跨设备同步服务资源已清理');
    } catch (error) {
      console.error('清理跨设备同步服务资源失败:', error);
    }
  }
}
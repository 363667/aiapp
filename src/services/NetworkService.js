import * as Network from 'expo-network';
import { Platform } from 'react-native';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

const OFFLINE_STORAGE_KEY = '@NetworkService:offlineData';
const ASSETS_STORAGE_KEY = '@NetworkService:assets';
const NETWORK_STATUS_KEY = '@NetworkService:status';
const REQUEST_CACHE_KEY = '@NetworkService:requestCache';
const REQUEST_QUEUE_KEY = '@NetworkService:requestQueue';

// 请求默认配置
const DEFAULT_REQUEST_OPTIONS = {
  timeout: 10000, // 10秒超时
  retries: 3, // 默认重试3次
  retryDelay: 1000, // 重试延迟1秒
  cacheExpiry: 60 * 1000, // 缓存过期时间1分钟
  priority: 'normal', // 请求优先级: low, normal, high
};

export class NetworkService {
  constructor() {
    this.isOnline = true;
    this.lastOnlineCheck = null;
    this.offlineQueue = [];
    this.assets = [];
    this.assetDownloads = {};
    this.requestCache = {};
    this.requestQueue = [];
    this.activeRequests = new Map();
    this.requestIdCounter = 0;
  }

  async initialize() {
    try {
      console.log('初始化网络服务...');
      
      // 加载网络状态
      await this.loadNetworkStatus();
      
      // 加载离线数据
      await this.loadOfflineData();
      
      // 加载资产信息
      await this.loadAssets();
      
      // 加载请求缓存
      await this.loadRequestCache();
      
      // 加载请求队列
      await this.loadRequestQueue();
      
      // 检查网络状态
      await this.checkNetworkStatus();
      
      // 启动请求队列处理
      this.processRequestQueue();
      
      console.log('网络服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '网络服务初始化完成',
        source: 'NetworkService',
      }));
      
      return true;
    } catch (error) {
      console.error('网络服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `网络服务初始化失败: ${error.message}`,
        source: 'NetworkService',
      }));
      
      return false;
    }
  }

  // 检查网络状态
  async checkNetworkStatus() {
    try {
      const networkState = await Network.getNetworkStateAsync();
      this.isOnline = networkState.isConnected;
      this.lastOnlineCheck = new Date().toISOString();
      
      // 保存网络状态
      await this.saveNetworkStatus();
      
      // 记录网络状态变化
      store.dispatch(addLog({
        level: 'info',
        message: `网络状态: ${this.isOnline ? '在线' : '离线'}`,
        source: 'NetworkService',
      }));
      
      // 如果从离线变为在线，处理离线队列
      if (this.isOnline && this.offlineQueue.length > 0) {
        await this.processOfflineQueue();
      }
      
      return this.isOnline;
    } catch (error) {
      console.error('检查网络状态失败:', error);
      return false;
    }
  }

  // 获取当前网络状态
  async getNetworkStatus() {
    try {
      // 如果上次检查超过30秒，重新检查
      if (!this.lastOnlineCheck || 
          (new Date().getTime() - new Date(this.lastOnlineCheck).getTime()) > 30000) {
        await this.checkNetworkStatus();
      }
      
      return {
        isOnline: this.isOnline,
        lastOnlineCheck: this.lastOnlineCheck,
      };
    } catch (error) {
      console.error('获取网络状态失败:', error);
      return {
        isOnline: false,
        lastOnlineCheck: null,
      };
    }
  }

  // 加载网络状态
  async loadNetworkStatus() {
    try {
      const statusData = await AsyncStorage.getItem(NETWORK_STATUS_KEY);
      if (statusData) {
        const status = JSON.parse(statusData);
        this.isOnline = status.isOnline;
        this.lastOnlineCheck = status.lastOnlineCheck;
      }
    } catch (error) {
      console.error('加载网络状态失败:', error);
    }
  }

  // 保存网络状态
  async saveNetworkStatus() {
    try {
      const status = {
        isOnline: this.isOnline,
        lastOnlineCheck: this.lastOnlineCheck,
      };
      await AsyncStorage.setItem(NETWORK_STATUS_KEY, JSON.stringify(status));
    } catch (error) {
      console.error('保存网络状态失败:', error);
    }
  }

  // 加载离线数据
  async loadOfflineData() {
    try {
      const offlineData = await AsyncStorage.getItem(OFFLINE_STORAGE_KEY);
      if (offlineData) {
        this.offlineQueue = JSON.parse(offlineData);
        console.log(`加载了 ${this.offlineQueue.length} 条离线数据`);
      }
    } catch (error) {
      console.error('加载离线数据失败:', error);
    }
  }

  // 保存离线数据
  async saveOfflineData() {
    try {
      await AsyncStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(this.offlineQueue));
      console.log(`保存了 ${this.offlineQueue.length} 条离线数据`);
    } catch (error) {
      console.error('保存离线数据失败:', error);
    }
  }

  // 加载资产信息
  async loadAssets() {
    try {
      const assetsData = await AsyncStorage.getItem(ASSETS_STORAGE_KEY);
      if (assetsData) {
        this.assets = JSON.parse(assetsData);
        console.log(`加载了 ${this.assets.length} 个资产信息`);
      }
    } catch (error) {
      console.error('加载资产信息失败:', error);
    }
  }

  // 保存资产信息
  async saveAssets() {
    try {
      await AsyncStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(this.assets));
      console.log(`保存了 ${this.assets.length} 个资产信息`);
    } catch (error) {
      console.error('保存资产信息失败:', error);
    }
  }

  // 添加到离线队列
  async addToOfflineQueue(item) {
    try {
      this.offlineQueue.push({
        ...item,
        timestamp: new Date().toISOString(),
        id: Date.now().toString(),
      });
      
      // 限制队列长度
      if (this.offlineQueue.length > 100) {
        this.offlineQueue = this.offlineQueue.slice(-100);
      }
      
      // 保存离线队列
      await this.saveOfflineData();
      
      return true;
    } catch (error) {
      console.error('添加到离线队列失败:', error);
      return false;
    }
  }

  // 处理离线队列
  async processOfflineQueue() {
    try {
      console.log('处理离线队列，共', this.offlineQueue.length, '条数据');
      
      const successfulItems = [];
      const failedItems = [];
      
      for (const item of this.offlineQueue) {
        try {
          // 根据项目类型处理
          switch (item.type) {
            case 'apiCall':
              // 重新执行API调用
              await this.retryApiCall(item);
              successfulItems.push(item.id);
              break;
            case 'dataSync':
              // 重新执行数据同步
              await this.retryDataSync(item);
              successfulItems.push(item.id);
              break;
            default:
              console.warn('未知的离线队列项目类型:', item.type);
              failedItems.push(item.id);
              break;
          }
        } catch (error) {
          console.error('处理离线队列项目失败:', error);
          failedItems.push(item.id);
        }
      }
      
      // 从队列中移除成功处理的项目
      this.offlineQueue = this.offlineQueue.filter(item => 
        !successfulItems.includes(item.id)
      );
      
      // 保存更新后的队列
      await this.saveOfflineData();
      
      console.log('离线队列处理完成，成功', successfulItems.length, '条，失败', failedItems.length, '条');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `离线队列处理完成，成功 ${successfulItems.length} 条，失败 ${failedItems.length} 条`,
        source: 'NetworkService',
      }));
      
      return {
        successful: successfulItems.length,
        failed: failedItems.length,
      };
    } catch (error) {
      console.error('处理离线队列失败:', error);
      return {
        successful: 0,
        failed: this.offlineQueue.length,
      };
    }
  }

  // 重新执行API调用
  async retryApiCall(item) {
    try {
      console.log('重新执行API调用:', item.url);
      // 这里需要根据实际的API调用逻辑实现
      // 例如使用fetch或axios重新执行请求
      return true;
    } catch (error) {
      console.error('重新执行API调用失败:', error);
      throw error;
    }
  }

  // 重新执行数据同步
  async retryDataSync(item) {
    try {
      console.log('重新执行数据同步:', item.syncType);
      // 这里需要根据实际的数据同步逻辑实现
      return true;
    } catch (error) {
      console.error('重新执行数据同步失败:', error);
      throw error;
    }
  }

  // 下载资产文件
  async downloadAsset(assetUrl, assetName) {
    try {
      // 检查网络状态
      const networkStatus = await this.getNetworkStatus();
      if (!networkStatus.isOnline) {
        throw new Error('当前处于离线状态，无法下载资产');
      }
      
      // 检查资产是否已存在
      const existingAsset = this.assets.find(a => a.url === assetUrl);
      if (existingAsset && existingAsset.localUri) {
        // 检查本地文件是否存在
        const fileInfo = await FileSystem.getInfoAsync(existingAsset.localUri);
        if (fileInfo.exists) {
          console.log('资产已存在:', assetName);
          return existingAsset.localUri;
        }
      }
      
      // 创建下载目录
      const downloadsDirectory = `${FileSystem.documentDirectory}assets/`;
      const dirInfo = await FileSystem.getInfoAsync(downloadsDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(downloadsDirectory, { intermediates: true });
      }
      
      // 生成本地文件路径
      const fileExtension = assetUrl.split('.').pop();
      const localUri = `${downloadsDirectory}${assetName}.${fileExtension}`;
      
      // 开始下载
      console.log('开始下载资产:', assetUrl);
      
      this.assetDownloads[assetUrl] = {
        status: 'downloading',
        progress: 0,
        startTime: new Date().toISOString(),
      };
      
      const downloadResult = await FileSystem.downloadAsync(
        assetUrl,
        localUri,
        {
          progress: (downloadProgress) => {
            const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
            this.assetDownloads[assetUrl].progress = progress;
            console.log(`下载进度: ${(progress * 100).toFixed(1)}%`);
          },
        }
      );
      
      // 更新下载状态
      this.assetDownloads[assetUrl] = {
        status: 'completed',
        progress: 1,
        endTime: new Date().toISOString(),
        localUri: downloadResult.uri,
      };
      
      // 保存资产信息
      const assetInfo = {
        url: assetUrl,
        name: assetName,
        localUri: downloadResult.uri,
        downloadedAt: new Date().toISOString(),
        size: downloadResult.totalBytesWritten,
      };
      
      // 更新资产列表
      const assetIndex = this.assets.findIndex(a => a.url === assetUrl);
      if (assetIndex !== -1) {
        this.assets[assetIndex] = assetInfo;
      } else {
        this.assets.push(assetInfo);
      }
      
      // 保存资产信息
      await this.saveAssets();
      
      console.log('资产下载完成:', assetName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `资产下载完成: ${assetName}`,
        source: 'NetworkService',
      }));
      
      return downloadResult.uri;
    } catch (error) {
      console.error('下载资产失败:', error);
      
      // 更新下载状态
      if (this.assetDownloads[assetUrl]) {
        this.assetDownloads[assetUrl] = {
          status: 'failed',
          error: error.message,
          endTime: new Date().toISOString(),
        };
      }
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `资产下载失败: ${assetName} - ${error.message}`,
        source: 'NetworkService',
      }));
      
      throw error;
    }
  }

  // 下载所有资产
  async downloadAllAssets(assets) {
    try {
      console.log('开始下载所有资产，共', assets.length, '个');
      
      const downloadResults = [];
      
      for (const asset of assets) {
        try {
          const localUri = await this.downloadAsset(asset.url, asset.name);
          downloadResults.push({
            ...asset,
            localUri,
            success: true,
          });
        } catch (error) {
          downloadResults.push({
            ...asset,
            error: error.message,
            success: false,
          });
        }
      }
      
      console.log('所有资产下载完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `所有资产下载完成，成功 ${downloadResults.filter(r => r.success).length} 个，失败 ${downloadResults.filter(r => !r.success).length} 个`,
        source: 'NetworkService',
      }));
      
      return downloadResults;
    } catch (error) {
      console.error('下载所有资产失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `下载所有资产失败: ${error.message}`,
        source: 'NetworkService',
      }));
      
      throw error;
    }
  }

  // 获取资产本地路径
  async getAssetLocalPath(assetUrl) {
    try {
      // 查找资产
      const asset = this.assets.find(a => a.url === assetUrl);
      if (!asset || !asset.localUri) {
        return null;
      }
      
      // 检查本地文件是否存在
      const fileInfo = await FileSystem.getInfoAsync(asset.localUri);
      if (!fileInfo.exists) {
        return null;
      }
      
      return asset.localUri;
    } catch (error) {
      console.error('获取资产本地路径失败:', error);
      return null;
    }
  }

  // 检查资产是否已下载
  async isAssetDownloaded(assetUrl) {
    try {
      const localPath = await this.getAssetLocalPath(assetUrl);
      return !!localPath;
    } catch (error) {
      console.error('检查资产是否已下载失败:', error);
      return false;
    }
  }

  // 获取所有资产信息
  getAssets() {
    return this.assets;
  }

  // 获取下载状态
  getDownloadStatus(assetUrl) {
    return this.assetDownloads[assetUrl] || null;
  }

  // 清理资产
  async cleanupAssets() {
    try {
      console.log('清理资产...');
      
      // 检查资产文件是否存在
      for (const asset of this.assets) {
        if (asset.localUri) {
          const fileInfo = await FileSystem.getInfoAsync(asset.localUri);
          if (!fileInfo.exists) {
            // 从资产列表中移除不存在的文件
            this.assets = this.assets.filter(a => a.url !== asset.url);
          }
        }
      }
      
      // 保存更新后的资产列表
      await this.saveAssets();
      
      console.log('资产清理完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '资产清理完成',
        source: 'NetworkService',
      }));
      
      return true;
    } catch (error) {
      console.error('清理资产失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清理资产失败: ${error.message}`,
        source: 'NetworkService',
      }));
      
      return false;
    }
  }

  // 加载请求缓存
  async loadRequestCache() {
    try {
      const cacheData = await AsyncStorage.getItem(REQUEST_CACHE_KEY);
      if (cacheData) {
        this.requestCache = JSON.parse(cacheData);
        // 清理过期缓存
        this.cleanupExpiredCache();
        console.log('加载了请求缓存');
      }
    } catch (error) {
      console.error('加载请求缓存失败:', error);
    }
  }

  // 保存请求缓存
  async saveRequestCache() {
    try {
      await AsyncStorage.setItem(REQUEST_CACHE_KEY, JSON.stringify(this.requestCache));
    } catch (error) {
      console.error('保存请求缓存失败:', error);
    }
  }

  // 加载请求队列
  async loadRequestQueue() {
    try {
      const queueData = await AsyncStorage.getItem(REQUEST_QUEUE_KEY);
      if (queueData) {
        this.requestQueue = JSON.parse(queueData);
        console.log('加载了请求队列，共', this.requestQueue.length, '个请求');
      }
    } catch (error) {
      console.error('加载请求队列失败:', error);
    }
  }

  // 保存请求队列
  async saveRequestQueue() {
    try {
      await AsyncStorage.setItem(REQUEST_QUEUE_KEY, JSON.stringify(this.requestQueue));
    } catch (error) {
      console.error('保存请求队列失败:', error);
    }
  }

  // 清理过期缓存
  cleanupExpiredCache() {
    const now = Date.now();
    for (const key in this.requestCache) {
      const cacheItem = this.requestCache[key];
      if (now - cacheItem.timestamp > cacheItem.expiry) {
        delete this.requestCache[key];
      }
    }
  }

  // 生成请求缓存键
  generateCacheKey(url, options = {}) {
    const { method = 'GET', params = {}, body } = options;
    const keyParts = [method, url];
    
    // 添加参数
    if (params && Object.keys(params).length > 0) {
      const sortedParams = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&');
      keyParts.push(sortedParams);
    }
    
    // 添加请求体（如果有）
    if (body) {
      keyParts.push(JSON.stringify(body));
    }
    
    return keyParts.join('|');
  }

  // 发送请求（带缓存、重试、超时处理）
  async request(url, options = {}) {
    try {
      const requestOptions = { ...DEFAULT_REQUEST_OPTIONS, ...options };
      const cacheKey = this.generateCacheKey(url, requestOptions);
      
      // 检查缓存
      if (requestOptions.method === 'GET' && this.requestCache[cacheKey]) {
        const cacheItem = this.requestCache[cacheKey];
        if (Date.now() - cacheItem.timestamp < cacheItem.expiry) {
          console.log('使用缓存响应:', url);
          return cacheItem.data;
        } else {
          // 缓存过期，删除
          delete this.requestCache[cacheKey];
          await this.saveRequestCache();
        }
      }
      
      // 检查网络状态
      const networkStatus = await this.getNetworkStatus();
      if (!networkStatus.isOnline) {
        // 离线状态，添加到队列
        return this.queueRequest(url, requestOptions);
      }
      
      // 在线状态，直接发送请求
      const result = await this.sendRequestWithTimeout(url, requestOptions);
      
      // 缓存GET请求
      if (requestOptions.method === 'GET') {
        this.requestCache[cacheKey] = {
          data: result,
          timestamp: Date.now(),
          expiry: requestOptions.cacheExpiry,
        };
        await this.saveRequestCache();
      }
      
      return result;
    } catch (error) {
      console.error('发送请求失败:', error);
      throw error;
    }
  }

  // 带超时的请求发送
  async sendRequestWithTimeout(url, options) {
    const { timeout, retries, retryDelay } = options;
    
    let lastError;
    
    for (let i = 0; i < retries; i++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        const fetchOptions = {
          ...options,
          signal: controller.signal,
        };
        
        const response = await fetch(url, fetchOptions);
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data;
      } catch (error) {
        lastError = error;
        clearTimeout(timeoutId);
        
        // 如果是最后一次重试，抛出错误
        if (i === retries - 1) {
          throw error;
        }
        
        // 重试延迟
        await new Promise(resolve => setTimeout(resolve, retryDelay * (i + 1)));
      }
    }
    
    throw lastError;
  }

  // 队列请求
  async queueRequest(url, options) {
    const requestId = ++this.requestIdCounter;
    const requestItem = {
      id: requestId.toString(),
      url,
      options,
      timestamp: Date.now(),
      priority: options.priority,
    };
    
    // 添加到队列
    this.requestQueue.push(requestItem);
    
    // 按优先级排序
    this.requestQueue.sort((a, b) => {
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
    
    await this.saveRequestQueue();
    
    // 返回一个Promise，当请求处理完成时resolve
    return new Promise((resolve, reject) => {
      this.activeRequests.set(requestId.toString(), { resolve, reject });
    });
  }

  // 处理请求队列
  async processRequestQueue() {
    try {
      // 检查网络状态
      const networkStatus = await this.getNetworkStatus();
      if (!networkStatus.isOnline) {
        return;
      }
      
      console.log('处理请求队列，共', this.requestQueue.length, '个请求');
      
      const processedRequests = [];
      
      for (const requestItem of this.requestQueue) {
        try {
          const result = await this.sendRequestWithTimeout(requestItem.url, requestItem.options);
          
          // 缓存GET请求
          if (requestItem.options.method === 'GET') {
            const cacheKey = this.generateCacheKey(requestItem.url, requestItem.options);
            this.requestCache[cacheKey] = {
              data: result,
              timestamp: Date.now(),
              expiry: requestItem.options.cacheExpiry,
            };
          }
          
          // 解析并resolve请求
          const requestInfo = this.activeRequests.get(requestItem.id);
          if (requestInfo) {
            requestInfo.resolve(result);
            this.activeRequests.delete(requestItem.id);
          }
          
          processedRequests.push(requestItem.id);
        } catch (error) {
          console.error('处理队列请求失败:', error);
          
          // 解析并reject请求
          const requestInfo = this.activeRequests.get(requestItem.id);
          if (requestInfo) {
            requestInfo.reject(error);
            this.activeRequests.delete(requestItem.id);
          }
        }
      }
      
      // 从队列中移除已处理的请求
      this.requestQueue = this.requestQueue.filter(item => 
        !processedRequests.includes(item.id)
      );
      
      // 保存队列和缓存
      await this.saveRequestQueue();
      await this.saveRequestCache();
      
      console.log('请求队列处理完成，处理了', processedRequests.length, '个请求');
    } catch (error) {
      console.error('处理请求队列失败:', error);
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('清理网络服务资源...');
      
      // 清理过期缓存
      this.cleanupExpiredCache();
      await this.saveRequestCache();
      
      // 清理空队列
      if (this.requestQueue.length === 0) {
        await AsyncStorage.removeItem(REQUEST_QUEUE_KEY);
      }
      
      console.log('网络服务资源已清理');
    } catch (error) {
      console.error('清理网络服务资源失败:', error);
    }
  }
}

// 导出单例
export const networkService = new NetworkService();

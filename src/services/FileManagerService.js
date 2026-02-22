import { Platform, Alert, Dimensions } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export class FileManagerService {
  constructor() {
    this.isInitialized = false;
    this.settings = {
      enabled: true,
      maxFileSize: 100 * 1024 * 1024, // 100MB
      allowedExtensions: ['jpg', 'jpeg', 'png', 'gif', 'mp4', 'mov', 'avi', 'mp3', 'wav', 'pdf', 'doc', 'docx', 'txt'],
      scanInterval: 3600000, // 1小时
      autoCleanup: false,
      cleanupThreshold: 500 * 1024 * 1024, // 500MB
    };
    this.fileCache = {};
    this.performanceStats = {
      filesScanned: 0,
      filesDeleted: 0,
      fileOperations: 0,
      errorCount: 0,
    };
  }

  async initialize() {
    try {
      console.log('初始化文件管理服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 请求权限
      await this.requestPermissions();
      
      this.isInitialized = true;
      console.log('文件管理服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '文件管理服务初始化完成',
        source: 'FileManagerService',
      }));
      
      return true;
    } catch (error) {
      console.error('文件管理服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `文件管理服务初始化失败: ${error.message}`,
        source: 'FileManagerService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('fileManagerSettings');
      
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载文件管理设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('fileManagerSettings', JSON.stringify(this.settings));
      
      console.log('文件管理设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存文件管理设置失败:', error);
      return false;
    }
  }

  async requestPermissions() {
    try {
      // 请求媒体库权限
      const { status: mediaStatus } = await MediaLibrary.requestPermissionsAsync();
      if (mediaStatus !== 'granted') {
        console.warn('未获得媒体库权限');
      }
      
      return true;
    } catch (error) {
      console.error('请求权限失败:', error);
      return false;
    }
  }

  // 扫描文件系统
  async scanFiles() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      console.log('开始扫描文件系统...');
      
      const files = [];
      
      // 扫描媒体库
      if (Platform.OS !== 'web') {
        const mediaLibraryResult = await this.scanMediaLibrary();
        files.push(...mediaLibraryResult);
      }
      
      // 扫描应用目录
      const appDirectoryResult = await this.scanAppDirectory();
      files.push(...appDirectoryResult);
      
      this.fileCache = {
        files: files,
        lastScanned: new Date().toISOString(),
      };
      
      this.performanceStats.filesScanned += files.length;
      
      console.log(`文件扫描完成，找到 ${files.length} 个文件`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件扫描完成，找到 ${files.length} 个文件`,
        source: 'FileManagerService',
      }));
      
      return files;
    } catch (error) {
      console.error('扫描文件系统失败:', error);
      this.performanceStats.errorCount++;
      return [];
    }
  }

  // 扫描媒体库
  async scanMediaLibrary() {
    try {
      if (Platform.OS === 'web') {
        return [];
      }
      
      const assets = [];
      let hasNextPage = true;
      let endCursor = null;
      
      while (hasNextPage) {
        const result = await MediaLibrary.getAssetsAsync({
          first: 100,
          after: endCursor,
          mediaType: MediaLibrary.MediaType.all,
        });
        
        assets.push(...result.assets);
        hasNextPage = result.hasNextPage;
        endCursor = result.endCursor;
      }
      
      return assets.map(asset => ({
        id: asset.id,
        uri: asset.uri,
        filename: asset.filename,
        type: asset.mediaType,
        size: asset.fileSize || 0,
        creationTime: asset.creationTime,
        modificationTime: asset.modificationTime,
        duration: asset.duration,
        width: asset.width,
        height: asset.height,
        isFavorite: asset.isFavorite,
      }));
    } catch (error) {
      console.error('扫描媒体库失败:', error);
      return [];
    }
  }

  // 扫描应用目录
  async scanAppDirectory() {
    try {
      const appFiles = [];
      
      // 扫描缓存目录
      const cacheDirectory = FileSystem.cacheDirectory;
      if (cacheDirectory) {
        const cacheFiles = await this.scanDirectory(cacheDirectory);
        appFiles.push(...cacheFiles);
      }
      
      // 扫描文档目录
      const documentDirectory = FileSystem.documentDirectory;
      if (documentDirectory) {
        const documentFiles = await this.scanDirectory(documentDirectory);
        appFiles.push(...documentFiles);
      }
      
      return appFiles;
    } catch (error) {
      console.error('扫描应用目录失败:', error);
      return [];
    }
  }

  // 扫描指定目录
  async scanDirectory(directory) {
    try {
      const files = [];
      const result = await FileSystem.readDirectoryAsync(directory);
      
      for (const item of result) {
        const itemPath = `${directory}${item}`;
        const fileInfo = await FileSystem.getInfoAsync(itemPath);
        
        if (fileInfo.exists) {
          if (fileInfo.isDirectory) {
            // 递归扫描子目录
            const subFiles = await this.scanDirectory(`${itemPath}/`);
            files.push(...subFiles);
          } else {
            // 检查文件扩展名
            const extension = item.split('.').pop()?.toLowerCase();
            if (this.settings.allowedExtensions.includes(extension)) {
              files.push({
                id: itemPath,
                uri: itemPath,
                filename: item,
                type: this.getFileType(extension),
                size: fileInfo.size || 0,
                path: itemPath,
              });
            }
          }
        }
      }
      
      return files;
    } catch (error) {
      console.error('扫描目录失败:', error);
      return [];
    }
  }

  // 获取文件类型
  getFileType(extension) {
    const fileTypes = {
      'jpg': 'image',
      'jpeg': 'image',
      'png': 'image',
      'gif': 'image',
      'mp4': 'video',
      'mov': 'video',
      'avi': 'video',
      'mp3': 'audio',
      'wav': 'audio',
      'pdf': 'document',
      'doc': 'document',
      'docx': 'document',
      'txt': 'document',
    };
    
    return fileTypes[extension] || 'other';
  }

  // 获取文件列表
  async getFiles(type = 'all') {
    try {
      if (!this.fileCache.files || (new Date() - new Date(this.fileCache.lastScanned)) > this.settings.scanInterval) {
        await this.scanFiles();
      }
      
      if (type === 'all') {
        return this.fileCache.files || [];
      } else {
        return (this.fileCache.files || []).filter(file => file.type === type);
      }
    } catch (error) {
      console.error('获取文件列表失败:', error);
      return [];
    }
  }

  // 删除文件
  async deleteFile(filePath) {
    try {
      console.log(`删除文件: ${filePath}`);
      
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      
      if (!fileInfo.exists) {
        console.warn('文件不存在');
        return false;
      }
      
      await FileSystem.deleteAsync(filePath, { idempotent: true });
      
      // 从缓存中移除
      if (this.fileCache.files) {
        this.fileCache.files = this.fileCache.files.filter(file => file.uri !== filePath);
      }
      
      this.performanceStats.filesDeleted++;
      this.performanceStats.fileOperations++;
      
      console.log('文件删除成功');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件删除成功: ${filePath}`,
        source: 'FileManagerService',
      }));
      
      return true;
    } catch (error) {
      console.error('删除文件失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 批量删除文件
  async deleteFiles(filePaths) {
    try {
      const results = [];
      
      for (const filePath of filePaths) {
        const result = await this.deleteFile(filePath);
        results.push({ filePath, success: result });
      }
      
      return results;
    } catch (error) {
      console.error('批量删除文件失败:', error);
      return [];
    }
  }

  // 获取文件详情
  async getFileDetails(filePath) {
    try {
      const fileInfo = await FileSystem.getInfoAsync(filePath);
      
      if (!fileInfo.exists) {
        return null;
      }
      
      const extension = filePath.split('.').pop()?.toLowerCase();
      
      return {
        ...fileInfo,
        type: this.getFileType(extension),
        extension: extension,
      };
    } catch (error) {
      console.error('获取文件详情失败:', error);
      return null;
    }
  }

  // 搜索文件
  async searchFiles(query) {
    try {
      if (!this.fileCache.files) {
        await this.scanFiles();
      }
      
      const results = (this.fileCache.files || []).filter(file => {
        const filename = file.filename || file.uri.split('/').pop();
        return filename.toLowerCase().includes(query.toLowerCase());
      });
      
      return results;
    } catch (error) {
      console.error('搜索文件失败:', error);
      return [];
    }
  }

  // 获取文件系统使用情况
  async getStorageUsage() {
    try {
      if (Platform.OS === 'web') {
        return {
          total: 0,
          used: 0,
          free: 0,
        };
      }
      
      // 这里只是一个模拟，实际应用中需要使用原生模块获取存储使用情况
      return {
        total: 1024 * 1024 * 1024 * 64, // 64GB
        used: 1024 * 1024 * 1024 * 20, // 20GB
        free: 1024 * 1024 * 1024 * 44, // 44GB
      };
    } catch (error) {
      console.error('获取存储使用情况失败:', error);
      return {
        total: 0,
        used: 0,
        free: 0,
      };
    }
  }

  // 清理缓存
  async cleanupCache() {
    try {
      const cacheDirectory = FileSystem.cacheDirectory;
      if (cacheDirectory) {
        await FileSystem.deleteAsync(cacheDirectory, { idempotent: true });
        await FileSystem.makeDirectoryAsync(cacheDirectory, { intermediates: true });
      }
      
      console.log('缓存清理成功');
      return true;
    } catch (error) {
      console.error('清理缓存失败:', error);
      return false;
    }
  }

  // 获取服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        settings: this.settings,
        cacheSize: this.fileCache.files?.length || 0,
        lastScanned: this.fileCache.lastScanned,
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
      console.log('文件管理服务资源已清理');
    } catch (error) {
      console.error('清理文件管理服务资源失败:', error);
    }
  }
}

// 导出单例
export const fileManagerService = new FileManagerService();

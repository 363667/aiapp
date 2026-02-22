import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

const FILES_STORAGE_KEY = '@FileService:files';
const FILES_DIRECTORY = `${FileSystem.documentDirectory}files/`;

export class FileService {
  constructor() {
    this.files = [];
  }

  async initialize() {
    try {
      console.log('初始化文件服务...');
      
      // 创建文件目录
      await this.createFilesDirectory();
      
      // 加载文件列表
      await this.loadFiles();
      
      this.isInitialized = true;
      console.log('文件服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '文件服务初始化完成',
        source: 'FileService',
      }));
      
      return true;
    } catch (error) {
      console.error('文件服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `文件服务初始化失败: ${error.message}`,
        source: 'FileService',
      }));
      
      return false;
    }
  }

  // 创建文件目录
  async createFilesDirectory() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(FILES_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(FILES_DIRECTORY, { intermediates: true });
        console.log('文件目录创建成功:', FILES_DIRECTORY);
      }
    } catch (error) {
      console.error('创建文件目录失败:', error);
      throw error;
    }
  }

  // 加载文件列表
  async loadFiles() {
    try {
      const filesData = await AsyncStorage.getItem(FILES_STORAGE_KEY);
      if (filesData) {
        this.files = JSON.parse(filesData);
        // 验证文件是否存在
        await this.validateFiles();
      }
      console.log('文件列表加载完成，共', this.files.length, '个文件');
    } catch (error) {
      console.error('加载文件列表失败:', error);
      this.files = [];
    }
  }

  // 保存文件列表
  async saveFiles() {
    try {
      await AsyncStorage.setItem(FILES_STORAGE_KEY, JSON.stringify(this.files));
      console.log('文件列表保存完成');
    } catch (error) {
      console.error('保存文件列表失败:', error);
    }
  }

  // 验证文件是否存在
  async validateFiles() {
    try {
      const validFiles = [];
      
      for (const file of this.files) {
        if (file.localPath) {
          const fileInfo = await FileSystem.getInfoAsync(file.localPath);
          if (fileInfo.exists) {
            validFiles.push(file);
          } else {
            console.warn('文件不存在:', file.localPath);
            // 记录日志
            store.dispatch(addLog({
              level: 'warn',
              message: `文件不存在: ${file.name}`,
              source: 'FileService',
            }));
          }
        } else {
          validFiles.push(file);
        }
      }
      
      this.files = validFiles;
      await this.saveFiles();
      console.log('文件验证完成，有效文件数量:', this.files.length);
    } catch (error) {
      console.error('验证文件失败:', error);
    }
  }

  // 选择文件
  async pickFile() {
    try {
      console.log('开始选择文件...');
      
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        console.log('选择文件取消');
        return null;
      }
      
      const file = result.assets[0];
      console.log('选择的文件:', file.name, file.uri);
      
      // 复制文件到应用目录
      const localPath = await this.copyFileToAppDirectory(file);
      
      // 创建文件对象
      const fileObject = {
        id: Date.now().toString(),
        name: file.name,
        type: file.mimeType || 'application/octet-stream',
        size: file.size,
        localPath,
        pickedAt: new Date().toISOString(),
      };
      
      // 添加到文件列表
      this.files.push(fileObject);
      await this.saveFiles();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件选择完成: ${file.name}`,
        source: 'FileService',
      }));
      
      return fileObject;
    } catch (error) {
      console.error('选择文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `选择文件失败: ${error.message}`,
        source: 'FileService',
      }));
      
      throw error;
    }
  }

  // 复制文件到应用目录
  async copyFileToAppDirectory(file) {
    try {
      const fileName = `${Date.now()}_${file.name}`;
      const localPath = `${FILES_DIRECTORY}${fileName}`;
      
      await FileSystem.copyAsync({
        from: file.uri,
        to: localPath,
      });
      
      return localPath;
    } catch (error) {
      console.error('复制文件到应用目录失败:', error);
      throw error;
    }
  }

  // 压缩文件
  async compressFile(fileId) {
    try {
      console.log('开始压缩文件:', fileId);
      
      // 查找文件
      const file = this.files.find(f => f.id === fileId);
      if (!file || !file.localPath) {
        throw new Error('文件不存在');
      }
      
      // 生成压缩文件名
      const fileName = file.name.replace(/\.[^/.]+$/, '');
      const compressedFileName = `${fileName}.zip`;
      const compressedPath = `${FILES_DIRECTORY}${compressedFileName}`;
      
      // 这里使用模拟的压缩过程，实际项目中需要使用真实的压缩库
      // 例如，在React Native中可以使用react-native-zip-archive等库
      
      // 模拟压缩过程
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 复制原文件为压缩文件（模拟）
      await FileSystem.copyAsync({
        from: file.localPath,
        to: compressedPath,
      });
      
      // 创建压缩文件对象
      const compressedFile = {
        id: Date.now().toString(),
        name: compressedFileName,
        type: 'application/zip',
        size: file.size * 0.8, // 模拟压缩后的大小
        localPath: compressedPath,
        compressedAt: new Date().toISOString(),
        originalFileId: fileId,
      };
      
      // 添加到文件列表
      this.files.push(compressedFile);
      await this.saveFiles();
      
      console.log('文件压缩完成:', compressedFileName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件压缩完成: ${file.name} -> ${compressedFileName}`,
        source: 'FileService',
      }));
      
      return compressedFile;
    } catch (error) {
      console.error('压缩文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `压缩文件失败: ${error.message}`,
        source: 'FileService',
      }));
      
      throw error;
    }
  }

  // 转换文件格式
  async convertFile(fileId, targetFormat) {
    try {
      console.log('开始转换文件格式:', fileId, '->', targetFormat);
      
      // 查找文件
      const file = this.files.find(f => f.id === fileId);
      if (!file || !file.localPath) {
        throw new Error('文件不存在');
      }
      
      // 生成转换后的文件名
      const fileName = file.name.replace(/\.[^/.]+$/, '');
      const convertedFileName = `${fileName}.${targetFormat}`;
      const convertedPath = `${FILES_DIRECTORY}${convertedFileName}`;
      
      // 这里使用模拟的转换过程，实际项目中需要使用真实的转换库
      // 根据不同的文件类型和目标格式，使用不同的转换方法
      
      // 模拟转换过程
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // 复制原文件为转换后的文件（模拟）
      await FileSystem.copyAsync({
        from: file.localPath,
        to: convertedPath,
      });
      
      // 创建转换文件对象
      const convertedFile = {
        id: Date.now().toString(),
        name: convertedFileName,
        type: this.getMimeTypeForExtension(targetFormat),
        size: file.size,
        localPath: convertedPath,
        convertedAt: new Date().toISOString(),
        originalFileId: fileId,
        targetFormat,
      };
      
      // 添加到文件列表
      this.files.push(convertedFile);
      await this.saveFiles();
      
      console.log('文件格式转换完成:', convertedFileName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件格式转换完成: ${file.name} -> ${convertedFileName}`,
        source: 'FileService',
      }));
      
      return convertedFile;
    } catch (error) {
      console.error('转换文件格式失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `转换文件格式失败: ${error.message}`,
        source: 'FileService',
      }));
      
      throw error;
    }
  }

  // 根据文件扩展名获取MIME类型
  getMimeTypeForExtension(extension) {
    const mimeTypes = {
      txt: 'text/plain',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      mp3: 'audio/mpeg',
      mp4: 'video/mp4',
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      '7z': 'application/x-7z-compressed',
    };
    
    return mimeTypes[extension.toLowerCase()] || 'application/octet-stream';
  }

  // 分享文件
  async shareFile(fileId) {
    try {
      console.log('开始分享文件:', fileId);
      
      // 查找文件
      const file = this.files.find(f => f.id === fileId);
      if (!file || !file.localPath) {
        throw new Error('文件不存在');
      }
      
      // 检查是否可以分享
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        throw new Error('当前设备不支持分享功能');
      }
      
      // 分享文件
      await Sharing.shareAsync(file.localPath, {
        mimeType: file.type,
        dialogTitle: `分享 ${file.name}`,
      });
      
      console.log('文件分享完成:', file.name);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件分享完成: ${file.name}`,
        source: 'FileService',
      }));
      
      return true;
    } catch (error) {
      console.error('分享文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `分享文件失败: ${error.message}`,
        source: 'FileService',
      }));
      
      throw error;
    }
  }

  // 删除文件
  async deleteFile(fileId) {
    try {
      console.log('开始删除文件:', fileId);
      
      // 查找文件
      const file = this.files.find(f => f.id === fileId);
      if (!file) {
        throw new Error('文件不存在');
      }
      
      // 删除本地文件
      if (file.localPath) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(file.localPath);
          if (fileInfo.exists) {
            await FileSystem.deleteAsync(file.localPath);
            console.log('文件删除完成:', file.localPath);
          }
        } catch (error) {
          console.error('删除本地文件失败:', error);
        }
      }
      
      // 从文件列表中删除
      this.files = this.files.filter(f => f.id !== fileId);
      
      // 保存文件列表
      await this.saveFiles();
      
      console.log('文件删除完成:', file.name);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `文件删除完成: ${file.name}`,
        source: 'FileService',
      }));
      
      return true;
    } catch (error) {
      console.error('删除文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `删除文件失败: ${error.message}`,
        source: 'FileService',
      }));
      
      throw error;
    }
  }

  // 获取文件列表
  getFiles() {
    return this.files;
  }

  // 根据ID获取文件
  getFileById(fileId) {
    return this.files.find(f => f.id === fileId);
  }

  // 清理文件目录
  async cleanupFilesDirectory() {
    try {
      console.log('开始清理文件目录...');
      
      const dirInfo = await FileSystem.getInfoAsync(FILES_DIRECTORY);
      if (dirInfo.exists) {
        // 遍历文件目录中的文件
        const files = await FileSystem.readDirectoryAsync(FILES_DIRECTORY);
        
        for (const file of files) {
          const filePath = `${FILES_DIRECTORY}${file}`;
          
          // 检查文件是否在文件列表中
          const isFileTracked = this.files.some(f => 
            f.localPath && f.localPath.includes(file)
          );
          
          if (!isFileTracked) {
            // 删除不在文件列表中的文件
            await FileSystem.deleteAsync(filePath);
            console.log('删除未跟踪的文件:', file);
          }
        }
      }
      
      console.log('文件目录清理完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '文件目录清理完成',
        source: 'FileService',
      }));
    } catch (error) {
      console.error('清理文件目录失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清理文件目录失败: ${error.message}`,
        source: 'FileService',
      }));
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('文件服务资源已清理');
    } catch (error) {
      console.error('清理文件服务资源失败:', error);
    }
  }
}

// 导出单例
export const fileService = new FileService();

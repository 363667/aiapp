import { Platform, Alert, FileSystem } from 'react-native';
import * as FileSystemModule from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { testService, loversMessageService, enhancedAccessibilityService, devInputService } from './index';

export class LocalLogicService {
  constructor() {
    this.isInitialized = false;
    this.settings = {
      autoWriteEnabled: true,
      writeInterval: 60 * 1000, // 默认60秒
      backupEnabled: true,
      backupInterval: 3600 * 1000, // 默认1小时
      maxBackupCount: 10,
      maxLogicFileSize: 1024 * 1024, // 默认1MB
      enableCompression: true,
      enableEncryption: false,
      encryptionKey: 'default-encryption-key', // 实际应用中应使用安全的密钥管理
    };
    this.logicFiles = [];
    this.backupFiles = [];
    this.currentLogicVersion = '1.0.0';
    this.writeTimer = null;
    this.backupTimer = null;
  }

  async initialize() {
    try {
      console.log('初始化本地逻辑服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 初始化文件系统
      await this.initializeFileSystem();
      
      // 加载逻辑文件
      await this.loadLogicFiles();
      
      // 加载备份文件
      await this.loadBackupFiles();
      
      // 启动自动写入和备份计时器
      this.startAutoWriteTimer();
      this.startAutoBackupTimer();
      
      this.isInitialized = true;
      console.log('本地逻辑服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '本地逻辑服务初始化完成',
        source: 'LocalLogicService',
      }));
      
      return true;
    } catch (error) {
      console.error('本地逻辑服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `本地逻辑服务初始化失败: ${error.message}`,
        source: 'LocalLogicService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('localLogicSettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载本地逻辑设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('localLogicSettings', JSON.stringify(this.settings));
      
      console.log('本地逻辑设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存本地逻辑设置失败:', error);
      return false;
    }
  }

  async initializeFileSystem() {
    try {
      // 获取文档目录
      const documentDirectory = FileSystemModule.documentDirectory;
      
      // 创建逻辑文件目录
      const logicDirectory = `${documentDirectory}local-logic/`;
      const backupDirectory = `${documentDirectory}local-logic/backups/`;
      
      // 确保目录存在
      await this.ensureDirectoryExists(logicDirectory);
      await this.ensureDirectoryExists(backupDirectory);
      
      console.log('文件系统初始化完成');
      
      return {
        logicDirectory,
        backupDirectory,
      };
    } catch (error) {
      console.error('初始化文件系统失败:', error);
      return null;
    }
  }

  async ensureDirectoryExists(directory) {
    try {
      const dirInfo = await FileSystemModule.getInfoAsync(directory);
      
      if (!dirInfo.exists) {
        await FileSystemModule.makeDirectoryAsync(directory, { intermediates: true });
        console.log('创建目录:', directory);
      }
      
      return true;
    } catch (error) {
      console.error('创建目录失败:', error);
      return false;
    }
  }

  async loadLogicFiles() {
    try {
      const { logicDirectory } = await this.initializeFileSystem();
      if (!logicDirectory) {
        throw new Error('无法获取逻辑文件目录');
      }
      
      const logicFiles = await FileSystemModule.readDirectoryAsync(logicDirectory);
      this.logicFiles = logicFiles.filter(file => file.endsWith('.json') || file.endsWith('.js'));
      
      console.log(`加载了 ${this.logicFiles.length} 个逻辑文件`);
    } catch (error) {
      console.error('加载逻辑文件失败:', error);
      this.logicFiles = [];
    }
  }

  async loadBackupFiles() {
    try {
      const { backupDirectory } = await this.initializeFileSystem();
      if (!backupDirectory) {
        throw new Error('无法获取备份文件目录');
      }
      
      const backupFiles = await FileSystemModule.readDirectoryAsync(backupDirectory);
      this.backupFiles = backupFiles.filter(file => file.endsWith('.backup'));
      
      // 按时间排序，保留最新的备份
      this.backupFiles.sort((a, b) => {
        const dateA = new Date(a.split('-')[0]);
        const dateB = new Date(b.split('-')[0]);
        return dateB - dateA;
      });
      
      // 限制备份数量
      if (this.backupFiles.length > this.settings.maxBackupCount) {
        const filesToDelete = this.backupFiles.slice(this.settings.maxBackupCount);
        for (const file of filesToDelete) {
          await FileSystemModule.deleteAsync(`${backupDirectory}${file}`);
        }
        this.backupFiles = this.backupFiles.slice(0, this.settings.maxBackupCount);
      }
      
      console.log(`加载了 ${this.backupFiles.length} 个备份文件`);
    } catch (error) {
      console.error('加载备份文件失败:', error);
      this.backupFiles = [];
    }
  }

  startAutoWriteTimer() {
    if (this.writeTimer) {
      clearInterval(this.writeTimer);
    }
    
    if (this.settings.autoWriteEnabled) {
      this.writeTimer = setInterval(async () => {
        await this.autoWriteLogic();
      }, this.settings.writeInterval);
    }
  }

  startAutoBackupTimer() {
    if (this.backupTimer) {
      clearInterval(this.backupTimer);
    }
    
    if (this.settings.backupEnabled) {
      this.backupTimer = setInterval(async () => {
        await this.autoBackupLogic();
      }, this.settings.backupInterval);
    }
  }

  async autoWriteLogic() {
    try {
      if (!this.settings.autoWriteEnabled) return;
      
      console.log('自动写入本地逻辑');
      
      // 获取最新的测试结果
      const testResults = testService.getTestResults();
      if (testResults.length === 0) {
        console.log('没有测试结果需要写入');
        return;
      }
      
      // 写入逻辑
      await this.writeLogic(testResults[testResults.length - 1]);
      
      console.log('自动写入本地逻辑完成');
    } catch (error) {
      console.error('自动写入本地逻辑失败:', error);
    }
  }

  async autoBackupLogic() {
    try {
      if (!this.settings.backupEnabled) return;
      
      console.log('自动备份本地逻辑');
      
      await this.createBackup();
      
      console.log('自动备份本地逻辑完成');
    } catch (error) {
      console.error('自动备份本地逻辑失败:', error);
    }
  }

  // 一键写入本地逻辑
  async writeLogic(testResult) {
    try {
      console.log('开始写入本地逻辑');
      
      const { logicDirectory } = await this.initializeFileSystem();
      if (!logicDirectory) {
        throw new Error('无法获取逻辑文件目录');
      }
      
      // 生成逻辑文件内容
      const logicContent = await this.generateLogicContent(testResult);
      
      // 检查文件大小
      const contentSize = new Blob([JSON.stringify(logicContent)]).size;
      if (contentSize > this.settings.maxLogicFileSize) {
        throw new Error(`逻辑文件大小超过限制（最大${this.settings.maxLogicFileSize}字节）`);
      }
      
      // 生成文件名
      const fileName = `logic-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const filePath = `${logicDirectory}${fileName}`;
      
      // 写入文件
      await FileSystemModule.writeAsStringAsync(
        filePath,
        JSON.stringify(logicContent, null, 2),
        { encoding: FileSystemModule.EncodingType.UTF8 }
      );
      
      console.log('写入本地逻辑文件成功:', filePath);
      
      // 更新逻辑文件列表
      await this.loadLogicFiles();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `写入本地逻辑文件成功: ${fileName}`,
        source: 'LocalLogicService',
      }));
      
      return {
        success: true,
        fileName,
        filePath,
        contentSize,
      };
    } catch (error) {
      console.error('写入本地逻辑失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `写入本地逻辑失败: ${error.message}`,
        source: 'LocalLogicService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 生成逻辑文件内容
  async generateLogicContent(testResult) {
    try {
      // 获取各服务的状态和设置
      const loversMessageStatus = loversMessageService.getStatus();
      const accessibilityStatus = await enhancedAccessibilityService.checkServiceStatus();
      const devInputStatus = await devInputService.checkServiceStatus();
      const testSettings = testService.getSettings();
      
      // 生成逻辑内容
      const logicContent = {
        version: this.currentLogicVersion,
        timestamp: new Date().toISOString(),
        testResult: testResult,
        services: {
          loversMessage: {
            status: loversMessageStatus,
            settings: loversMessageService.getSettings(),
          },
          accessibility: {
            status: accessibilityStatus,
            settings: enhancedAccessibilityService.getSettings(),
          },
          devInput: {
            status: devInputStatus,
            settings: devInputService.getSettings(),
          },
          test: {
            settings: testSettings,
          },
        },
        logic: {
          // 生成自动测试逻辑
          autoTest: {
            enabled: testSettings.autoTestEnabled,
            interval: testSettings.testInterval,
            tests: [
              testSettings.testLoversMessage && 'loversMessage',
              testSettings.testAccessibility && 'accessibility',
              testSettings.testDevInput && 'devInput',
              testSettings.testDoudouService && 'doudou',
            ].filter(Boolean),
          },
          // 生成模拟恋人消息逻辑
          loversMessage: {
            enabled: loversMessageStatus.isEnabled,
            interval: loversMessageStatus.settings?.messageInterval || 3600000,
            voiceEnabled: loversMessageStatus.settings?.voiceEnabled || false,
            messageCategories: loversMessageStatus.settings?.messageCategories || ['greeting', 'care', 'encouragement', 'joke'],
          },
          // 生成无障碍逻辑
          accessibility: {
            enabled: accessibilityStatus.enhancedMode,
            voiceControl: accessibilityStatus.voiceControl,
            screenReader: accessibilityStatus.screenReader,
            loversMessage: accessibilityStatus.loversMessage,
          },
          // 生成开发者输入逻辑
          devInput: {
            voiceInputEnabled: devInputStatus.settings?.voiceInputEnabled || false,
            textInputEnabled: devInputStatus.settings?.textInputEnabled || false,
            autoCorrectEnabled: devInputStatus.settings?.autoCorrectEnabled || false,
            ideaCompilationEnabled: devInputStatus.settings?.ideaCompilationEnabled || false,
          },
        },
        // 生成代码建议
        codeSuggestions: await this.generateCodeSuggestions(),
      };
      
      return logicContent;
    } catch (error) {
      console.error('生成逻辑内容失败:', error);
      return {
        version: this.currentLogicVersion,
        timestamp: new Date().toISOString(),
        error: error.message,
      };
    }
  }

  // 生成代码建议
  async generateCodeSuggestions() {
    try {
      // 基于当前状态生成代码建议
      const suggestions = [
        {
          id: '1',
          title: '优化模拟恋人消息服务',
          description: '增加更多消息类别和个性化回复',
          code: `// 增加新的消息类别
const newMessageCategories = [
  ...existingCategories,
  'romantic',
  'support',
  'celebration'
];

// 增加个性化回复逻辑
const generatePersonalizedMessage = (userProfile) => {
  // 根据用户偏好生成消息
  return personalizedMessage;
};`,
        },
        {
          id: '2',
          title: '增强无障碍服务',
          description: '添加更多语音控制命令和屏幕朗读选项',
          code: `// 添加新的语音控制命令
const voiceCommands = {
  ...existingCommands,
  'next message': () => navigateToNextMessage(),
  'previous message': () => navigateToPreviousMessage(),
  'play message': () => playCurrentMessage(),
};

// 增强屏幕朗读功能
const enhancedScreenReader = {
  ...existingScreenReader,
  readWithEmotion: (text, emotion) => {
    // 根据情感调整朗读方式
  },
};`,
        },
        {
          id: '3',
          title: '优化开发者输入服务',
          description: '增加代码自动完成和错误检测功能',
          code: `// 添加代码自动完成
const autoCompleteCode = (code, context) => {
  // 基于上下文生成代码建议
  return suggestedCode;
};

// 添加错误检测
const detectCodeErrors = (code) => {
  // 检测代码中的错误
  return errors;
};`,
        },
      ];
      
      return suggestions;
    } catch (error) {
      console.error('生成代码建议失败:', error);
      return [];
    }
  }

  // 一键应用本地逻辑
  async applyLogic(fileName) {
    try {
      console.log('开始应用本地逻辑:', fileName);
      
      const { logicDirectory } = await this.initializeFileSystem();
      if (!logicDirectory) {
        throw new Error('无法获取逻辑文件目录');
      }
      
      const filePath = `${logicDirectory}${fileName}`;
      
      // 读取逻辑文件
      const fileContent = await FileSystemModule.readAsStringAsync(filePath, {
        encoding: FileSystemModule.EncodingType.UTF8,
      });
      
      const logicContent = JSON.parse(fileContent);
      
      // 应用逻辑
      await this.applyLogicContent(logicContent);
      
      console.log('应用本地逻辑成功:', fileName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `应用本地逻辑成功: ${fileName}`,
        source: 'LocalLogicService',
      }));
      
      return {
        success: true,
        fileName,
        logicContent,
      };
    } catch (error) {
      console.error('应用本地逻辑失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `应用本地逻辑失败: ${error.message}`,
        source: 'LocalLogicService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 应用逻辑内容
  async applyLogicContent(logicContent) {
    try {
      console.log('开始应用逻辑内容');
      
      // 应用测试设置
      if (logicContent.logic?.autoTest) {
        await testService.updateSettings({
          autoTestEnabled: logicContent.logic.autoTest.enabled,
          testInterval: logicContent.logic.autoTest.interval,
          testLoversMessage: logicContent.logic.autoTest.tests.includes('loversMessage'),
          testAccessibility: logicContent.logic.autoTest.tests.includes('accessibility'),
          testDevInput: logicContent.logic.autoTest.tests.includes('devInput'),
          testDoudouService: logicContent.logic.autoTest.tests.includes('doudou'),
        });
      }
      
      // 应用模拟恋人消息设置
      if (logicContent.logic?.loversMessage) {
        await loversMessageService.updateSettings({
          isEnabled: logicContent.logic.loversMessage.enabled,
          messageInterval: logicContent.logic.loversMessage.interval,
          voiceEnabled: logicContent.logic.loversMessage.voiceEnabled,
          messageCategories: logicContent.logic.loversMessage.messageCategories,
        });
      }
      
      // 应用无障碍设置
      if (logicContent.logic?.accessibility) {
        await enhancedAccessibilityService.updateSettings({
          enhancedMode: logicContent.logic.accessibility.enabled,
          voiceControl: logicContent.logic.accessibility.voiceControl,
          screenReader: logicContent.logic.accessibility.screenReader,
          loversMessage: logicContent.logic.accessibility.loversMessage,
        });
      }
      
      // 应用开发者输入设置
      if (logicContent.logic?.devInput) {
        await devInputService.updateSettings({
          voiceInputEnabled: logicContent.logic.devInput.voiceInputEnabled,
          textInputEnabled: logicContent.logic.devInput.textInputEnabled,
          autoCorrectEnabled: logicContent.logic.devInput.autoCorrectEnabled,
          ideaCompilationEnabled: logicContent.logic.devInput.ideaCompilationEnabled,
        });
      }
      
      console.log('应用逻辑内容完成');
      
      return true;
    } catch (error) {
      console.error('应用逻辑内容失败:', error);
      return false;
    }
  }

  // 创建备份
  async createBackup() {
    try {
      console.log('开始创建逻辑备份');
      
      const { logicDirectory, backupDirectory } = await this.initializeFileSystem();
      if (!logicDirectory || !backupDirectory) {
        throw new Error('无法获取文件目录');
      }
      
      // 获取最新的逻辑文件
      const latestLogicFile = this.logicFiles.sort().reverse()[0];
      if (!latestLogicFile) {
        throw new Error('没有逻辑文件可以备份');
      }
      
      // 读取逻辑文件
      const logicFilePath = `${logicDirectory}${latestLogicFile}`;
      const logicContent = await FileSystemModule.readAsStringAsync(logicFilePath);
      
      // 生成备份文件名
      const backupFileName = `${new Date().toISOString().replace(/[:.]/g, '-')}-${latestLogicFile}.backup`;
      const backupFilePath = `${backupDirectory}${backupFileName}`;
      
      // 写入备份文件
      await FileSystemModule.writeAsStringAsync(
        backupFilePath,
        logicContent,
        { encoding: FileSystemModule.EncodingType.UTF8 }
      );
      
      console.log('创建逻辑备份成功:', backupFilePath);
      
      // 更新备份文件列表
      await this.loadBackupFiles();
      
      return {
        success: true,
        fileName: backupFileName,
        filePath: backupFilePath,
      };
    } catch (error) {
      console.error('创建逻辑备份失败:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 恢复备份
  async restoreBackup(backupFileName) {
    try {
      console.log('开始恢复逻辑备份:', backupFileName);
      
      const { backupDirectory, logicDirectory } = await this.initializeFileSystem();
      if (!backupDirectory || !logicDirectory) {
        throw new Error('无法获取文件目录');
      }
      
      // 读取备份文件
      const backupFilePath = `${backupDirectory}${backupFileName}`;
      const backupContent = await FileSystemModule.readAsStringAsync(backupFilePath);
      
      // 生成恢复后的文件名
      const restoredFileName = `restored-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const restoredFilePath = `${logicDirectory}${restoredFileName}`;
      
      // 写入恢复后的文件
      await FileSystemModule.writeAsStringAsync(
        restoredFilePath,
        backupContent,
        { encoding: FileSystemModule.EncodingType.UTF8 }
      );
      
      // 应用恢复的逻辑
      const logicContent = JSON.parse(backupContent);
      await this.applyLogicContent(logicContent);
      
      console.log('恢复逻辑备份成功:', backupFileName);
      
      // 更新逻辑文件列表
      await this.loadLogicFiles();
      
      return {
        success: true,
        backupFileName,
        restoredFileName,
      };
    } catch (error) {
      console.error('恢复逻辑备份失败:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 删除逻辑文件
  async deleteLogicFile(fileName) {
    try {
      console.log('开始删除逻辑文件:', fileName);
      
      const { logicDirectory } = await this.initializeFileSystem();
      if (!logicDirectory) {
        throw new Error('无法获取逻辑文件目录');
      }
      
      const filePath = `${logicDirectory}${fileName}`;
      
      // 检查文件是否存在
      const fileInfo = await FileSystemModule.getInfoAsync(filePath);
      if (!fileInfo.exists) {
        throw new Error('文件不存在');
      }
      
      // 删除文件
      await FileSystemModule.deleteAsync(filePath);
      
      console.log('删除逻辑文件成功:', fileName);
      
      // 更新逻辑文件列表
      await this.loadLogicFiles();
      
      return {
        success: true,
        fileName,
      };
    } catch (error) {
      console.error('删除逻辑文件失败:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 获取逻辑文件列表
  async getLogicFiles() {
    await this.loadLogicFiles();
    return this.logicFiles;
  }

  // 获取备份文件列表
  async getBackupFiles() {
    await this.loadBackupFiles();
    return this.backupFiles;
  }

  // 获取逻辑文件内容
  async getLogicFileContent(fileName) {
    try {
      const { logicDirectory } = await this.initializeFileSystem();
      if (!logicDirectory) {
        throw new Error('无法获取逻辑文件目录');
      }
      
      const filePath = `${logicDirectory}${fileName}`;
      const content = await FileSystemModule.readAsStringAsync(filePath);
      
      return JSON.parse(content);
    } catch (error) {
      console.error('获取逻辑文件内容失败:', error);
      return null;
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      // 更新计时器
      if ('writeInterval' in newSettings) {
        this.startAutoWriteTimer();
      }
      
      if ('backupInterval' in newSettings) {
        this.startAutoBackupTimer();
      }
      
      console.log('本地逻辑设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '本地逻辑设置已更新',
        source: 'LocalLogicService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新本地逻辑设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      const { logicDirectory, backupDirectory } = await this.initializeFileSystem();
      
      return {
        isInitialized: this.isInitialized,
        logicDirectory: logicDirectory,
        backupDirectory: backupDirectory,
        logicFilesCount: this.logicFiles.length,
        backupFilesCount: this.backupFiles.length,
        settings: this.settings,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        logicDirectory: null,
        backupDirectory: null,
        logicFilesCount: 0,
        backupFilesCount: 0,
        settings: this.settings,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 清除计时器
      if (this.writeTimer) {
        clearInterval(this.writeTimer);
        this.writeTimer = null;
      }
      
      if (this.backupTimer) {
        clearInterval(this.backupTimer);
        this.backupTimer = null;
      }
      
      console.log('本地逻辑服务资源已清理');
    } catch (error) {
      console.error('清理本地逻辑服务资源失败:', error);
    }
  }
}

// 导出单例
export const localLogicService = new LocalLogicService();
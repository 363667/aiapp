import { Platform, Alert, Dimensions } from 'react-native';
import { Audio } from 'expo-av';
import * as ScreenCapture from 'expo-screen-capture';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { enhancedAccessibilityService } from './index';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export class LearningModeService {
  constructor() {
    this.isInitialized = false;
    this.isLearningEnabled = false;
    this.isRecording = false;
    this.currentRecording = null;
    this.settings = {
      enabled: false,
      screenshotEnabled: true,
      screenRecordingEnabled: true,
      textLearningEnabled: true,
      learningDuration: 30 * 60 * 1000, // 默认30分钟
      maxScreenshots: 100,
      maxRecordings: 50,
      maxTextData: 500,
      screenshotInterval: 5000, // 默认5秒
      recordingDuration: 60 * 1000, // 默认1分钟
      dataPath: 'learning_data',
      behaviorType: 'human', // human or superhuman
      randomnessEnabled: true,
      jitterEnabled: true,
    };
    this.learningData = {
      screenshots: [],
      recordings: [],
      textData: [],
      userActions: [],
    };
    this.performanceStats = {
      screenshotsCaptured: 0,
      recordingsCompleted: 0,
      textDataRecorded: 0,
      userActionsLearned: 0,
      errorCount: 0,
    };
    this.screenshotTimer = null;
  }

  async initialize() {
    try {
      console.log('初始化学习模式服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载学习数据
      await this.loadLearningData();
      
      // 请求权限
      await this.requestPermissions();
      
      this.isInitialized = true;
      console.log('学习模式服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '学习模式服务初始化完成',
        source: 'LearningModeService',
      }));
      
      return true;
    } catch (error) {
      console.error('学习模式服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `学习模式服务初始化失败: ${error.message}`,
        source: 'LearningModeService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('learningModeSettings');
      
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      
      this.isLearningEnabled = this.settings.enabled;
      
      return this.settings;
    } catch (error) {
      console.error('加载学习模式设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('learningModeSettings', JSON.stringify(this.settings));
      
      this.isLearningEnabled = this.settings.enabled;
      
      console.log('学习模式设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存学习模式设置失败:', error);
      return false;
    }
  }

  async loadLearningData() {
    try {
      const learningDataJson = await AsyncStorage.getItem('learningModeData');
      
      if (learningDataJson) {
        this.learningData = { ...this.learningData, ...JSON.parse(learningDataJson) };
      }
      
      console.log('学习数据加载完成');
    } catch (error) {
      console.error('加载学习数据失败:', error);
      this.learningData = {
        screenshots: [],
        recordings: [],
        textData: [],
        userActions: [],
      };
    }
  }

  async saveLearningData() {
    try {
      // 限制数据大小
      if (this.learningData.screenshots.length > this.settings.maxScreenshots) {
        this.learningData.screenshots = this.learningData.screenshots.slice(-this.settings.maxScreenshots);
      }
      if (this.learningData.recordings.length > this.settings.maxRecordings) {
        this.learningData.recordings = this.learningData.recordings.slice(-this.settings.maxRecordings);
      }
      if (this.learningData.textData.length > this.settings.maxTextData) {
        this.learningData.textData = this.learningData.textData.slice(-this.settings.maxTextData);
      }
      
      await AsyncStorage.setItem('learningModeData', JSON.stringify(this.learningData));
      console.log('学习数据保存完成');
    } catch (error) {
      console.error('保存学习数据失败:', error);
    }
  }

  async requestPermissions() {
    try {
      // 请求屏幕捕获权限
      if (this.settings.screenshotEnabled || this.settings.screenRecordingEnabled) {
        const { status } = await ScreenCapture.requestPermissionsAsync();
        if (status !== 'granted') {
          console.warn('未获得屏幕捕获权限');
        }
      }
      
      // 请求媒体库权限
      if (this.settings.screenshotEnabled || this.settings.screenRecordingEnabled) {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status !== 'granted') {
          console.warn('未获得媒体库权限');
        }
      }
      
      // 请求音频权限（用于录屏）
      if (this.settings.screenRecordingEnabled) {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== 'granted') {
          console.warn('未获得音频权限');
        }
      }
      
      return true;
    } catch (error) {
      console.error('请求权限失败:', error);
      return false;
    }
  }

  // 启动学习模式
  async startLearningMode() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      await this.saveSettings({ enabled: true });
      this.isLearningEnabled = true;
      
      // 启动无障碍服务的学习模式
      await enhancedAccessibilityService.enableLearningMode();
      
      // 开始截图和录屏
      if (this.settings.screenshotEnabled) {
        this.startScreenshotLearning();
      }
      
      if (this.settings.screenRecordingEnabled) {
        await this.startScreenRecording();
      }
      
      console.log('学习模式已启动');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '学习模式已启动',
        source: 'LearningModeService',
      }));
      
      return true;
    } catch (error) {
      console.error('启动学习模式失败:', error);
      return false;
    }
  }

  // 停止学习模式
  async stopLearningMode() {
    try {
      await this.saveSettings({ enabled: false });
      this.isLearningEnabled = false;
      
      // 停止无障碍服务的学习模式
      await enhancedAccessibilityService.disableLearningMode();
      
      // 停止截图和录屏
      if (this.screenshotTimer) {
        clearInterval(this.screenshotTimer);
        this.screenshotTimer = null;
      }
      
      if (this.isRecording && this.currentRecording) {
        await this.stopScreenRecording();
      }
      
      // 保存学习数据
      await this.saveLearningData();
      
      console.log('学习模式已停止');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '学习模式已停止',
        source: 'LearningModeService',
      }));
      
      return true;
    } catch (error) {
      console.error('停止学习模式失败:', error);
      return false;
    }
  }

  // 开始截图学习
  startScreenshotLearning() {
    this.screenshotTimer = setInterval(async () => {
      if (this.isLearningEnabled && this.settings.screenshotEnabled) {
        await this.captureScreenshot();
      }
    }, this.settings.screenshotInterval);
  }

  // 捕获截图
  async captureScreenshot() {
    try {
      console.log('捕获截图...');
      
      // 禁用截图检测
      await ScreenCapture.preventScreenCaptureAsync();
      
      // 实际应用中应使用ScreenCapture.captureAsync()
      // 这里模拟截图功能
      const screenshotPath = `${FileSystem.cacheDirectory}screenshot_${Date.now()}.png`;
      
      const screenshotData = {
        id: Date.now().toString(),
        path: screenshotPath,
        timestamp: new Date().toISOString(),
        width: screenWidth,
        height: screenHeight,
        type: 'screenshot',
      };
      
      this.learningData.screenshots.push(screenshotData);
      this.performanceStats.screenshotsCaptured++;
      
      console.log('截图捕获完成:', screenshotPath);
      
      // 保存学习数据
      await this.saveLearningData();
      
      // 启用截图检测
      await ScreenCapture.allowScreenCaptureAsync();
      
      return screenshotData;
    } catch (error) {
      console.error('捕获截图失败:', error);
      this.performanceStats.errorCount++;
      return null;
    }
  }

  // 开始屏幕录制
  async startScreenRecording() {
    try {
      if (this.isRecording) {
        return false;
      }
      
      console.log('开始屏幕录制...');
      
      // 准备录制选项
      const recordingOptions = {
        android: {
          extension: '.mp4',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          videoEncoder: Audio.AndroidVideoEncoder.H264,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.mp4',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          videoQuality: Audio.IOSVideoQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };
      
      // 实际应用中应使用Audio.Recording.createAsync()录制屏幕
      // 这里模拟屏幕录制功能
      const recordingPath = `${FileSystem.cacheDirectory}recording_${Date.now()}.mp4`;
      
      this.isRecording = true;
      
      // 模拟录制过程
      setTimeout(async () => {
        await this.stopScreenRecording();
      }, this.settings.recordingDuration);
      
      console.log('屏幕录制已开始');
      return true;
    } catch (error) {
      console.error('开始屏幕录制失败:', error);
      this.isRecording = false;
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 停止屏幕录制
  async stopScreenRecording() {
    try {
      if (!this.isRecording) {
        return false;
      }
      
      const recordingPath = `${FileSystem.cacheDirectory}recording_${Date.now()}.mp4`;
      
      const recordingData = {
        id: Date.now().toString(),
        path: recordingPath,
        timestamp: new Date().toISOString(),
        duration: this.settings.recordingDuration,
        type: 'recording',
      };
      
      this.learningData.recordings.push(recordingData);
      this.performanceStats.recordingsCompleted++;
      
      this.isRecording = false;
      this.currentRecording = null;
      
      console.log('屏幕录制已停止:', recordingPath);
      
      // 保存学习数据
      await this.saveLearningData();
      
      return recordingData;
    } catch (error) {
      console.error('停止屏幕录制失败:', error);
      this.isRecording = false;
      this.currentRecording = null;
      this.performanceStats.errorCount++;
      return null;
    }
  }

  // 学习文字数据
  async learnTextData(text, type = 'general') {
    try {
      if (!this.isLearningEnabled || !this.settings.textLearningEnabled) {
        return false;
      }
      
      const textData = {
        id: Date.now().toString(),
        text: text,
        type: type,
        timestamp: new Date().toISOString(),
      };
      
      this.learningData.textData.push(textData);
      this.performanceStats.textDataRecorded++;
      
      // 保存学习数据
      await this.saveLearningData();
      
      console.log('文字数据已学习:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      return true;
    } catch (error) {
      console.error('学习文字数据失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 学习用户操作
  async learnUserAction(action) {
    try {
      if (!this.isLearningEnabled) {
        return false;
      }
      
      const actionData = {
        id: Date.now().toString(),
        type: action.type,
        data: action,
        timestamp: new Date().toISOString(),
        behaviorType: this.settings.behaviorType,
      };
      
      this.learningData.userActions.push(actionData);
      this.performanceStats.userActionsLearned++;
      
      // 同时记录到无障碍服务的学习数据
      await enhancedAccessibilityService.recordLearningData(action);
      
      // 保存学习数据
      await this.saveLearningData();
      
      console.log('用户操作已学习:', action.type);
      return true;
    } catch (error) {
      console.error('学习用户操作失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 学习用户点击
  async learnUserClick(x, y, duration = 0) {
    await this.learnUserAction({
      type: 'click',
      x: x,
      y: y,
      duration: duration,
      randomness: this.settings.randomnessEnabled ? Math.random() * 0.1 : 0,
      jitter: this.settings.jitterEnabled ? Math.random() * 2 - 1 : 0,
    });
  }

  // 学习用户滑动
  async learnUserSwipe(startX, startY, endX, endY, duration) {
    await this.learnUserAction({
      type: 'swipe',
      startX: startX,
      startY: startY,
      endX: endX,
      endY: endY,
      duration: duration,
      randomness: this.settings.randomnessEnabled ? Math.random() * 0.1 : 0,
      jitter: this.settings.jitterEnabled ? Math.random() * 2 - 1 : 0,
    });
  }

  // 学习用户输入
  async learnUserInput(text) {
    await this.learnUserAction({
      type: 'input',
      text: text,
    });
    await this.learnTextData(text, 'input');
  }

  // 获取学习数据统计
  getLearningDataStats() {
    const stats = {
      screenshots: {
        count: this.learningData.screenshots.length,
        max: this.settings.maxScreenshots,
        lastUpdated: this.learningData.screenshots.length > 0 ? this.learningData.screenshots[this.learningData.screenshots.length - 1].timestamp : null,
      },
      recordings: {
        count: this.learningData.recordings.length,
        max: this.settings.maxRecordings,
        lastUpdated: this.learningData.recordings.length > 0 ? this.learningData.recordings[this.learningData.recordings.length - 1].timestamp : null,
      },
      textData: {
        count: this.learningData.textData.length,
        max: this.settings.maxTextData,
        lastUpdated: this.learningData.textData.length > 0 ? this.learningData.textData[this.learningData.textData.length - 1].timestamp : null,
      },
      userActions: {
        count: this.learningData.userActions.length,
        types: this.getActionTypes(),
        lastUpdated: this.learningData.userActions.length > 0 ? this.learningData.userActions[this.learningData.userActions.length - 1].timestamp : null,
      },
      performance: this.performanceStats,
    };

    return stats;
  }

  // 获取操作类型统计
  getActionTypes() {
    const types = {};
    this.learningData.userActions.forEach(action => {
      types[action.type] = (types[action.type] || 0) + 1;
    });
    return types;
  }

  // 清空学习数据
  async clearLearningData() {
    try {
      this.learningData = {
        screenshots: [],
        recordings: [],
        textData: [],
        userActions: [],
      };
      
      await AsyncStorage.removeItem('learningModeData');
      await enhancedAccessibilityService.clearLearningData();
      
      console.log('学习数据已清空');
      return true;
    } catch (error) {
      console.error('清空学习数据失败:', error);
      return false;
    }
  }

  // 导出学习数据
  async exportLearningData() {
    try {
      const exportData = {
        timestamp: new Date().toISOString(),
        settings: this.settings,
        data: this.learningData,
        stats: this.performanceStats,
      };
      
      const exportPath = `${FileSystem.documentDirectory}learning_data_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(exportPath, JSON.stringify(exportData, null, 2));
      
      console.log('学习数据已导出:', exportPath);
      return exportPath;
    } catch (error) {
      console.error('导出学习数据失败:', error);
      return null;
    }
  }

  // 导入学习数据
  async importLearningData(filePath) {
    try {
      const fileContent = await FileSystem.readAsStringAsync(filePath);
      const importData = JSON.parse(fileContent);
      
      this.learningData = importData.data || this.learningData;
      this.settings = { ...this.settings, ...importData.settings };
      this.performanceStats = { ...this.performanceStats, ...importData.stats };
      
      await this.saveSettings(this.settings);
      await this.saveLearningData();
      
      console.log('学习数据已导入');
      return true;
    } catch (error) {
      console.error('导入学习数据失败:', error);
      return false;
    }
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isLearningEnabled: this.isLearningEnabled,
        isRecording: this.isRecording,
        settings: this.settings,
        stats: this.getLearningDataStats(),
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isLearningEnabled: false,
        isRecording: false,
        settings: this.settings,
        stats: null,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止学习模式
      await this.stopLearningMode();
      
      // 清理定时器
      if (this.screenshotTimer) {
        clearInterval(this.screenshotTimer);
        this.screenshotTimer = null;
      }
      
      console.log('学习模式服务资源已清理');
    } catch (error) {
      console.error('清理学习模式服务资源失败:', error);
    }
  }
}

// 导出单例
export const learningModeService = new LearningModeService();
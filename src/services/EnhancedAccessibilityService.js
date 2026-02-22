import { Platform, Alert, Linking } from 'react-native';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { updateSettings } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';
import { loversMessageService } from './index';

export class EnhancedAccessibilityService {
  constructor() {
    this.isInitialized = false;
    this.isEnhancedModeEnabled = false;
    this.isVoiceControlEnabled = false;
    this.isScreenReaderEnabled = false;
    this.isLoversMessageEnabled = false;
    this.isAutoOperationEnabled = false;
    this.isLearningModeEnabled = false;
    this.settings = {
      enhancedMode: false,
      voiceControl: false,
      screenReader: false,
      loversMessage: false,
      loversMessageInterval: 30 * 60 * 1000, // 默认30分钟
      voiceRate: 0.9,
      voicePitch: 1.0,
      voiceVolume: 1.0,
      screenReaderRate: 0.9,
      screenReaderPitch: 1.0,
      screenReaderVolume: 1.0,
      autoReadNotifications: true,
      autoReadMessages: true,
      voiceCommands: true,
      gestureControl: true,
      hapticFeedback: true,
      autoOperation: false,
      learningMode: false,
      learningDataPath: 'learning_data',
      maxLearningDataSize: 1000,
      operationTimeout: 5000,
      learningModeDuration: 30 * 60 * 1000, // 默认30分钟
      behaviorType: 'human', // human or superhuman
      randomnessEnabled: true,
      jitterEnabled: true,
    };
    this.performanceStats = {
      voiceCommandsProcessed: 0,
      screenReadsCompleted: 0,
      loversMessagesSent: 0,
      accessibilityEventsHandled: 0,
      autoOperationsExecuted: 0,
      learningSessionsCompleted: 0,
      errorCount: 0,
    };
    this.learningData = [];
    this.currentLearningSession = null;
    this.operationLogs = [];
  }

  async initialize() {
    try {
      console.log('初始化增强无障碍服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载学习数据
      await this.loadLearningData();
      
      // 初始化语音设置
      await this.initializeVoiceSettings();
      
      // 初始化模拟恋人消息服务
      if (this.settings.loversMessage) {
        await this.startLoversMessageService();
      }
      
      // 初始化自动操作模式
      if (this.settings.autoOperation) {
        this.isAutoOperationEnabled = true;
      }
      
      // 初始化学习模式
      if (this.settings.learningMode) {
        this.isLearningModeEnabled = true;
      }
      
      this.isInitialized = true;
      console.log('增强无障碍服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍服务初始化完成',
        source: 'EnhancedAccessibilityService',
        details: {
          settings: this.settings,
        },
      }));
      
      return true;
    } catch (error) {
      console.error('增强无障碍服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `增强无障碍服务初始化失败: ${error.message}`,
        source: 'EnhancedAccessibilityService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('enhancedAccessibilitySettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      // 更新Redux状态
      store.dispatch(updateSettings({ enhancedAccessibility: this.settings }));
      
      return this.settings;
    } catch (error) {
      console.error('加载增强无障碍设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('enhancedAccessibilitySettings', JSON.stringify(this.settings));
      
      // 更新Redux状态
      store.dispatch(updateSettings({ enhancedAccessibility: this.settings }));
      
      console.log('增强无障碍设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存增强无障碍设置失败:', error);
      return false;
    }
  }

  async initializeVoiceSettings() {
    try {
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('未获得音频权限');
        return false;
      }
      
      // 设置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      
      return true;
    } catch (error) {
      console.error('初始化语音设置失败:', error);
      return false;
    }
  }

  // 启用增强无障碍模式
  async enableEnhancedMode() {
    try {
      if (Platform.OS === 'android') {
        // 检查无障碍服务是否已启用
        const isAccessibilityEnabled = await this.checkAccessibilityService();
        if (!isAccessibilityEnabled) {
          await this.requestAccessibilityService();
          return false;
        }
      }
      
      // 启用增强模式
      await this.saveSettings({ enhancedMode: true });
      this.isEnhancedModeEnabled = true;
      
      console.log('增强无障碍模式已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍模式已启用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用增强无障碍模式失败:', error);
      return false;
    }
  }

  // 禁用增强无障碍模式
  async disableEnhancedMode() {
    try {
      await this.saveSettings({ enhancedMode: false });
      this.isEnhancedModeEnabled = false;
      
      console.log('增强无障碍模式已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍模式已禁用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用增强无障碍模式失败:', error);
      return false;
    }
  }

  // 检查无障碍服务状态
  async checkAccessibilityService() {
    // 在实际应用中，这里需要调用原生模块检查无障碍服务状态
    // 这里返回模拟值
    return false;
  }

  // 请求无障碍服务权限
  async requestAccessibilityService() {
    if (Platform.OS === 'android') {
      Alert.alert(
        '需要无障碍服务权限',
        '请在系统设置中启用"AI助手"的无障碍服务权限，以实现增强无障碍模式功能。',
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
        '请在系统设置中启用"AI助手"的辅助功能权限，以实现增强无障碍模式功能。',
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

  // 启用语音控制
  async enableVoiceControl() {
    try {
      await this.saveSettings({ voiceControl: true });
      this.isVoiceControlEnabled = true;
      
      console.log('语音控制已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音控制已启用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用语音控制失败:', error);
      return false;
    }
  }

  // 禁用语音控制
  async disableVoiceControl() {
    try {
      await this.saveSettings({ voiceControl: false });
      this.isVoiceControlEnabled = false;
      
      console.log('语音控制已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音控制已禁用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用语音控制失败:', error);
      return false;
    }
  }

  // 启用屏幕朗读
  async enableScreenReader() {
    try {
      await this.saveSettings({ screenReader: true });
      this.isScreenReaderEnabled = true;
      
      console.log('屏幕朗读已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '屏幕朗读已启用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用屏幕朗读失败:', error);
      return false;
    }
  }

  // 禁用屏幕朗读
  async disableScreenReader() {
    try {
      await this.saveSettings({ screenReader: false });
      this.isScreenReaderEnabled = false;
      
      console.log('屏幕朗读已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '屏幕朗读已禁用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用屏幕朗读失败:', error);
      return false;
    }
  }

  // 启用模拟恋人消息
  async enableLoversMessage() {
    try {
      await this.saveSettings({ loversMessage: true });
      this.isLoversMessageEnabled = true;
      
      // 启动模拟恋人消息服务
      loversMessageService.startRandomMessaging({
        interval: this.settings.loversMessageInterval,
        enabled: true,
      });
      
      console.log('模拟恋人消息已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '模拟恋人消息已启用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用模拟恋人消息失败:', error);
      return false;
    }
  }

  // 禁用模拟恋人消息
  async disableLoversMessage() {
    try {
      await this.saveSettings({ loversMessage: false });
      this.isLoversMessageEnabled = false;
      
      // 停止模拟恋人消息服务
      loversMessageService.stopRandomMessaging();
      
      console.log('模拟恋人消息已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '模拟恋人消息已禁用',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用模拟恋人消息失败:', error);
      return false;
    }
  }

  // 设置模拟恋人消息间隔
  async setLoversMessageInterval(interval) {
    try {
      await this.saveSettings({ loversMessageInterval: interval });
      
      // 如果已启用模拟恋人消息，更新间隔
      if (this.isLoversMessageEnabled) {
        loversMessageService.startRandomMessaging({
          interval: interval,
          enabled: true,
        });
      }
      
      console.log('模拟恋人消息间隔已设置为:', interval / 1000 / 60, '分钟');
      
      return true;
    } catch (error) {
      console.error('设置模拟恋人消息间隔失败:', error);
      return false;
    }
  }

  // 处理语音指令
  async processVoiceCommand(command) {
    try {
      console.log('处理语音指令:', command);
      
      this.performanceStats.voiceCommandsProcessed++;
      
      // 检查是否为无障碍相关指令
      if (command.includes('无障碍')) {
        if (command.includes('启用')) {
          await this.enableEnhancedMode();
          return {
            success: true,
            message: '增强无障碍模式已启用',
          };
        } else if (command.includes('禁用')) {
          await this.disableEnhancedMode();
          return {
            success: true,
            message: '增强无障碍模式已禁用',
          };
        }
      }
      
      // 检查是否为语音控制相关指令
      if (command.includes('语音控制')) {
        if (command.includes('启用')) {
          await this.enableVoiceControl();
          return {
            success: true,
            message: '语音控制已启用',
          };
        } else if (command.includes('禁用')) {
          await this.disableVoiceControl();
          return {
            success: true,
            message: '语音控制已禁用',
          };
        }
      }
      
      // 检查是否为屏幕朗读相关指令
      if (command.includes('屏幕朗读')) {
        if (command.includes('启用')) {
          await this.enableScreenReader();
          return {
            success: true,
            message: '屏幕朗读已启用',
          };
        } else if (command.includes('禁用')) {
          await this.disableScreenReader();
          return {
            success: true,
            message: '屏幕朗读已禁用',
          };
        }
      }
      
      // 检查是否为模拟恋人消息相关指令
      if (command.includes('恋人消息')) {
        if (command.includes('启用')) {
          await this.enableLoversMessage();
          return {
            success: true,
            message: '模拟恋人消息已启用',
          };
        } else if (command.includes('禁用')) {
          await this.disableLoversMessage();
          return {
            success: true,
            message: '模拟恋人消息已禁用',
          };
        } else if (command.includes('发送')) {
          const message = await loversMessageService.sendManualMessage('我想你了，亲爱的～');
          return {
            success: true,
            message: '已发送模拟恋人消息',
            details: message,
          };
        }
      }
      
      // 检查是否为屏幕朗读控制指令
      if (command.includes('朗读')) {
        if (command.includes('停止')) {
          await Speech.stop();
          return {
            success: true,
            message: '已停止朗读',
          };
        } else if (command.includes('暂停')) {
          await Speech.stop(); // Speech API不支持暂停，只能停止
          return {
            success: true,
            message: '已暂停朗读',
          };
        }
      }
      
      return {
        success: false,
        message: '未识别的指令',
      };
    } catch (error) {
      console.error('处理语音指令失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `处理语音指令失败: ${error.message}`,
        source: 'EnhancedAccessibilityService',
      }));
      
      return {
        success: false,
        message: '处理指令失败',
      };
    }
  }

  // 朗读文本
  async speak(text, options = {}) {
    try {
      console.log('开始朗读文本:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      
      // 停止当前的朗读
      await Speech.stop();
      
      // 设置朗读选项
      const defaultOptions = {
        language: 'zh-CN',
        rate: this.settings.voiceRate,
        pitch: this.settings.voicePitch,
        volume: this.settings.voiceVolume,
      };
      
      const speakOptions = { ...defaultOptions, ...options };
      
      // 朗读文本
      await Speech.speak(text, speakOptions);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `开始朗读文本: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('朗读文本失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读文本失败: ${error.message}`,
        source: 'EnhancedAccessibilityService',
      }));
      
      return false;
    }
  }

  // 停止朗读
  async stopSpeaking() {
    try {
      await Speech.stop();
      
      console.log('已停止朗读');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '已停止朗读',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('停止朗读失败:', error);
      return false;
    }
  }

  // 朗读屏幕内容
  async readScreenContent(screenContent) {
    try {
      console.log('开始朗读屏幕内容');
      
      if (!this.isScreenReaderEnabled) {
        console.warn('屏幕朗读未启用');
        return false;
      }
      
      // 提取屏幕内容的文本
      const text = this.extractTextFromScreenContent(screenContent);
      
      if (!text || text.trim() === '') {
        console.warn('屏幕内容为空，无法朗读');
        return false;
      }
      
      // 朗读提取的文本
      await this.speak(text, {
        rate: this.settings.screenReaderRate,
        pitch: this.settings.screenReaderPitch,
        volume: this.settings.screenReaderVolume,
      });
      
      this.performanceStats.screenReadsCompleted++;
      
      return true;
    } catch (error) {
      console.error('朗读屏幕内容失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读屏幕内容失败: ${error.message}`,
        source: 'EnhancedAccessibilityService',
      }));
      
      return false;
    }
  }

  // 从屏幕内容中提取文本
  extractTextFromScreenContent(screenContent) {
    if (!screenContent) {
      return '';
    }
    
    // 根据屏幕内容的类型提取文本
    if (typeof screenContent === 'string') {
      return screenContent;
    } else if (Array.isArray(screenContent)) {
      return screenContent.map(item => this.extractTextFromScreenContent(item)).join(' ');
    } else if (typeof screenContent === 'object' && screenContent !== null) {
      if (screenContent.text) {
        return screenContent.text;
      } else if (screenContent.title) {
        return screenContent.title;
      } else if (screenContent.label) {
        return screenContent.label;
      } else {
        // 递归提取对象中的文本
        const textParts = [];
        for (const key in screenContent) {
          if (typeof screenContent[key] === 'string') {
            textParts.push(screenContent[key]);
          } else if (typeof screenContent[key] === 'object' || Array.isArray(screenContent[key])) {
            const nestedText = this.extractTextFromScreenContent(screenContent[key]);
            if (nestedText) {
              textParts.push(nestedText);
            }
          }
        }
        return textParts.join(' ');
      }
    }
    
    return '';
  }

  // 自动朗读通知
  async autoReadNotification(notification) {
    try {
      if (!this.settings.autoReadNotifications || !this.isScreenReaderEnabled) {
        return false;
      }
      
      const text = this.extractTextFromScreenContent(notification);
      if (!text || text.trim() === '') {
        return false;
      }
      
      await this.speak(text, {
        rate: this.settings.screenReaderRate,
        pitch: this.settings.screenReaderPitch,
        volume: this.settings.screenReaderVolume,
      });
      
      return true;
    } catch (error) {
      console.error('自动朗读通知失败:', error);
      return false;
    }
  }

  // 自动朗读消息
  async autoReadMessage(message) {
    try {
      if (!this.settings.autoReadMessages || !this.isScreenReaderEnabled) {
        return false;
      }
      
      const text = this.extractTextFromScreenContent(message);
      if (!text || text.trim() === '') {
        return false;
      }
      
      await this.speak(text, {
        rate: this.settings.screenReaderRate,
        pitch: this.settings.screenReaderPitch,
        volume: this.settings.screenReaderVolume,
      });
      
      return true;
    } catch (error) {
      console.error('自动朗读消息失败:', error);
      return false;
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      // 更新状态
      if ('enhancedMode' in newSettings) {
        this.isEnhancedModeEnabled = newSettings.enhancedMode;
      }
      if ('voiceControl' in newSettings) {
        this.isVoiceControlEnabled = newSettings.voiceControl;
      }
      if ('screenReader' in newSettings) {
        this.isScreenReaderEnabled = newSettings.screenReader;
      }
      if ('loversMessage' in newSettings) {
        this.isLoversMessageEnabled = newSettings.loversMessage;
        if (newSettings.loversMessage) {
          loversMessageService.startRandomMessaging({
            interval: this.settings.loversMessageInterval,
            enabled: true,
          });
        } else {
          loversMessageService.stopRandomMessaging();
        }
      }
      if ('loversMessageInterval' in newSettings && this.isLoversMessageEnabled) {
        loversMessageService.startRandomMessaging({
          interval: newSettings.loversMessageInterval,
          enabled: true,
        });
      }
      
      console.log('增强无障碍设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍设置已更新',
        source: 'EnhancedAccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新增强无障碍设置失败:', error);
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
      return {
        isInitialized: this.isInitialized,
        isEnhancedModeEnabled: this.isEnhancedModeEnabled,
        isVoiceControlEnabled: this.isVoiceControlEnabled,
        isScreenReaderEnabled: this.isScreenReaderEnabled,
        isLoversMessageEnabled: this.isLoversMessageEnabled,
        settings: this.settings,
        performanceStats: this.performanceStats,
        loversMessageStatus: loversMessageService.getStatus(),
      };
    } catch (error) {
      console.error('检查增强无障碍服务状态失败:', error);
      return {
        isInitialized: false,
        isEnhancedModeEnabled: false,
        isVoiceControlEnabled: false,
        isScreenReaderEnabled: false,
        isLoversMessageEnabled: false,
        settings: this.settings,
        performanceStats: this.performanceStats,
        loversMessageStatus: null,
      };
    }
  }

  // 获取性能统计信息
  getPerformanceStats() {
    return this.performanceStats;
  }

  // 重置性能统计信息
  resetPerformanceStats() {
    this.performanceStats = {
      voiceCommandsProcessed: 0,
      screenReadsCompleted: 0,
      loversMessagesSent: 0,
      accessibilityEventsHandled: 0,
      errorCount: 0,
    };
  }

  // 加载学习数据
  async loadLearningData() {
    try {
      const learningDataJson = await AsyncStorage.getItem('accessibilityLearningData');
      if (learningDataJson) {
        this.learningData = JSON.parse(learningDataJson);
        // 限制学习数据大小
        if (this.learningData.length > this.settings.maxLearningDataSize) {
          this.learningData = this.learningData.slice(-this.settings.maxLearningDataSize);
        }
      }
      console.log('学习数据加载完成，共', this.learningData.length, '条');
    } catch (error) {
      console.error('加载学习数据失败:', error);
      this.learningData = [];
    }
  }

  // 保存学习数据
  async saveLearningData() {
    try {
      // 限制学习数据大小
      if (this.learningData.length > this.settings.maxLearningDataSize) {
        this.learningData = this.learningData.slice(-this.settings.maxLearningDataSize);
      }
      await AsyncStorage.setItem('accessibilityLearningData', JSON.stringify(this.learningData));
      console.log('学习数据保存完成');
    } catch (error) {
      console.error('保存学习数据失败:', error);
    }
  }

  // 启用自动操作模式
  async enableAutoOperation() {
    try {
      // 检查是否有学习数据
      if (this.learningData.length === 0) {
        console.warn('无可用学习数据，请先开启学习模式');
        return {
          success: false,
          message: '无可用学习数据，请先开启学习模式',
        };
      }

      await this.saveSettings({ autoOperation: true });
      this.isAutoOperationEnabled = true;

      console.log('自动操作模式已启用');

      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '自动操作模式已启用',
        source: 'EnhancedAccessibilityService',
      }));

      return {
        success: true,
        message: '自动操作模式已启用',
      };
    } catch (error) {
      console.error('启用自动操作模式失败:', error);
      return {
        success: false,
        message: '启用自动操作模式失败',
      };
    }
  }

  // 禁用自动操作模式
  async disableAutoOperation() {
    try {
      await this.saveSettings({ autoOperation: false });
      this.isAutoOperationEnabled = false;

      console.log('自动操作模式已禁用');

      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '自动操作模式已禁用',
        source: 'EnhancedAccessibilityService',
      }));

      return true;
    } catch (error) {
      console.error('禁用自动操作模式失败:', error);
      return false;
    }
  }

  // 启用学习模式
  async enableLearningMode() {
    try {
      await this.saveSettings({ learningMode: true });
      this.isLearningModeEnabled = true;

      // 开始学习会话
      this.startLearningSession();

      console.log('学习模式已启用');

      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '学习模式已启用',
        source: 'EnhancedAccessibilityService',
      }));

      return true;
    } catch (error) {
      console.error('启用学习模式失败:', error);
      return false;
    }
  }

  // 禁用学习模式
  async disableLearningMode() {
    try {
      await this.saveSettings({ learningMode: false });
      this.isLearningModeEnabled = false;

      // 结束学习会话
      this.endLearningSession();

      console.log('学习模式已禁用');

      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '学习模式已禁用',
        source: 'EnhancedAccessibilityService',
      }));

      return true;
    } catch (error) {
      console.error('禁用学习模式失败:', error);
      return false;
    }
  }

  // 开始学习会话
  startLearningSession() {
    this.currentLearningSession = {
      id: Date.now().toString(),
      startTime: new Date().toISOString(),
      data: [],
    };

    console.log('学习会话已开始');
  }

  // 结束学习会话
  async endLearningSession() {
    if (this.currentLearningSession) {
      // 合并学习数据
      this.learningData.push(...this.currentLearningSession.data);
      await this.saveLearningData();

      this.performanceStats.learningSessionsCompleted++;

      console.log('学习会话已结束，收集了', this.currentLearningSession.data.length, '条数据');
      this.currentLearningSession = null;
    }
  }

  // 记录学习数据
  async recordLearningData(data) {
    if (!this.isLearningModeEnabled || !this.currentLearningSession) {
      return;
    }

    const learningItem = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      type: data.type,
      data: data,
      behaviorType: this.settings.behaviorType,
    };

    this.currentLearningSession.data.push(learningItem);

    // 定期保存学习数据
    if (this.currentLearningSession.data.length % 10 === 0) {
      await this.saveLearningData();
    }
  }

  // 学习用户点击行为
  async learnUserClick(x, y, duration = 0) {
    await this.recordLearningData({
      type: 'click',
      x: x,
      y: y,
      duration: duration,
      randomness: this.settings.randomnessEnabled ? Math.random() * 0.1 : 0,
      jitter: this.settings.jitterEnabled ? Math.random() * 2 - 1 : 0,
    });
  }

  // 学习用户滑动行为
  async learnUserSwipe(startX, startY, endX, endY, duration) {
    await this.recordLearningData({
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

  // 学习用户输入行为
  async learnUserInput(text) {
    await this.recordLearningData({
      type: 'input',
      text: text,
      timestamp: new Date().toISOString(),
    });
  }

  // 执行自动操作
  async executeAutoOperation() {
    try {
      if (!this.isAutoOperationEnabled) {
        console.warn('自动操作模式未启用');
        return false;
      }

      if (this.learningData.length === 0) {
        console.warn('无可用学习数据');
        return false;
      }

      // 随机选择一个操作
      const randomIndex = Math.floor(Math.random() * this.learningData.length);
      const operation = this.learningData[randomIndex];

      // 执行操作
      await this.performOperation(operation);

      this.performanceStats.autoOperationsExecuted++;

      console.log('自动操作执行完成:', operation.type);
      return true;
    } catch (error) {
      console.error('执行自动操作失败:', error);
      return false;
    }
  }

  // 执行具体操作
  async performOperation(operation) {
    try {
      console.log('开始执行操作:', operation.type);
      
      // 检查操作数据有效性
      if (!operation.data) {
        console.warn('操作数据无效:', operation);
        return false;
      }
      
      let success = false;
      
      switch (operation.type) {
        case 'click':
          // 执行点击操作
          success = await this.performClick(operation.data.x, operation.data.y);
          break;
        case 'swipe':
          // 执行滑动操作
          success = await this.performSwipe(
            operation.data.startX, operation.data.startY, 
            operation.data.endX, operation.data.endY, 
            operation.data.duration || 500
          );
          break;
        case 'input':
          // 执行输入操作
          success = await this.performInput(operation.data.text);
          break;
        default:
          console.warn('未知操作类型:', operation.type);
          success = false;
      }
      
      if (success) {
        console.log('操作执行成功:', operation.type);
        // 记录成功操作
        this.logOperation(operation.type, 'success');
      } else {
        console.warn('操作执行失败:', operation.type);
        // 记录失败操作
        this.logOperation(operation.type, 'failure');
      }
      
      return success;
    } catch (error) {
      console.error('执行操作失败:', error);
      // 记录错误
      this.logOperation(operation.type, 'error', error.message);
      return false;
    }
  }

  // 执行点击操作
  async performClick(x, y) {
    try {
      console.log('执行点击操作:', x, y);
      
      if (Platform.OS === 'android') {
        // 在Android上，尝试使用无障碍服务执行点击
        try {
          // 这里需要原生模块实现
          // 示例: return await NativeModules.AccessibilityManager.performClick(x, y);
          console.log('Android点击操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生点击操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateClick(x, y);
        }
      } else if (Platform.OS === 'ios') {
        // 在iOS上，尝试使用原生模块执行点击
        try {
          // 示例: return await NativeModules.AccessibilityManager.performClick(x, y);
          console.log('iOS点击操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生点击操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateClick(x, y);
        }
      } else {
        // 在Web上，使用模拟实现
        return this.simulateClick(x, y);
      }
    } catch (error) {
      console.error('点击操作失败:', error);
      return false;
    }
  }

  // 执行滑动操作
  async performSwipe(startX, startY, endX, endY, duration = 500) {
    try {
      console.log('执行滑动操作:', startX, startY, '->', endX, endY, '持续时间:', duration);
      
      if (Platform.OS === 'android') {
        // 在Android上，尝试使用无障碍服务执行滑动
        try {
          // 示例: return await NativeModules.AccessibilityManager.performSwipe(startX, startY, endX, endY, duration);
          console.log('Android滑动操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生滑动操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateSwipe(startX, startY, endX, endY, duration);
        }
      } else if (Platform.OS === 'ios') {
        // 在iOS上，尝试使用原生模块执行滑动
        try {
          // 示例: return await NativeModules.AccessibilityManager.performSwipe(startX, startY, endX, endY, duration);
          console.log('iOS滑动操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生滑动操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateSwipe(startX, startY, endX, endY, duration);
        }
      } else {
        // 在Web上，使用模拟实现
        return this.simulateSwipe(startX, startY, endX, endY, duration);
      }
    } catch (error) {
      console.error('滑动操作失败:', error);
      return false;
    }
  }

  // 执行输入操作
  async performInput(text) {
    try {
      console.log('执行输入操作:', text);
      
      if (Platform.OS === 'android') {
        // 在Android上，尝试使用无障碍服务执行输入
        try {
          // 示例: return await NativeModules.AccessibilityManager.performInput(text);
          console.log('Android输入操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生输入操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateInput(text);
        }
      } else if (Platform.OS === 'ios') {
        // 在iOS上，尝试使用原生模块执行输入
        try {
          // 示例: return await NativeModules.AccessibilityManager.performInput(text);
          console.log('iOS输入操作执行（模拟）');
          return true;
        } catch (nativeError) {
          console.warn('原生输入操作失败，使用模拟实现:', nativeError);
          // 回退到模拟实现
          return this.simulateInput(text);
        }
      } else {
        // 在Web上，使用模拟实现
        return this.simulateInput(text);
      }
    } catch (error) {
      console.error('输入操作失败:', error);
      return false;
    }
  }

  // 模拟点击操作（用于测试和无原生模块时）
  async simulateClick(x, y) {
    try {
      console.log('模拟点击操作:', x, y);
      // 这里可以添加一些视觉反馈，比如在界面上显示点击效果
      // 等待一段时间模拟操作执行
      await new Promise(resolve => setTimeout(resolve, 100));
      return true;
    } catch (error) {
      console.error('模拟点击操作失败:', error);
      return false;
    }
  }

  // 模拟滑动操作（用于测试和无原生模块时）
  async simulateSwipe(startX, startY, endX, endY, duration) {
    try {
      console.log('模拟滑动操作:', startX, startY, '->', endX, endY, '持续时间:', duration);
      // 等待指定时间模拟滑动过程
      await new Promise(resolve => setTimeout(resolve, duration));
      return true;
    } catch (error) {
      console.error('模拟滑动操作失败:', error);
      return false;
    }
  }

  // 模拟输入操作（用于测试和无原生模块时）
  async simulateInput(text) {
    try {
      console.log('模拟输入操作:', text);
      // 等待一段时间模拟输入过程
      await new Promise(resolve => setTimeout(resolve, text.length * 50)); // 每个字符50ms
      return true;
    } catch (error) {
      console.error('模拟输入操作失败:', error);
      return false;
    }
  }

  // 记录操作
  logOperation(type, status, errorMessage = null) {
    try {
      const logEntry = {
        type,
        status,
        timestamp: new Date().toISOString(),
        error: errorMessage
      };
      
      // 记录到操作日志
      this.operationLogs.push(logEntry);
      
      // 限制日志大小
      if (this.operationLogs.length > 1000) {
        this.operationLogs = this.operationLogs.slice(-1000);
      }
      
      // 记录到Redux
      store.dispatch(addLog({
        level: status === 'error' ? 'error' : status === 'failure' ? 'warn' : 'info',
        message: `操作${status === 'success' ? '成功' : status === 'failure' ? '失败' : '错误'}: ${type}${errorMessage ? ` - ${errorMessage}` : ''}`,
        source: 'EnhancedAccessibilityService',
        details: logEntry
      }));
    } catch (error) {
      console.error('记录操作日志失败:', error);
    }
  }

  // 获取学习数据统计
  getLearningDataStats() {
    const stats = {
      totalCount: this.learningData.length,
      clickCount: this.learningData.filter(item => item.type === 'click').length,
      swipeCount: this.learningData.filter(item => item.type === 'swipe').length,
      inputCount: this.learningData.filter(item => item.type === 'input').length,
      lastUpdated: this.learningData.length > 0 ? this.learningData[this.learningData.length - 1].timestamp : null,
    };

    return stats;
  }

  // 清空学习数据
  async clearLearningData() {
    try {
      this.learningData = [];
      await AsyncStorage.removeItem('accessibilityLearningData');
      console.log('学习数据已清空');
      return true;
    } catch (error) {
      console.error('清空学习数据失败:', error);
      return false;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止朗读
      await this.stopSpeaking();

      // 结束学习会话
      await this.endLearningSession();

      console.log('增强无障碍服务资源已清理');
    } catch (error) {
      console.error('清理增强无障碍服务资源失败:', error);
    }
  }
}

// 导出单例
export const enhancedAccessibilityService = new EnhancedAccessibilityService();
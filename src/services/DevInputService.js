import { Platform, Alert } from 'react-native';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { doudouService } from './index';

export class DevInputService {
  constructor() {
    this.isInitialized = false;
    this.isRecording = false;
    this.currentRecording = null;
    this.speechRecognizer = null;
    this.settings = {
      voiceInputEnabled: true,
      textInputEnabled: true,
      autoCorrectEnabled: true,
      codeSuggestionsEnabled: true,
      ideaCompilationEnabled: true,
      voiceRecognitionLanguage: 'zh-CN',
      speechRate: 0.9,
      pitch: 1.0,
      volume: 1.0,
      maxInputLength: 5000,
      autoSaveEnabled: true,
      saveInterval: 30000, // 30秒
    };
    this.inputHistory = [];
    this.compilationHistory = [];
    this.currentInput = '';
    this.saveTimer = null;
  }

  async initialize() {
    try {
      console.log('初始化开发者输入服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载历史记录
      await this.loadHistory();
      
      // 初始化语音设置
      await this.initializeVoiceSettings();
      
      // 启动自动保存计时器
      this.startAutoSaveTimer();
      
      this.isInitialized = true;
      console.log('开发者输入服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '开发者输入服务初始化完成',
        source: 'DevInputService',
      }));
      
      return true;
    } catch (error) {
      console.error('开发者输入服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开发者输入服务初始化失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('devInputSettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载开发者输入设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('devInputSettings', JSON.stringify(this.settings));
      
      console.log('开发者输入设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存开发者输入设置失败:', error);
      return false;
    }
  }

  async loadHistory() {
    try {
      const inputHistoryJson = await AsyncStorage.getItem('devInputHistory');
      if (inputHistoryJson) {
        this.inputHistory = JSON.parse(inputHistoryJson);
      }
      
      const compilationHistoryJson = await AsyncStorage.getItem('devCompilationHistory');
      if (compilationHistoryJson) {
        this.compilationHistory = JSON.parse(compilationHistoryJson);
      }
      
      console.log(`加载了 ${this.inputHistory.length} 条输入历史和 ${this.compilationHistory.length} 条编译历史`);
    } catch (error) {
      console.error('加载历史记录失败:', error);
    }
  }

  async saveHistory() {
    try {
      // 限制历史记录的数量
      if (this.inputHistory.length > 100) {
        this.inputHistory = this.inputHistory.slice(-100);
      }
      
      if (this.compilationHistory.length > 50) {
        this.compilationHistory = this.compilationHistory.slice(-50);
      }
      
      await AsyncStorage.setItem('devInputHistory', JSON.stringify(this.inputHistory));
      await AsyncStorage.setItem('devCompilationHistory', JSON.stringify(this.compilationHistory));
      
      console.log(`保存了 ${this.inputHistory.length} 条输入历史和 ${this.compilationHistory.length} 条编译历史`);
    } catch (error) {
      console.error('保存历史记录失败:', error);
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

  startAutoSaveTimer() {
    if (this.saveTimer) {
      clearInterval(this.saveTimer);
    }
    
    this.saveTimer = setInterval(async () => {
      if (this.settings.autoSaveEnabled && this.currentInput) {
        await this.saveCurrentInput();
      }
    }, this.settings.saveInterval);
  }

  async saveCurrentInput() {
    try {
      if (!this.currentInput) return;
      
      const inputItem = {
        id: Date.now().toString(),
        text: this.currentInput,
        timestamp: new Date().toISOString(),
        type: 'unsaved',
      };
      
      this.inputHistory.push(inputItem);
      await this.saveHistory();
      
      console.log('当前输入已自动保存');
    } catch (error) {
      console.error('保存当前输入失败:', error);
    }
  }

  // 开始语音录制
  async startVoiceRecording() {
    try {
      if (!this.settings.voiceInputEnabled) {
        Alert.alert('错误', '语音输入功能未启用');
        return false;
      }
      
      if (this.isRecording) {
        console.warn('已经在录制中');
        return false;
      }
      
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要音频权限', '请在系统设置中启用音频权限，以使用语音输入功能。');
        return false;
      }
      
      // 准备录音
      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };
      
      const { recording } = await Audio.Recording.createAsync(recordingOptions);
      
      this.isRecording = true;
      this.currentRecording = recording;
      
      console.log('开始语音录制');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '开始语音录制',
        source: 'DevInputService',
      }));
      
      return true;
    } catch (error) {
      console.error('开始语音录制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始语音录制失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return false;
    }
  }

  // 停止语音录制
  async stopVoiceRecording() {
    try {
      if (!this.isRecording || !this.currentRecording) {
        console.warn('没有正在进行的录制');
        return null;
      }
      
      this.isRecording = false;
      await this.currentRecording.stopAndUnloadAsync();
      const uri = this.currentRecording.getURI();
      
      this.currentRecording = null;
      
      console.log('停止语音录制，保存路径:', uri);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `停止语音录制，保存路径: ${uri}`,
        source: 'DevInputService',
      }));
      
      // 这里可以添加语音识别逻辑
      // 由于模拟环境，我们直接返回录制的URI
      return uri;
    } catch (error) {
      console.error('停止语音录制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止语音录制失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      this.isRecording = false;
      this.currentRecording = null;
      
      return null;
    }
  }

  // 处理语音输入
  async processVoiceInput(audioUri) {
    try {
      console.log('处理语音输入:', audioUri);
      
      // 这里应该使用语音识别API将音频转换为文本
      // 由于模拟环境，我们使用模拟文本
      const mockText = '实现一个React Native组件，支持图片和视频内容的显示和操作，添加长按菜单功能';
      
      // 保存到输入历史
      const inputItem = {
        id: Date.now().toString(),
        text: mockText,
        audioUri: audioUri,
        timestamp: new Date().toISOString(),
        type: 'voice',
      };
      
      this.inputHistory.push(inputItem);
      this.currentInput = mockText;
      
      // 自动纠错
      if (this.settings.autoCorrectEnabled) {
        const correctedText = await this.autoCorrectText(mockText);
        if (correctedText !== mockText) {
          this.currentInput = correctedText;
          inputItem.correctedText = correctedText;
        }
      }
      
      await this.saveHistory();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `处理语音输入完成，识别文本: ${mockText.substring(0, 50)}${mockText.length > 50 ? '...' : ''}`,
        source: 'DevInputService',
      }));
      
      return {
        success: true,
        text: this.currentInput,
        originalText: mockText,
        audioUri: audioUri,
      };
    } catch (error) {
      console.error('处理语音输入失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `处理语音输入失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 处理文字输入
  async processTextInput(text) {
    try {
      if (!this.settings.textInputEnabled) {
        Alert.alert('错误', '文字输入功能未启用');
        return false;
      }
      
      console.log('处理文字输入:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      
      // 检查输入长度
      if (text.length > this.settings.maxInputLength) {
        Alert.alert('错误', `输入长度超过限制（最大${this.settings.maxInputLength}字符）`);
        return false;
      }
      
      // 保存到输入历史
      const inputItem = {
        id: Date.now().toString(),
        text: text,
        timestamp: new Date().toISOString(),
        type: 'text',
      };
      
      this.inputHistory.push(inputItem);
      this.currentInput = text;
      
      // 自动纠错
      if (this.settings.autoCorrectEnabled) {
        const correctedText = await this.autoCorrectText(text);
        if (correctedText !== text) {
          this.currentInput = correctedText;
          inputItem.correctedText = correctedText;
        }
      }
      
      await this.saveHistory();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `处理文字输入完成，文本长度: ${text.length}`,
        source: 'DevInputService',
      }));
      
      return {
        success: true,
        text: this.currentInput,
        originalText: text,
      };
    } catch (error) {
      console.error('处理文字输入失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `处理文字输入失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 自动纠错
  async autoCorrectText(text) {
    try {
      if (!this.settings.autoCorrectEnabled) {
        return text;
      }
      
      console.log('开始自动纠错');
      
      // 使用豆包服务进行文本纠错
      const correctedText = await doudouService.correctText(text);
      
      console.log('自动纠错完成');
      
      return correctedText || text;
    } catch (error) {
      console.error('自动纠错失败:', error);
      return text;
    }
  }

  // 编译想法
  async compileIdea(text) {
    try {
      if (!this.settings.ideaCompilationEnabled) {
        Alert.alert('错误', '想法编译功能未启用');
        return false;
      }
      
      console.log('开始编译想法:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      
      // 使用豆包服务编译想法
      const compilationResult = await doudouService.compileIdea(text);
      
      // 保存到编译历史
      const compilationItem = {
        id: Date.now().toString(),
        originalText: text,
        compiledText: compilationResult,
        timestamp: new Date().toISOString(),
        success: true,
      };
      
      this.compilationHistory.push(compilationItem);
      await this.saveHistory();
      
      console.log('想法编译完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '想法编译完成',
        source: 'DevInputService',
      }));
      
      return {
        success: true,
        compiledText: compilationResult,
        originalText: text,
      };
    } catch (error) {
      console.error('编译想法失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `编译想法失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 获取代码建议
  async getCodeSuggestions(text) {
    try {
      if (!this.settings.codeSuggestionsEnabled) {
        Alert.alert('错误', '代码建议功能未启用');
        return false;
      }
      
      console.log('获取代码建议:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      
      // 使用豆包服务获取代码建议
      const suggestions = await doudouService.generateCodeSuggestions(text);
      
      console.log('获取代码建议完成');
      
      return {
        success: true,
        suggestions: suggestions,
      };
    } catch (error) {
      console.error('获取代码建议失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `获取代码建议失败: ${error.message}`,
        source: 'DevInputService',
      }));
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 复制到剪贴板
  async copyToClipboard(text) {
    try {
      await Clipboard.setStringAsync(text);
      
      console.log('已复制到剪贴板');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '已复制到剪贴板',
        source: 'DevInputService',
      }));
      
      return true;
    } catch (error) {
      console.error('复制到剪贴板失败:', error);
      return false;
    }
  }

  // 从剪贴板粘贴
  async pasteFromClipboard() {
    try {
      const text = await Clipboard.getStringAsync();
      
      if (!text || text.trim() === '') {
        Alert.alert('提示', '剪贴板为空');
        return null;
      }
      
      console.log('已从剪贴板粘贴');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '已从剪贴板粘贴',
        source: 'DevInputService',
      }));
      
      return text;
    } catch (error) {
      console.error('从剪贴板粘贴失败:', error);
      return null;
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      // 更新计时器
      if ('saveInterval' in newSettings) {
        this.startAutoSaveTimer();
      }
      
      console.log('开发者输入设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '开发者输入设置已更新',
        source: 'DevInputService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新开发者输入设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 获取输入历史
  getInputHistory() {
    return this.inputHistory;
  }

  // 获取编译历史
  getCompilationHistory() {
    return this.compilationHistory;
  }

  // 清空历史记录
  async clearHistory() {
    try {
      this.inputHistory = [];
      this.compilationHistory = [];
      await this.saveHistory();
      
      console.log('历史记录已清空');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '历史记录已清空',
        source: 'DevInputService',
      }));
      
      return true;
    } catch (error) {
      console.error('清空历史记录失败:', error);
      return false;
    }
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isRecording: this.isRecording,
        currentInput: this.currentInput,
        inputHistoryCount: this.inputHistory.length,
        compilationHistoryCount: this.compilationHistory.length,
        settings: this.settings,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isRecording: false,
        currentInput: '',
        inputHistoryCount: 0,
        compilationHistoryCount: 0,
        settings: this.settings,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止录音
      if (this.isRecording && this.currentRecording) {
        await this.currentRecording.stopAndUnloadAsync();
        this.isRecording = false;
        this.currentRecording = null;
      }
      
      // 清除计时器
      if (this.saveTimer) {
        clearInterval(this.saveTimer);
        this.saveTimer = null;
      }
      
      // 保存当前状态
      if (this.currentInput) {
        await this.saveCurrentInput();
      }
      
      console.log('开发者输入服务资源已清理');
    } catch (error) {
      console.error('清理开发者输入服务资源失败:', error);
    }
  }
}

// 导出单例
export const devInputService = new DevInputService();
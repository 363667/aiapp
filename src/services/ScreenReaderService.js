import { Audio } from 'expo-av';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';

export class ScreenReaderService {
  constructor() {
    this.speaking = false;
    this.currentUtterance = null;
    this.voiceOptions = [];
  }

  async initialize() {
    try {
      console.log('初始化屏幕朗读服务...');
      
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('未获得音频权限');
        // 记录警告日志
        store.dispatch(addLog({
          level: 'warn',
          message: '未获得音频权限，屏幕朗读功能可能无法正常使用',
          source: 'ScreenReaderService',
        }));
      }
      
      // 初始化音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      
      // 获取可用的语音选项
      await this.getAvailableVoices();
      
      this.isInitialized = true;
      console.log('屏幕朗读服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '屏幕朗读服务初始化完成',
        source: 'ScreenReaderService',
      }));
      
      return true;
    } catch (error) {
      console.error('屏幕朗读服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `屏幕朗读服务初始化失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 获取可用的语音选项
  async getAvailableVoices() {
    try {
      // 在实际项目中，这里应该使用平台特定的API获取可用的语音选项
      // 例如，在iOS上使用AVSpeechSynthesisVoice.speechVoices()
      // 在Android上使用TextToSpeech.getAvailableVoices()
      
      // 模拟可用的语音选项
      this.voiceOptions = [
        { id: 'zh-CN', name: '中文(中国大陆)', language: 'zh-CN' },
        { id: 'en-US', name: '英语(美国)', language: 'en-US' },
        { id: 'ja-JP', name: '日语', language: 'ja-JP' },
        { id: 'ko-KR', name: '韩语', language: 'ko-KR' },
      ];
      
      console.log('获取可用的语音选项完成，共', this.voiceOptions.length, '个选项');
    } catch (error) {
      console.error('获取可用的语音选项失败:', error);
      this.voiceOptions = [];
    }
  }

  // 朗读文本
  async speak(text, options = {}) {
    try {
      console.log('开始朗读文本:', text.substring(0, 50) + (text.length > 50 ? '...' : ''));
      
      // 停止当前的朗读
      await this.stop();
      
      // 设置朗读选项
      const defaultOptions = {
        language: 'zh-CN',
        rate: 0.9,
        pitch: 1.0,
        volume: 1.0,
      };
      
      const speakOptions = { ...defaultOptions, ...options };
      
      // 这里使用模拟的朗读过程，实际项目中需要使用平台特定的API
      // 例如，在iOS上使用AVSpeechSynthesizer
      // 在Android上使用TextToSpeech
      
      // 模拟朗读过程
      this.speaking = true;
      this.currentUtterance = {
        text,
        options: speakOptions,
        startTime: new Date().toISOString(),
      };
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `开始朗读文本: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
        source: 'ScreenReaderService',
      }));
      
      // 模拟朗读完成
      setTimeout(async () => {
        this.speaking = false;
        this.currentUtterance = null;
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: '文本朗读完成',
          source: 'ScreenReaderService',
        }));
      }, text.length * 50); // 假设每个字符需要50ms朗读时间
      
      return true;
    } catch (error) {
      console.error('朗读文本失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读文本失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 停止朗读
  async stop() {
    try {
      if (this.speaking && this.currentUtterance) {
        console.log('停止朗读');
        
        // 模拟停止朗读
        this.speaking = false;
        this.currentUtterance = null;
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: '朗读已停止',
          source: 'ScreenReaderService',
        }));
      }
      
      return true;
    } catch (error) {
      console.error('停止朗读失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止朗读失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 暂停朗读
  async pause() {
    try {
      if (this.speaking) {
        console.log('暂停朗读');
        
        // 模拟暂停朗读
        this.speaking = false;
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: '朗读已暂停',
          source: 'ScreenReaderService',
        }));
      }
      
      return true;
    } catch (error) {
      console.error('暂停朗读失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `暂停朗读失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 继续朗读
  async resume() {
    try {
      if (!this.speaking && this.currentUtterance) {
        console.log('继续朗读');
        
        // 模拟继续朗读
        this.speaking = true;
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: '朗读已继续',
          source: 'ScreenReaderService',
        }));
      }
      
      return true;
    } catch (error) {
      console.error('继续朗读失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `继续朗读失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 朗读屏幕内容
  async readScreenContent(screenContent) {
    try {
      console.log('开始朗读屏幕内容');
      
      // 提取屏幕内容的文本
      const text = this.extractTextFromScreenContent(screenContent);
      
      if (!text || text.trim() === '') {
        console.warn('屏幕内容为空，无法朗读');
        return false;
      }
      
      // 朗读提取的文本
      return await this.speak(text);
    } catch (error) {
      console.error('朗读屏幕内容失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读屏幕内容失败: ${error.message}`,
        source: 'ScreenReaderService',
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

  // 朗读剪贴板内容
  async readClipboardContent() {
    try {
      console.log('开始朗读剪贴板内容');
      
      // 获取剪贴板内容
      const clipboardContent = await Clipboard.getStringAsync();
      
      if (!clipboardContent || clipboardContent.trim() === '') {
        console.warn('剪贴板内容为空，无法朗读');
        return false;
      }
      
      // 朗读剪贴板内容
      return await this.speak(clipboardContent);
    } catch (error) {
      console.error('朗读剪贴板内容失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读剪贴板内容失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 朗读导入的文本文件
  async readTextFile(filePath) {
    try {
      console.log('开始朗读文本文件:', filePath);
      
      // 读取文件内容
      const fileContent = await FileSystem.readAsStringAsync(filePath);
      
      if (!fileContent || fileContent.trim() === '') {
        console.warn('文件内容为空，无法朗读');
        return false;
      }
      
      // 朗读文件内容
      return await this.speak(fileContent);
    } catch (error) {
      console.error('朗读文本文件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `朗读文本文件失败: ${error.message}`,
        source: 'ScreenReaderService',
      }));
      
      return false;
    }
  }

  // 获取当前朗读状态
  getSpeakingStatus() {
    return {
      speaking: this.speaking,
      currentUtterance: this.currentUtterance,
      voiceOptions: this.voiceOptions,
    };
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止当前的朗读
      await this.stop();
      console.log('屏幕朗读服务资源已清理');
    } catch (error) {
      console.error('清理屏幕朗读服务资源失败:', error);
    }
  }
}

// 导出单例
export const screenReaderService = new ScreenReaderService();

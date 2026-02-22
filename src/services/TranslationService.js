import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

export class TranslationService {
  constructor() {
    this.isInitialized = false;
    this.languages = [
      { code: 'auto', name: '自动检测' },
      { code: 'zh', name: '中文' },
      { code: 'en', name: '英语' },
      { code: 'ja', name: '日语' },
      { code: 'ko', name: '韩语' },
      { code: 'fr', name: '法语' },
      { code: 'de', name: '德语' },
      { code: 'es', name: '西班牙语' },
      { code: 'ru', name: '俄语' },
    ];
    this.defaultSourceLanguage = 'auto';
    this.defaultTargetLanguage = 'en';
    this.translationHistory = [];
    this.isTranslating = false;
    this.translationCache = new Map(); // 翻译缓存，键格式: `${sourceLanguage}:${targetLanguage}:${text}`
  }

  async initialize() {
    try {
      console.log('初始化翻译服务...');
      
      // 加载翻译设置
      await this.loadTranslationSettings();
      
      // 加载翻译历史
      await this.loadTranslationHistory();
      
      this.isInitialized = true;
      console.log('翻译服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '翻译服务初始化完成',
        source: 'TranslationService',
      }));
      
      return true;
    } catch (error) {
      console.error('翻译服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `翻译服务初始化失败: ${error.message}`,
        source: 'TranslationService',
      }));
      
      return false;
    }
  }

  async loadTranslationSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('translationSettings');
      if (settingsJson) {
        const settings = JSON.parse(settingsJson);
        this.defaultSourceLanguage = settings.sourceLanguage || this.defaultSourceLanguage;
        this.defaultTargetLanguage = settings.targetLanguage || this.defaultTargetLanguage;
      }
    } catch (error) {
      console.error('加载翻译设置失败:', error);
    }
  }

  async saveTranslationSettings() {
    try {
      const settings = {
        sourceLanguage: this.defaultSourceLanguage,
        targetLanguage: this.defaultTargetLanguage,
      };
      await AsyncStorage.setItem('translationSettings', JSON.stringify(settings));
    } catch (error) {
      console.error('保存翻译设置失败:', error);
    }
  }

  async loadTranslationHistory() {
    try {
      const historyJson = await AsyncStorage.getItem('translationHistory');
      if (historyJson) {
        this.translationHistory = JSON.parse(historyJson);
      }
    } catch (error) {
      console.error('加载翻译历史失败:', error);
    }
  }

  async saveTranslationHistory() {
    try {
      // 只保存最近50条历史记录
      const trimmedHistory = this.translationHistory.slice(0, 50);
      await AsyncStorage.setItem('translationHistory', JSON.stringify(trimmedHistory));
    } catch (error) {
      console.error('保存翻译历史失败:', error);
    }
  }

  // 获取支持的语言列表
  getSupportedLanguages() {
    return this.languages;
  }

  // 设置默认源语言
  setDefaultSourceLanguage(languageCode) {
    this.defaultSourceLanguage = languageCode;
    this.saveTranslationSettings();
  }

  // 设置默认目标语言
  setDefaultTargetLanguage(languageCode) {
    this.defaultTargetLanguage = languageCode;
    this.saveTranslationSettings();
  }

  // 实时翻译文本
  async translateText(text, sourceLanguage = this.defaultSourceLanguage, targetLanguage = this.defaultTargetLanguage) {
    try {
      if (!text || !text.trim()) {
        return { success: false, message: '请输入要翻译的文本', translation: '' };
      }
      
      // 检查缓存
      const cacheKey = `${sourceLanguage}:${targetLanguage}:${text}`;
      if (this.translationCache.has(cacheKey)) {
        const cachedTranslation = this.translationCache.get(cacheKey);
        
        // 添加到翻译历史
        const historyItem = {
          id: Date.now(),
          sourceText: text,
          translatedText: cachedTranslation,
          sourceLanguage,
          targetLanguage,
          timestamp: new Date().toISOString(),
        };
        
        this.translationHistory.unshift(historyItem);
        await this.saveTranslationHistory();
        
        return { success: true, message: '翻译成功', translation: cachedTranslation };
      }
      
      this.isTranslating = true;
      
      // 模拟翻译过程
      // 实际应用中，这里应该调用真实的翻译API
      await new Promise(resolve => setTimeout(resolve, 300)); // 减少模拟延迟，提高响应速度
      
      // 模拟翻译结果
      let translation = '';
      
      if (targetLanguage === 'en' && sourceLanguage !== 'en') {
        // 模拟中文到英文的翻译
        if (text.includes('你好')) translation = text.replace('你好', 'Hello');
        if (text.includes('谢谢')) translation = text.replace('谢谢', 'Thank you');
        if (text.includes('再见')) translation = text.replace('再见', 'Goodbye');
        if (text.includes('我爱你')) translation = text.replace('我爱你', 'I love you');
        if (text.includes('中国')) translation = text.replace('中国', 'China');
        if (!translation) translation = `[Translated to English]: ${text}`;
      } else if (targetLanguage === 'zh' && sourceLanguage !== 'zh') {
        // 模拟英文到中文的翻译
        if (text.includes('Hello')) translation = text.replace('Hello', '你好');
        if (text.includes('Thank you')) translation = text.replace('Thank you', '谢谢');
        if (text.includes('Goodbye')) translation = text.replace('Goodbye', '再见');
        if (text.includes('I love you')) translation = text.replace('I love you', '我爱你');
        if (text.includes('China')) translation = text.replace('China', '中国');
        if (!translation) translation = `[翻译到中文]: ${text}`;
      } else {
        // 其他语言对的翻译
        translation = `[Translated from ${sourceLanguage} to ${targetLanguage}]: ${text}`;
      }
      
      // 缓存翻译结果
      this.translationCache.set(cacheKey, translation);
      
      // 添加到翻译历史
      const historyItem = {
        id: Date.now(),
        sourceText: text,
        translatedText: translation,
        sourceLanguage,
        targetLanguage,
        timestamp: new Date().toISOString(),
      };
      
      this.translationHistory.unshift(historyItem);
      await this.saveTranslationHistory();
      
      this.isTranslating = false;
      
      return { success: true, message: '翻译成功', translation };
    } catch (error) {
      console.error('翻译失败:', error);
      
      this.isTranslating = false;
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `翻译失败: ${error.message}`,
        source: 'TranslationService',
      }));
      
      return { success: false, message: `翻译失败: ${error.message}`, translation: '' };
    }
  }

  // 获取翻译历史
  getTranslationHistory() {
    return this.translationHistory;
  }

  // 清除翻译历史
  async clearTranslationHistory() {
    try {
      this.translationHistory = [];
      await AsyncStorage.removeItem('translationHistory');
      
      return { success: true, message: '翻译历史已清除' };
    } catch (error) {
      console.error('清除翻译历史失败:', error);
      
      return { success: false, message: `清除翻译历史失败: ${error.message}` };
    }
  }

  // 检查是否正在翻译
  getIsTranslating() {
    return this.isTranslating;
  }

  // 获取默认语言设置
  getDefaultLanguages() {
    return {
      sourceLanguage: this.defaultSourceLanguage,
      targetLanguage: this.defaultTargetLanguage,
    };
  }
}

// 导出单例
export const translationService = new TranslationService();
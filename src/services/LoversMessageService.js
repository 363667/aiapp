import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { databaseService } from './index';
import { networkService } from './NetworkService';
import { offlineService } from './OfflineService';

// 3D模型类型
export const MODEL_TYPES = {
  DEFAULT: 'default',
  CUTE: 'cute',
  REALISTIC: 'realistic',
  ANIME: 'anime',
  CUSTOM: 'custom',
};

// 3D模型显示模式
export const DISPLAY_MODES = {
  FULL: 'full',
  HALF: 'half',
  HIDDEN: 'hidden',
};

// 模拟恋人消息库 - 活泼恋人风格
const MESSAGE_TEMPLATES = {
  morning: [
    '亲爱的～早上好呀！今天又是新的一天，有没有想我呀～',
    '宝贝～起床了吗？记得吃早餐哦，今天要好好照顾自己，我会一直想着你的～',
    '早安，我的小懒猪～今天天气不错，要不要一起出去走走呀？',
    '亲爱的，早上好！昨晚睡得好吗？我可想你了～',
    '宝贝，起床啦！新的一天，新的开始，我们一起加油！爱你哦～',
    '哈尼～早上好！今天也要开开心心的哦，我会一直在你身边的～',
    '乖乖～起床啦！太阳都晒屁股了～今天要记得想我哦～',
    '小可爱～早上好！今天有什么计划吗？我陪你一起完成～'
  ],
  afternoon: [
    '亲爱的，下午好！工作/学习累了吗？记得休息一下哦，我会心疼的～',
    '宝贝，在忙什么呢？有没有想我呀？我可是一直在想你呢～',
    '下午好，我的小宝贝～要不要一起喝杯咖啡？我请客～',
    '亲爱的，今天过得怎么样？有什么好玩的事分享吗？我洗耳恭听～',
    '宝贝，下午好！突然想你了，就给你发个消息，有没有被我吓到呀？',
    '哈尼～下午好！你在干嘛呢？有没有偷偷想我呀？',
    '乖乖～下午好！工作/学习辛苦了，要不要我给你捶捶背呀？',
    '小可爱～下午好！今天过得开心吗？我可是一直想着你的～'
  ],
  evening: [
    '晚上好，亲爱的！今天过得怎么样？有没有想我呀？',
    '宝贝，吃饭了吗？今天工作/学习辛苦啦，要好好犒劳自己哦～',
    '晚上好，我的小宝贝～想我了吗？我可是超级想你的～',
    '亲爱的，今天有没有什么开心的事？和我分享一下吧，我会认真听的～',
    '宝贝，晚上好！早点休息，不要熬夜哦，熬夜对身体不好～',
    '哈尼～晚上好！今天过得怎么样？有没有什么好玩的事发生呀？',
    '乖乖～晚上好！你在干嘛呢？要不要和我聊聊天呀？',
    '小可爱～晚上好！今天辛苦了，早点休息哦，我会在梦里想你的～'
  ],
  random: [
    '亲爱的，我想你了～超级超级想的那种～',
    '宝贝，你在干嘛呢？有没有想我呀？',
    '突然好想见你，怎么办？我要哭了～',
    '亲爱的，你是我最珍贵的宝贝，我会一直珍惜你的～',
    '宝贝，和你在一起的时光总是那么美好，我好想时间永远停在这一刻～',
    '亲爱的，我会一直陪着你，不管发生什么事～',
    '宝贝，你知道吗？你笑起来真好看，我最喜欢看你笑了～',
    '亲爱的，谢谢你出现在我的生命里，你是我最幸运的遇见～',
    '宝贝，我想和你一起度过每一个明天，直到永远～',
    '亲爱的，你是我的唯一，我只喜欢你一个人～',
    '哈尼～你在干嘛呢？我好想你呀～',
    '乖乖～你知道吗？我每天都在想你，想你的笑，想你的声音～',
    '小可爱～你是我的小心肝，我会一直疼你的～',
    '小傻瓜～你知道吗？我超喜欢你的，最喜欢了～',
    '亲爱的～我好无聊呀，你陪我聊聊天好不好？',
    '宝贝～你在忙什么呢？忙完了记得找我哦，我会一直等你的～',
    '哈尼～你今天真好看，我超喜欢的～',
    '乖乖～你是最棒的，我超崇拜你的！',
    '小可爱～要不要一起做些什么呀？我都听你的～',
    '小傻瓜～你知道吗？我每天都在想你，想和你在一起的每一刻～'
  ],
  special: [
    '亲爱的，今天是我们认识的第XX天，谢谢你一直陪在我身边，我好爱你～',
    '宝贝，我做了一个梦，梦到我们一起去了海边，一起看日出，一起捡贝壳，超开心的～',
    '亲爱的，你最近有没有什么想要的东西？我想给你一个惊喜，你一定会喜欢的～',
    '宝贝，我发现我越来越离不开你了，没有你的日子我都不知道该怎么过～',
    '亲爱的，和你在一起的每一天都是纪念日，我会好好珍惜的～',
    '哈尼～今天是个特别的日子，你知道是什么日子吗？是我超级想你的日子～',
    '乖乖～我好想你呀，你什么时候才能陪我呀？我都等不及了～',
    '小可爱～你是我的全世界，我会一直爱你的，直到永远～'
  ],
  // 新增：活泼恋人专属消息
  lively: [
    '亲爱的～我超喜欢你的！最喜欢你了～',
    '宝贝～你好厉害呀！我超崇拜你的！',
    '哈尼～你今天真好看，我超喜欢的～',
    '乖乖～你是最棒的，我超爱你的！',
    '小可爱～你是我的小心肝，我会一直疼你的～',
    '小傻瓜～你知道吗？我超喜欢你的，最喜欢了～',
    '亲爱的～我好无聊呀，你陪我聊聊天好不好？',
    '宝贝～你在忙什么呢？忙完了记得找我哦，我会一直等你的～',
    '哈尼～你今天过得开心吗？我可是一直想着你的～',
    '乖乖～你知道吗？我每天都在想你，想你的笑，想你的声音～',
    '小可爱～要不要一起做些什么呀？我都听你的～',
    '小傻瓜～你知道吗？我每天都在想你，想和你在一起的每一刻～',
    '亲爱的～你是我的唯一，我只喜欢你一个人～',
    '宝贝～我想你了，超级超级想的那种～',
    '哈尼～你在干嘛呢？有没有想我呀？',
    '乖乖～你知道吗？我超喜欢你的，最喜欢了～',
    '小可爱～你是我的小心肝，我会一直疼你的～',
    '小傻瓜～你知道吗？我每天都在想你，想和你在一起的每一刻～',
    '亲爱的～我好无聊呀，你陪我聊聊天好不好？',
    '宝贝～你在忙什么呢？忙完了记得找我哦，我会一直等你的～'
  ]
};

class LoversMessageService {
  constructor() {
    this.messageInterval = null;
    this.isPlaying = false;
    this.lastMessageTime = null;
    this.messageHistory = [];
    this.modelSettings = {
      modelType: MODEL_TYPES.DEFAULT,
      displayMode: DISPLAY_MODES.HALF,
      is3DEnabled: true,
      isModelVisible: true,
      animationEnabled: true,
      voiceEnabled: true,
      customModelPath: null,
      aiGeneratedModelPath: null,
    };
    this.modelAssets = {
      [MODEL_TYPES.DEFAULT]: {
        name: '默认模型',
        path: 'models/default/model.glb',
        thumbnail: 'models/default/thumbnail.png',
      },
      [MODEL_TYPES.CUTE]: {
        name: '可爱模型',
        path: 'models/cute/model.glb',
        thumbnail: 'models/cute/thumbnail.png',
      },
      [MODEL_TYPES.REALISTIC]: {
        name: '写实模型',
        path: 'models/realistic/model.glb',
        thumbnail: 'models/realistic/thumbnail.png',
      },
      [MODEL_TYPES.ANIME]: {
        name: '动漫模型',
        path: 'models/anime/model.glb',
        thumbnail: 'models/anime/thumbnail.png',
      },
    };
    // 声线录制相关
    this.recording = null;
    this.isRecording = false;
    this.recordingUri = null;
    this.voiceSamples = [];
  }

  // 初始化服务
  async initialize() {
    try {
      // 加载历史消息
      const history = await AsyncStorage.getItem('loversMessageHistory');
      if (history) {
        this.messageHistory = JSON.parse(history);
      }

      // 加载上次消息时间
      const lastTime = await AsyncStorage.getItem('lastMessageTime');
      if (lastTime) {
        this.lastMessageTime = new Date(lastTime);
      }

      // 加载模型设置
      const modelSettings = await AsyncStorage.getItem('loversModelSettings');
      if (modelSettings) {
        this.modelSettings = { ...this.modelSettings, ...JSON.parse(modelSettings) };
      }

      console.log('LoversMessageService 初始化成功');
    } catch (error) {
      console.error('LoversMessageService 初始化失败:', error);
    }
  }

  // 开始随机发送消息
  startRandomMessaging(options = {}) {
    const {
      interval = 30 * 60 * 1000, // 默认30分钟
      enabled = true
    } = options;

    if (!enabled) {
      this.stopRandomMessaging();
      return;
    }

    this.stopRandomMessaging();

    this.messageInterval = setInterval(async () => {
      await this.sendRandomMessage();
    }, interval);

    console.log('随机消息发送已启动，间隔:', interval / 1000 / 60, '分钟');
  }

  // 停止随机发送消息
  stopRandomMessaging() {
    if (this.messageInterval) {
      clearInterval(this.messageInterval);
      this.messageInterval = null;
      console.log('随机消息发送已停止');
    }
  }

  // 发送随机消息
  async sendRandomMessage() {
    try {
      const message = await this.generateRandomMessage();
      if (!message) return;

      // 保存消息到历史记录
      const messageData = {
        id: Date.now().toString(),
        text: message,
        timestamp: new Date().toISOString(),
        type: 'lovers',
        isSent: true
      };

      this.messageHistory.push(messageData);
      await this.saveMessageHistory();

      // 保存最后消息时间
      this.lastMessageTime = new Date();
      await AsyncStorage.setItem('lastMessageTime', this.lastMessageTime.toISOString());

      // 播放消息语音
      await this.playMessage(message);

      console.log('发送随机消息:', message);
      return messageData;
    } catch (error) {
      console.error('发送随机消息失败:', error);
      return null;
    }
  }

  // 生成随机消息
  async generateRandomMessage() {
    try {
      const now = new Date();
      const hour = now.getHours();
      let category = 'random';

      // 根据时间选择消息类别
      if (hour >= 6 && hour < 12) {
        category = 'morning';
      } else if (hour >= 12 && hour < 18) {
        category = 'afternoon';
      } else if (hour >= 18 && hour < 24) {
        category = 'evening';
      }

      // 检查网络状态
      const networkStatus = await networkService.getNetworkStatus();
      
      if (!networkStatus.isOnline) {
        console.log('当前处于离线状态，使用本地对话模板');
        
        // 尝试获取本地对话模板
        const localTemplates = await offlineService.getLocalConversationTemplates();
        if (localTemplates) {
          // 根据时间选择本地模板类别
          let localCategory = 'smallTalk';
          if (hour >= 6 && hour < 12) {
            localCategory = 'greetings';
          } else if (hour >= 18 && hour < 24) {
            localCategory = 'farewells';
          }
          
          // 使用本地模板
          if (localTemplates[localCategory] && localTemplates[localCategory].length > 0) {
            const templates = localTemplates[localCategory];
            const randomIndex = Math.floor(Math.random() * templates.length);
            let message = templates[randomIndex];
            
            // 替换特殊标记
            message = this.replacePlaceholders(message);
            
            return message;
          }
        }
      }

      // 在线状态或本地模板不可用时，使用默认模板
      // 随机选择消息模板，包含活泼恋人专属消息
      const templates = [...MESSAGE_TEMPLATES[category], ...MESSAGE_TEMPLATES.random, ...MESSAGE_TEMPLATES.lively];
      const randomIndex = Math.floor(Math.random() * templates.length);
      let message = templates[randomIndex];

      // 替换特殊标记
      message = this.replacePlaceholders(message);

      return message;
    } catch (error) {
      console.error('生成随机消息失败:', error);
      // 出错时使用默认模板
      const templates = [...MESSAGE_TEMPLATES.random, ...MESSAGE_TEMPLATES.lively];
      const randomIndex = Math.floor(Math.random() * templates.length);
      let message = templates[randomIndex];
      message = this.replacePlaceholders(message);
      return message;
    }
  }

  // 替换消息中的占位符
  replacePlaceholders(message) {
    const now = new Date();
    const day = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // 替换日期
    message = message.replace('{date}', `${year}-${month}-${day}`);

    // 替换认识天数（假设从2023年1月1日开始）
    const startDate = new Date(2023, 0, 1);
    const days = Math.floor((now - startDate) / (1000 * 60 * 60 * 24));
    message = message.replace('XX', days.toString());

    return message;
  }

  // 播放消息语音
  async playMessage(message) {
    try {
      if (this.isPlaying) {
        await Speech.stop();
      }

      this.isPlaying = true;

      // 配置语音参数，使用活泼恋人风格
      const options = {
        language: 'zh-CN',
        pitch: 1.2, // 更高的音调，更活泼
        rate: 1.0, // 适中的语速
        voice: 'zh-CN-x-zhy#' // 选择更甜美的女声
      };

      // 播放语音
      await Speech.speak(message, options);

      // 监听播放完成
      Speech.addListener('done', () => {
        this.isPlaying = false;
      });

      console.log('播放消息语音:', message);
    } catch (error) {
      console.error('播放消息语音失败:', error);
      this.isPlaying = false;
    }
  }

  // 保存消息历史
  async saveMessageHistory() {
    try {
      // 只保留最近100条消息
      if (this.messageHistory.length > 100) {
        this.messageHistory = this.messageHistory.slice(-100);
      }

      await AsyncStorage.setItem('loversMessageHistory', JSON.stringify(this.messageHistory));
    } catch (error) {
      console.error('保存消息历史失败:', error);
    }
  }

  // 获取消息历史
  getMessageHistory() {
    return this.messageHistory;
  }

  // 清空消息历史
  async clearMessageHistory() {
    try {
      this.messageHistory = [];
      await AsyncStorage.removeItem('loversMessageHistory');
      console.log('消息历史已清空');
    } catch (error) {
      console.error('清空消息历史失败:', error);
    }
  }

  // 设置消息发送间隔
  setMessageInterval(interval) {
    this.startRandomMessaging({ interval });
  }

  // 获取服务状态
  getStatus() {
    return {
      isRunning: !!this.messageInterval,
      lastMessageTime: this.lastMessageTime,
      messageCount: this.messageHistory.length,
      isPlaying: this.isPlaying
    };
  }

  // 手动发送消息
  async sendManualMessage(message) {
    try {
      const messageData = {
        id: Date.now().toString(),
        text: message,
        timestamp: new Date().toISOString(),
        type: 'lovers',
        isSent: true,
        isManual: true
      };

      this.messageHistory.push(messageData);
      await this.saveMessageHistory();

      // 播放消息语音
      await this.playMessage(message);

      console.log('手动发送消息:', message);
      return messageData;
    } catch (error) {
      console.error('手动发送消息失败:', error);
      return null;
    }
  }

  // 保存模型设置
  async saveModelSettings() {
    try {
      await AsyncStorage.setItem('loversModelSettings', JSON.stringify(this.modelSettings));
      console.log('模型设置已保存');
    } catch (error) {
      console.error('保存模型设置失败:', error);
    }
  }

  // 切换模型类型
  async switchModelType(modelType) {
    try {
      if (!MODEL_TYPES[modelType] && modelType !== MODEL_TYPES.CUSTOM) {
        throw new Error('无效的模型类型');
      }

      this.modelSettings.modelType = modelType;
      await this.saveModelSettings();

      console.log('模型类型已切换为:', modelType);
      return true;
    } catch (error) {
      console.error('切换模型类型失败:', error);
      return false;
    }
  }

  // 设置显示模式
  async setDisplayMode(displayMode) {
    try {
      if (!DISPLAY_MODES[displayMode]) {
        throw new Error('无效的显示模式');
      }

      this.modelSettings.displayMode = displayMode;
      await this.saveModelSettings();

      console.log('显示模式已设置为:', displayMode);
      return true;
    } catch (error) {
      console.error('设置显示模式失败:', error);
      return false;
    }
  }

  // 生成AI模型
  async generateAIModel(prompt) {
    try {
      console.log('开始生成AI模型:', prompt);

      // 模拟AI模型生成过程
      // 实际应用中应调用真实的AI模型生成API
      const modelPath = `models/ai-generated/${Date.now()}.glb`;
      
      this.modelSettings.aiGeneratedModelPath = modelPath;
      this.modelSettings.modelType = MODEL_TYPES.CUSTOM;
      await this.saveModelSettings();

      console.log('AI模型生成完成，保存路径:', modelPath);
      return modelPath;
    } catch (error) {
      console.error('生成AI模型失败:', error);
      return null;
    }
  }

  // 应用自定义模型
  async applyCustomModel(modelPath) {
    try {
      if (!modelPath) {
        throw new Error('模型路径不能为空');
      }

      this.modelSettings.customModelPath = modelPath;
      this.modelSettings.modelType = MODEL_TYPES.CUSTOM;
      await this.saveModelSettings();

      console.log('自定义模型已应用:', modelPath);
      return true;
    } catch (error) {
      console.error('应用自定义模型失败:', error);
      return false;
    }
  }

  // 获取模型信息
  getModelInfo(modelType = this.modelSettings.modelType) {
    if (modelType === MODEL_TYPES.CUSTOM) {
      if (this.modelSettings.aiGeneratedModelPath) {
        return {
          name: 'AI生成模型',
          path: this.modelSettings.aiGeneratedModelPath,
          type: MODEL_TYPES.CUSTOM,
          isAIGenerated: true,
        };
      } else if (this.modelSettings.customModelPath) {
        return {
          name: '自定义模型',
          path: this.modelSettings.customModelPath,
          type: MODEL_TYPES.CUSTOM,
          isAIGenerated: false,
        };
      }
    }

    return this.modelAssets[modelType] || this.modelAssets[MODEL_TYPES.DEFAULT];
  }

  // 更新模型设置
  async updateModelSettings(settings) {
    try {
      this.modelSettings = { ...this.modelSettings, ...settings };
      await this.saveModelSettings();

      console.log('模型设置已更新:', settings);
      return true;
    } catch (error) {
      console.error('更新模型设置失败:', error);
      return false;
    }
  }

  // 获取模型设置
  getModelSettings() {
    return this.modelSettings;
  }

  // 获取可用模型列表
  getAvailableModels() {
    return Object.values(this.modelAssets).map(model => ({
      type: Object.keys(this.modelAssets).find(key => this.modelAssets[key] === model),
      name: model.name,
      thumbnail: model.thumbnail,
    }));
  }

  // 重置模型设置
  async resetModelSettings() {
    try {
      this.modelSettings = {
        modelType: MODEL_TYPES.DEFAULT,
        displayMode: DISPLAY_MODES.HALF,
        is3DEnabled: true,
        isModelVisible: true,
        animationEnabled: true,
        voiceEnabled: true,
        customModelPath: null,
        aiGeneratedModelPath: null,
      };
      await this.saveModelSettings();

      console.log('模型设置已重置');
      return true;
    } catch (error) {
      console.error('重置模型设置失败:', error);
      return false;
    }
  }

  // 开始录制用户声音
  async startVoiceRecording() {
    try {
      console.log('开始录制用户声音');

      // 请求录音权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.error('录音权限被拒绝');
        return false;
      }

      // 配置录音设置
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });

      // 创建录音实例
      this.recording = new Audio.Recording();
      await this.recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await this.recording.startAsync();

      this.isRecording = true;
      console.log('录音已开始');
      return true;
    } catch (error) {
      console.error('开始录音失败:', error);
      this.isRecording = false;
      return false;
    }
  }

  // 停止录制用户声音
  async stopVoiceRecording() {
    try {
      if (!this.recording || !this.isRecording) {
        console.error('没有正在进行的录音');
        return null;
      }

      console.log('停止录制用户声音');
      await this.recording.stopAndUnloadAsync();
      this.isRecording = false;

      // 获取录音文件URI
      this.recordingUri = this.recording.getURI();
      console.log('录音文件保存路径:', this.recordingUri);

      // 重置录音实例
      this.recording = null;

      return this.recordingUri;
    } catch (error) {
      console.error('停止录音失败:', error);
      this.isRecording = false;
      this.recording = null;
      return null;
    }
  }

  // 处理录制的声音，提取声线特征
  async processVoiceRecording(recordingUri, voiceName) {
    try {
      console.log('开始处理录制的声音:', recordingUri);

      // 模拟声线特征提取过程
      // 实际应用中应使用真实的声线处理算法
      const processProgress = (progress) => {
        console.log(`处理进度: ${Math.round(progress * 100)}%`);
        // 可以通过回调或事件通知UI更新处理进度
      };

      // 模拟处理延迟
      for (let i = 0; i <= 10; i++) {
        processProgress(i / 10);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // 生成声线特征文件
      const voiceFeatures = {
        name: voiceName,
        pitch: 1.1, // 音高
        tone: 0.8, // 音色
        speed: 0.9, // 语速
        volume: 1.0, // 音量
        clarity: 0.95, // 清晰度
        createdAt: new Date().toISOString(),
        samplePath: recordingUri
      };

      // 保存声线特征到本地文件
      const voiceFeaturesPath = `${FileSystem.documentDirectory}voices/custom_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(voiceFeaturesPath, JSON.stringify(voiceFeatures));

      console.log('声线特征提取完成:', voiceFeaturesPath);
      return {
        features: voiceFeatures,
        path: voiceFeaturesPath
      };
    } catch (error) {
      console.error('处理录制的声音失败:', error);
      return null;
    }
  }

  // 优化声线，提升连贯性
  async optimizeVoice(voiceFeaturesPath) {
    try {
      console.log('开始优化声线:', voiceFeaturesPath);

      // 读取声线特征文件
      const voiceFeaturesJson = await FileSystem.readAsStringAsync(voiceFeaturesPath);
      const voiceFeatures = JSON.parse(voiceFeaturesJson);

      // 模拟声线优化过程
      // 实际应用中应使用真实的声线优化算法
      const optimizeProgress = (progress) => {
        console.log(`优化进度: ${Math.round(progress * 100)}%`);
        // 可以通过回调或事件通知UI更新优化进度
      };

      // 模拟优化延迟
      for (let i = 0; i <= 10; i++) {
        optimizeProgress(i / 10);
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // 优化声线特征
      voiceFeatures.optimized = true;
      voiceFeatures.optimizationDate = new Date().toISOString();
      voiceFeatures.coherence = 0.98; // 连贯性
      voiceFeatures.naturalness = 0.95; // 自然度

      // 保存优化后的声线特征
      await FileSystem.writeAsStringAsync(voiceFeaturesPath, JSON.stringify(voiceFeatures));

      console.log('声线优化完成:', voiceFeaturesPath);
      return voiceFeatures;
    } catch (error) {
      console.error('优化声线失败:', error);
      return null;
    }
  }

  // 保存自定义声线
  async saveCustomVoice(voiceInfo) {
    try {
      console.log('保存自定义声线:', voiceInfo.name);

      // 导入PersonalizationService
      const { PersonalizationService } = require('./PersonalizationService');
      const personalizationService = new PersonalizationService();
      await personalizationService.initialize();

      // 添加自定义声线到声线库
      const customVoice = await personalizationService.addCustomVoice({
        name: voiceInfo.name,
        path: voiceInfo.path,
        language: voiceInfo.language || 'zh-CN'
      });

      if (!customVoice) {
        throw new Error('添加自定义声线失败');
      }

      console.log('自定义声线保存成功:', customVoice.id);
      return customVoice;
    } catch (error) {
      console.error('保存自定义声线失败:', error);
      return null;
    }
  }

  // 获取声线样本
  getVoiceSamples() {
    return this.voiceSamples;
  }

  // 清除声线样本
  clearVoiceSamples() {
    this.voiceSamples = [];
    console.log('声线样本已清除');
  }

  // 播放声线样本
  async playVoiceSample(sampleUri) {
    try {
      console.log('播放声线样本:', sampleUri);

      // 配置音频设置
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: false,
        playThroughEarpieceAndroid: false,
      });

      // 创建音频实例
      const { sound } = await Audio.Sound.createAsync(
        { uri: sampleUri },
        { shouldPlay: true }
      );

      // 监听播放完成
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });

      console.log('声线样本播放开始');
      return true;
    } catch (error) {
      console.error('播放声线样本失败:', error);
      return false;
    }
  }
} 

export default new LoversMessageService();
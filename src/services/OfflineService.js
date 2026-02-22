import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { updateSettings } from '../store/slices/settingsSlice';
import { modelService } from './ModelService';
import { databaseService } from './DatabaseService';

const OFFLINE_SETTINGS_KEY = '@OfflineService:settings';
const OFFLINE_DATA_KEY = '@OfflineService:data';
const OFFLINE_RESOURCES_KEY = '@OfflineService:resources';
const OFFLINE_DIRECTORY = `${FileSystem.documentDirectory}offline/`;

export class OfflineService {
  constructor() {
    this.isInitialized = false;
    this.isOfflineMode = false;
    this.offlineSettings = {
      enabled: false,
      autoDownload: true,
      downloadOverWifiOnly: true,
      maxCacheSize: 500 * 1024 * 1024, // 500MB
      lastSyncTime: null,
    };
    this.offlineResources = [];
    this.networkState = null;
  }

  async initialize() {
    try {
      console.log('初始化离线服务...');
      
      // 创建离线目录
      await this.createOfflineDirectory();
      
      // 加载离线设置
      await this.loadOfflineSettings();
      
      // 加载离线资源列表
      await this.loadOfflineResources();
      
      // 检查网络状态
      await this.checkNetworkState();
      
      // 启动网络状态监听
      this.startNetworkStateListener();
      
      // 启动自动下载检查
      this.startAutoDownloadCheck();
      
      this.isInitialized = true;
      console.log('离线服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线服务初始化完成',
        source: 'OfflineService',
      }));
      
      return true;
    } catch (error) {
      console.error('离线服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `离线服务初始化失败: ${error.message}`,
        source: 'OfflineService',
      }));
      
      return false;
    }
  }

  // 创建离线目录
  async createOfflineDirectory() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(OFFLINE_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(OFFLINE_DIRECTORY, { intermediates: true });
        console.log('离线目录创建成功:', OFFLINE_DIRECTORY);
      }
    } catch (error) {
      console.error('创建离线目录失败:', error);
      throw error;
    }
  }

  // 加载离线设置
  async loadOfflineSettings() {
    try {
      const settingsData = await AsyncStorage.getItem(OFFLINE_SETTINGS_KEY);
      if (settingsData) {
        this.offlineSettings = { ...this.offlineSettings, ...JSON.parse(settingsData) };
        this.isOfflineMode = this.offlineSettings.enabled;
      }
      console.log('离线设置加载完成:', this.offlineSettings);
    } catch (error) {
      console.error('加载离线设置失败:', error);
      this.offlineSettings = {
        enabled: false,
        autoDownload: true,
        downloadOverWifiOnly: true,
        maxCacheSize: 500 * 1024 * 1024,
        lastSyncTime: null,
      };
      this.isOfflineMode = false;
    }
  }

  // 保存离线设置
  async saveOfflineSettings() {
    try {
      await AsyncStorage.setItem(OFFLINE_SETTINGS_KEY, JSON.stringify(this.offlineSettings));
      console.log('离线设置保存完成');
    } catch (error) {
      console.error('保存离线设置失败:', error);
    }
  }

  // 加载离线资源列表
  async loadOfflineResources() {
    try {
      const resourcesData = await AsyncStorage.getItem(OFFLINE_RESOURCES_KEY);
      if (resourcesData) {
        this.offlineResources = JSON.parse(resourcesData);
      }
      console.log('离线资源列表加载完成，共', this.offlineResources.length, '个资源');
    } catch (error) {
      console.error('加载离线资源列表失败:', error);
      this.offlineResources = [];
    }
  }

  // 保存离线资源列表
  async saveOfflineResources() {
    try {
      await AsyncStorage.setItem(OFFLINE_RESOURCES_KEY, JSON.stringify(this.offlineResources));
      console.log('离线资源列表保存完成');
    } catch (error) {
      console.error('保存离线资源列表失败:', error);
    }
  }

  // 检查网络状态
  async checkNetworkState() {
    try {
      const networkState = await Network.getNetworkStateAsync();
      this.networkState = networkState;
      
      // 如果启用了离线模式，无论网络状态如何都保持离线模式
      if (!this.isOfflineMode) {
        this.isOfflineMode = !networkState.isConnected;
      }
      
      console.log('网络状态检查完成:', {
        isConnected: networkState.isConnected,
        type: networkState.type,
        isOfflineMode: this.isOfflineMode,
      });
      
      return networkState;
    } catch (error) {
      console.error('检查网络状态失败:', error);
      // 网络检查失败时，默认认为处于离线状态
      this.networkState = { isConnected: false, type: 'none' };
      this.isOfflineMode = true;
      return this.networkState;
    }
  }

  // 启动网络状态监听
  startNetworkStateListener() {
    try {
      // 监听网络状态变化
      Network.addNetworkStateListener((networkState) => {
        this.networkState = networkState;
        
        // 如果启用了离线模式，无论网络状态如何都保持离线模式
        if (!this.isOfflineMode) {
          this.isOfflineMode = !networkState.isConnected;
        }
        
        console.log('网络状态变化:', {
          isConnected: networkState.isConnected,
          type: networkState.type,
          isOfflineMode: this.isOfflineMode,
        });
        
        // 当网络从离线变为在线时，检查是否需要自动下载
        if (networkState.isConnected) {
          this.checkAutoDownload();
        }
      });
      
      console.log('网络状态监听已启动');
    } catch (error) {
      console.error('启动网络状态监听失败:', error);
    }
  }

  // 启动自动下载检查
  startAutoDownloadCheck() {
    try {
      // 每小时检查一次是否需要自动下载
      setInterval(() => {
        this.checkAutoDownload();
      }, 60 * 60 * 1000);
      
      console.log('自动下载检查已启动');
    } catch (error) {
      console.error('启动自动下载检查失败:', error);
    }
  }

  // 检查是否需要自动下载
  async checkAutoDownload() {
    try {
      if (!this.offlineSettings.autoDownload) {
        return;
      }
      
      const networkState = await this.checkNetworkState();
      if (!networkState.isConnected) {
        return;
      }
      
      // 如果设置了仅在WiFi下下载，检查网络类型
      if (this.offlineSettings.downloadOverWifiOnly && networkState.type !== 'wifi') {
        return;
      }
      
      console.log('开始自动下载检查...');
      await this.downloadOfflineResources();
    } catch (error) {
      console.error('自动下载检查失败:', error);
    }
  }

  // 下载离线资源
  async downloadOfflineResources() {
    try {
      console.log('开始下载离线资源...');
      
      // 检查是否需要下载模型
      await this.downloadModels();
      
      // 检查是否需要下载其他资源
      await this.downloadOtherResources();
      
      // 更新最后同步时间
      this.offlineSettings.lastSyncTime = new Date().toISOString();
      await this.saveOfflineSettings();
      
      console.log('离线资源下载完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线资源下载完成',
        source: 'OfflineService',
      }));
    } catch (error) {
      console.error('下载离线资源失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `下载离线资源失败: ${error.message}`,
        source: 'OfflineService',
      }));
    }
  }

  // 下载模型
  async downloadModels() {
    try {
      // 获取模型列表
      const models = modelService.getModels();
      
      // 下载未本地存储的模型
      for (const model of models) {
        if (!model.localPath) {
          console.log(`开始下载模型: ${model.name}`);
          await modelService.downloadModel(model);
        }
      }
      
      console.log('模型下载检查完成');
    } catch (error) {
      console.error('下载模型失败:', error);
    }
  }

  // 下载其他资源
  async downloadOtherResources() {
    try {
      console.log('开始下载其他离线资源...');
      
      // 下载预设对话模板
      await this.downloadConversationTemplates();
      
      // 下载知识库
      await this.downloadKnowledgeBase();
      
      // 下载语音模型
      await this.downloadVoiceModels();
      
      // 下载3D模型资源
      await this.download3DModels();
      
      console.log('其他资源下载检查完成');
    } catch (error) {
      console.error('下载其他资源失败:', error);
    }
  }

  // 下载预设对话模板
  async downloadConversationTemplates() {
    try {
      console.log('开始下载预设对话模板...');
      
      // 模拟下载预设对话模板
      // 实际应用中应从服务器下载
      const templates = {
        greetings: [
          '你好！有什么可以帮你的吗？',
          '嗨～今天过得怎么样？',
          '欢迎回来！想我了吗？',
          '你好呀！今天有什么计划？',
          '嗨，我的朋友！最近好吗？'
        ],
        farewells: [
          '再见！有需要随时叫我。',
          '拜拜！期待下次见到你。',
          '晚安！做个好梦。',
          '回见！祝你有愉快的一天。',
          '再见啦！我会想你的。'
        ],
        thanks: [
          '不客气！能帮到你我很开心。',
          '不用谢！这是我应该做的。',
          '随时为你服务！',
          '很高兴能帮到你！',
          '小事一桩，别放在心上。'
        ],
        apologies: [
          '对不起，我没听清楚。',
          '抱歉，我不太明白你的意思。',
          '对不起，我现在无法帮你做那件事。',
          '抱歉，让你久等了。',
          '对不起，我犯了个错误。'
        ],
        smallTalk: [
          '今天天气真不错！',
          '最近有什么好玩的事吗？',
          '你喜欢听音乐吗？',
          '周末有什么计划？',
          '你最近看了什么好电影吗？'
        ]
      };
      
      // 保存到本地
      const templatePath = `${OFFLINE_DIRECTORY}conversation_templates.json`;
      await FileSystem.writeAsStringAsync(templatePath, JSON.stringify(templates));
      
      // 添加到资源列表
      this.offlineResources.push({
        id: 'conversation_templates',
        name: '预设对话模板',
        type: 'json',
        path: templatePath,
        downloadedAt: new Date().toISOString(),
        size: JSON.stringify(templates).length
      });
      
      await this.saveOfflineResources();
      
      console.log('预设对话模板下载完成');
    } catch (error) {
      console.error('下载预设对话模板失败:', error);
    }
  }

  // 下载知识库
  async downloadKnowledgeBase() {
    try {
      console.log('开始下载知识库...');
      
      // 模拟下载知识库
      // 实际应用中应从服务器下载
      const knowledgeBase = {
        faq: [
          {
            question: '你是谁？',
            answer: '我是你的AI助手，专门为你提供帮助和陪伴。'
          },
          {
            question: '你能做什么？',
            answer: '我可以陪你聊天、回答问题、设置提醒、控制设备，还可以为你提供各种服务。'
          },
          {
            question: '你是怎么工作的？',
            answer: '我基于人工智能技术，通过分析你的输入来生成相应的回复和执行相应的任务。'
          },
          {
            question: '你会学习吗？',
            answer: '是的，我会不断学习和适应你的偏好，为你提供更加个性化的服务。'
          },
          {
            question: '你能理解我的感受吗？',
            answer: '我会努力理解你的情绪和需求，并给予相应的回应和支持。'
          }
        ],
        generalKnowledge: [
          {
            category: '科学',
            facts: [
              '地球是太阳系中唯一已知有生命存在的行星。',
              '光速约为每秒299,792公里。',
              '水的化学式是H2O。',
              '人类的DNA由四种碱基组成：腺嘌呤(A)、胸腺嘧啶(T)、鸟嘌呤(G)和胞嘧啶(C)。',
              '太阳系有八大行星：水星、金星、地球、火星、木星、土星、天王星和海王星。'
            ]
          },
          {
            category: '历史',
            facts: [
              '中华人民共和国成立于1949年10月1日。',
              '第二次世界大战发生在1939年至1945年。',
              '人类首次登月是在1969年7月20日。',
              '互联网的前身ARPANET创建于1969年。',
              '第一台电子计算机ENIAC于1946年诞生。'
            ]
          },
          {
            category: '文化',
            facts: [
              '中国的四大发明是造纸术、印刷术、火药和指南针。',
              '莎士比亚是英国文艺复兴时期的著名剧作家。',
              '埃及金字塔是古埃及法老的陵墓。',
              '贝多芬是德国著名的作曲家。',
              '中国的传统节日包括春节、中秋节、清明节等。'
            ]
          }
        ]
      };
      
      // 保存到本地
      const knowledgePath = `${OFFLINE_DIRECTORY}knowledge_base.json`;
      await FileSystem.writeAsStringAsync(knowledgePath, JSON.stringify(knowledgeBase));
      
      // 添加到资源列表
      this.offlineResources.push({
        id: 'knowledge_base',
        name: '知识库',
        type: 'json',
        path: knowledgePath,
        downloadedAt: new Date().toISOString(),
        size: JSON.stringify(knowledgeBase).length
      });
      
      await this.saveOfflineResources();
      
      console.log('知识库下载完成');
    } catch (error) {
      console.error('下载知识库失败:', error);
    }
  }

  // 下载语音模型
  async downloadVoiceModels() {
    try {
      console.log('开始下载语音模型...');
      
      // 模拟下载语音模型
      // 实际应用中应从服务器下载
      const voiceModels = {
        wakeWords: [
          {
            id: 'default',
            name: '默认唤醒词',
            modelPath: 'models/wakeword/default.pmdl',
            sensitivity: 0.7
          }
        ],
        commandWords: [
          {
            id: 'open_app',
            name: '打开应用',
            examples: ['打开微信', '打开支付宝', '打开浏览器']
          },
          {
            id: 'close_app',
            name: '关闭应用',
            examples: ['关闭微信', '关闭支付宝', '关闭浏览器']
          },
          {
            id: 'play_music',
            name: '播放音乐',
            examples: ['播放音乐', '给我放首歌', '我想听音乐']
          },
          {
            id: 'stop_music',
            name: '停止音乐',
            examples: ['停止播放', '暂停音乐', '别放了']
          },
          {
            id: 'set_timer',
            name: '设置定时器',
            examples: ['设置定时器', '给我定时', '提醒我']
          }
        ]
      };
      
      // 保存到本地
      const voicePath = `${OFFLINE_DIRECTORY}voice_models.json`;
      await FileSystem.writeAsStringAsync(voicePath, JSON.stringify(voiceModels));
      
      // 添加到资源列表
      this.offlineResources.push({
        id: 'voice_models',
        name: '语音模型',
        type: 'json',
        path: voicePath,
        downloadedAt: new Date().toISOString(),
        size: JSON.stringify(voiceModels).length
      });
      
      await this.saveOfflineResources();
      
      console.log('语音模型下载完成');
    } catch (error) {
      console.error('下载语音模型失败:', error);
    }
  }

  // 下载3D模型资源
  async download3DModels() {
    try {
      console.log('开始下载3D模型资源...');
      
      // 模拟下载3D模型资源
      // 实际应用中应从服务器下载
      const modelResources = {
        models: [
          {
            id: 'default',
            name: '默认模型',
            path: 'models/default/model.glb',
            thumbnail: 'models/default/thumbnail.png',
            animations: ['idle', 'wave', 'jump', 'dance']
          },
          {
            id: 'cute',
            name: '可爱模型',
            path: 'models/cute/model.glb',
            thumbnail: 'models/cute/thumbnail.png',
            animations: ['idle', 'wave', 'jump', 'dance']
          }
        ],
        animations: [
          {
            id: 'idle',
            name: '待机动画',
            description: '模型的默认待机状态'
          },
          {
            id: 'wave',
            name: '挥手动画',
            description: '模型向你挥手'
          },
          {
            id: 'jump',
            name: '跳跃动画',
            description: '模型跳跃'
          },
          {
            id: 'dance',
            name: '跳舞动画',
            description: '模型跳舞'
          }
        ]
      };
      
      // 保存到本地
      const modelPath = `${OFFLINE_DIRECTORY}3d_models.json`;
      await FileSystem.writeAsStringAsync(modelPath, JSON.stringify(modelResources));
      
      // 添加到资源列表
      this.offlineResources.push({
        id: '3d_models',
        name: '3D模型资源',
        type: 'json',
        path: modelPath,
        downloadedAt: new Date().toISOString(),
        size: JSON.stringify(modelResources).length
      });
      
      await this.saveOfflineResources();
      
      console.log('3D模型资源下载完成');
    } catch (error) {
      console.error('下载3D模型资源失败:', error);
    }
  }

  // 切换离线模式
  async toggleOfflineMode(enabled) {
    try {
      this.isOfflineMode = enabled;
      this.offlineSettings.enabled = enabled;
      await this.saveOfflineSettings();
      
      console.log(`离线模式已${enabled ? '启用' : '禁用'}`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `离线模式已${enabled ? '启用' : '禁用'}`,
        source: 'OfflineService',
      }));
      
      return true;
    } catch (error) {
      console.error('切换离线模式失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `切换离线模式失败: ${error.message}`,
        source: 'OfflineService',
      }));
      
      return false;
    }
  }

  // 更新离线设置
  async updateOfflineSettings(settings) {
    try {
      this.offlineSettings = { ...this.offlineSettings, ...settings };
      await this.saveOfflineSettings();
      
      console.log('离线设置更新完成:', this.offlineSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线设置更新完成',
        source: 'OfflineService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新离线设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `更新离线设置失败: ${error.message}`,
        source: 'OfflineService',
      }));
      
      return false;
    }
  }

  // 获取离线模式状态
  getOfflineModeStatus() {
    return {
      isOfflineMode: this.isOfflineMode,
      networkState: this.networkState,
      settings: this.offlineSettings,
      resources: this.offlineResources,
    };
  }

  // 清理离线缓存
  async cleanupOfflineCache() {
    try {
      console.log('开始清理离线缓存...');
      
      // 计算当前缓存大小
      const cacheSize = await this.calculateCacheSize();
      console.log(`当前缓存大小: ${(cacheSize / (1024 * 1024)).toFixed(2)}MB`);
      
      // 如果缓存大小超过限制，清理最旧的资源
      if (cacheSize > this.offlineSettings.maxCacheSize) {
        console.log('缓存大小超过限制，开始清理...');
        
        // 按下载时间排序资源
        this.offlineResources.sort((a, b) => {
          const dateA = new Date(a.downloadedAt || 0);
          const dateB = new Date(b.downloadedAt || 0);
          return dateA - dateB;
        });
        
        let cleanedSize = 0;
        const maxCleanSize = cacheSize - (this.offlineSettings.maxCacheSize * 0.8); // 清理到限制的80%
        
        for (const resource of this.offlineResources) {
          if (cleanedSize >= maxCleanSize) {
            break;
          }
          
          if (resource.localPath) {
            try {
              const fileInfo = await FileSystem.getInfoAsync(resource.localPath);
              if (fileInfo.exists) {
                await FileSystem.deleteAsync(resource.localPath);
                cleanedSize += fileInfo.size || 0;
                console.log(`清理资源: ${resource.name}, 大小: ${(fileInfo.size / (1024 * 1024)).toFixed(2)}MB`);
              }
            } catch (error) {
              console.error(`清理资源失败: ${resource.name}`, error);
            }
          }
        }
        
        // 移除已清理的资源
        this.offlineResources = this.offlineResources.filter(resource => !resource.cleaned);
        await this.saveOfflineResources();
        
        console.log(`缓存清理完成，清理了 ${(cleanedSize / (1024 * 1024)).toFixed(2)}MB`);
      } else {
        console.log('缓存大小未超过限制，无需清理');
      }
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线缓存清理完成',
        source: 'OfflineService',
      }));
    } catch (error) {
      console.error('清理离线缓存失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清理离线缓存失败: ${error.message}`,
        source: 'OfflineService',
      }));
    }
  }

  // 计算缓存大小
  async calculateCacheSize() {
    try {
      let totalSize = 0;
      
      // 计算模型大小
      const models = modelService.getModels();
      for (const model of models) {
        if (model.localPath) {
          try {
            const fileInfo = await FileSystem.getInfoAsync(model.localPath);
            if (fileInfo.exists) {
              totalSize += fileInfo.size || 0;
            }
          } catch (error) {
            console.error(`计算模型大小失败: ${model.name}`, error);
          }
        }
      }
      
      // 计算其他资源大小
      for (const resource of this.offlineResources) {
        if (resource.localPath) {
          try {
            const fileInfo = await FileSystem.getInfoAsync(resource.localPath);
            if (fileInfo.exists) {
              totalSize += fileInfo.size || 0;
            }
          } catch (error) {
            console.error(`计算资源大小失败: ${resource.name}`, error);
          }
        }
      }
      
      return totalSize;
    } catch (error) {
      console.error('计算缓存大小失败:', error);
      return 0;
    }
  }

  // 导出离线数据
  async exportOfflineData() {
    try {
      console.log('开始导出离线数据...');
      
      // 收集离线数据
      const offlineData = {
        settings: this.offlineSettings,
        resources: this.offlineResources,
        timestamp: new Date().toISOString(),
      };
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(OFFLINE_DATA_KEY, JSON.stringify(offlineData));
      
      console.log('离线数据导出完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线数据导出完成',
        source: 'OfflineService',
      }));
      
      return offlineData;
    } catch (error) {
      console.error('导出离线数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导出离线数据失败: ${error.message}`,
        source: 'OfflineService',
      }));
      
      return null;
    }
  }

  // 导入离线数据
  async importOfflineData(offlineData) {
    try {
      console.log('开始导入离线数据...');
      
      if (offlineData.settings) {
        this.offlineSettings = { ...this.offlineSettings, ...offlineData.settings };
        await this.saveOfflineSettings();
      }
      
      if (offlineData.resources) {
        this.offlineResources = offlineData.resources;
        await this.saveOfflineResources();
      }
      
      console.log('离线数据导入完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '离线数据导入完成',
        source: 'OfflineService',
      }));
      
      return true;
    } catch (error) {
      console.error('导入离线数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导入离线数据失败: ${error.message}`,
        source: 'OfflineService',
      }));
      
      return false;
    }
  }

  // 获取本地对话模板
  async getLocalConversationTemplates() {
    try {
      const templatePath = `${OFFLINE_DIRECTORY}conversation_templates.json`;
      const fileInfo = await FileSystem.getInfoAsync(templatePath);
      
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(templatePath);
        return JSON.parse(content);
      }
      
      return null;
    } catch (error) {
      console.error('获取本地对话模板失败:', error);
      return null;
    }
  }

  // 获取本地知识库
  async getLocalKnowledgeBase() {
    try {
      const knowledgePath = `${OFFLINE_DIRECTORY}knowledge_base.json`;
      const fileInfo = await FileSystem.getInfoAsync(knowledgePath);
      
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(knowledgePath);
        return JSON.parse(content);
      }
      
      return null;
    } catch (error) {
      console.error('获取本地知识库失败:', error);
      return null;
    }
  }

  // 获取本地语音模型
  async getLocalVoiceModels() {
    try {
      const voicePath = `${OFFLINE_DIRECTORY}voice_models.json`;
      const fileInfo = await FileSystem.getInfoAsync(voicePath);
      
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(voicePath);
        return JSON.parse(content);
      }
      
      return null;
    } catch (error) {
      console.error('获取本地语音模型失败:', error);
      return null;
    }
  }

  // 获取本地3D模型资源
  async getLocal3DModels() {
    try {
      const modelPath = `${OFFLINE_DIRECTORY}3d_models.json`;
      const fileInfo = await FileSystem.getInfoAsync(modelPath);
      
      if (fileInfo.exists) {
        const content = await FileSystem.readAsStringAsync(modelPath);
        return JSON.parse(content);
      }
      
      return null;
    } catch (error) {
      console.error('获取本地3D模型资源失败:', error);
      return null;
    }
  }

  // 获取本地资源
  async getLocalResource(resourceId) {
    try {
      const resource = this.offlineResources.find(r => r.id === resourceId);
      if (!resource || !resource.path) {
        return null;
      }
      
      const fileInfo = await FileSystem.getInfoAsync(resource.path);
      if (!fileInfo.exists) {
        return null;
      }
      
      const content = await FileSystem.readAsStringAsync(resource.path);
      return JSON.parse(content);
    } catch (error) {
      console.error(`获取本地资源 ${resourceId} 失败:`, error);
      return null;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('离线服务资源已清理');
    } catch (error) {
      console.error('清理离线服务资源失败:', error);
    }
  }
}

// 导出单例
export const offlineService = new OfflineService();

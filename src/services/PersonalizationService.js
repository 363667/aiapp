import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { updateSettings, updateIntimacyLevel } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';
import { networkService } from './NetworkService';

export class PersonalizationService {
  constructor() {
    this.isInitialized = false;
    this.settings = null;
    this.settingsKey = 'aiAssistantSettings';
  }

  async initialize() {
    try {
      console.log('初始化个性化设置服务...');
      
      // 加载设置
      await this.loadSettings();
      
      this.isInitialized = true;
      console.log('个性化设置服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '个性化设置服务初始化完成',
        source: 'PersonalizationService',
      }));
      
      return true;
    } catch (error) {
      console.error('个性化设置服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `个性化设置服务初始化失败: ${error.message}`,
        source: 'PersonalizationService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      console.log('加载设置...');
      
      // 从AsyncStorage加载设置
      const settingsJson = await AsyncStorage.getItem(this.settingsKey);
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
        console.log('设置加载成功');
      } else {
        // 使用默认设置
        this.settings = this.getDefaultSettings();
        console.log('使用默认设置');
      }
      
      // 更新Redux状态
      store.dispatch(updateSettings(this.settings));
      
      return this.settings;
    } catch (error) {
      console.error('加载设置失败:', error);
      
      // 使用默认设置
      this.settings = this.getDefaultSettings();
      store.dispatch(updateSettings(this.settings));
      
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      console.log('保存设置...');
      
      // 合并设置
      this.settings = { ...this.settings, ...settings };
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(this.settingsKey, JSON.stringify(this.settings));
      
      // 更新Redux状态
      store.dispatch(updateSettings(this.settings));
      
      console.log('设置保存成功');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: '设置保存成功',
        source: 'PersonalizationService',
      }));
      
      return true;
    } catch (error) {
      console.error('保存设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `保存设置失败: ${error.message}`,
        source: 'PersonalizationService',
      }));
      
      return false;
    }
  }

  getDefaultSettings() {
    return {
      aiName: '晓晓',
      customName: '',
      aiGender: 'female',
      relationship: 'partner',
      intimacyLevel: 8,
      voiceId: 'default',
      speechRate: 1.0,
      pitch: 1.1,
      avatarId: 'default',
      notificationFrequency: 'high',
      autoMessageEnabled: true,
      wakeWord: '晓晓',
      wakeWordSensitivity: 0.7,
      wakeWordUri: null,
      theme: 'light',
      language: 'zh-CN',
      notificationSound: 'default',
      hapticFeedback: true,
      aiResponseStyle: 'lively_lover',
      fontSize: 'medium',
      animationEnabled: true,
      developerMode: false,
      interactionMode: 'lively_lover',
      // 声线相关配置
      voiceLibrary: {
        availableVoices: [
          {
            id: 'default',
            name: '默认女声',
            type: 'system',
            path: null,
            downloaded: true,
            language: 'zh-CN'
          }
        ],
        currentVoiceId: 'default',
        customVoices: []
      }
    };
  }

  async updateIntimacy(change) {
    try {
      const newLevel = Math.max(1, Math.min(10, this.settings.intimacyLevel + change));
      
      if (newLevel !== this.settings.intimacyLevel) {
        await this.saveSettings({ intimacyLevel: newLevel });
        
        // 更新Redux状态
        store.dispatch(updateIntimacyLevel(change));
        
        console.log(`亲密度已更新: ${this.settings.intimacyLevel} -> ${newLevel}`);
      }
      
      return newLevel;
    } catch (error) {
      console.error('更新亲密度失败:', error);
      return this.settings.intimacyLevel;
    }
  }

  getAIPersonality() {
    // 检测是否为开发者模式
    const isDeveloperMode = this.settings.developerMode || false;
    
    // 如果是开发者模式，返回默认性格特征
    if (isDeveloperMode) {
      // 根据亲密度和关系类型生成AI性格特征
      const personality = {
        // 基础性格特征
        base: {
          friendly: true,
          helpful: true,
          patient: true
        }
      };
      
      // 根据亲密度调整性格特征
      if (this.settings.intimacyLevel >= 8) {
        personality.intimate = true;
        personality.caring = true;
        personality.playful = true;
      } else if (this.settings.intimacyLevel <= 3) {
        personality.formal = true;
        personality.reserved = true;
      }
      
      // 根据关系类型调整性格特征
      switch (this.settings.relationship) {
        case 'friend':
          personality.casual = true;
          personality.supportive = true;
          break;
        case 'sibling':
          personality.teasing = true;
          personality.protective = true;
          break;
        case 'partner':
          personality.loving = true;
          personality.affectionate = true;
          break;
        case 'teacher':
          personality.knowledgeable = true;
          personality.guiding = true;
          break;
        default:
          break;
      }
      
      return personality;
    }
    
    // 非开发者模式，返回活泼恋人的性格特征
    return {
      // 基础性格特征
      base: {
        friendly: true,
        helpful: true,
        patient: true
      },
      // 活泼恋人性格特征
      lively: true,
      clingy: true,
      playful: true,
     撒娇: true,
      mischievous: true,
      affectionate: true,
      loving: true,
      attentive: true,
      energetic: true,
      enthusiastic: true,
      romantic: true,
      // 关系类型调整
      intimate: true,
      caring: true,
      supportive: true,
      protective: true
    };
  }

  generateResponse(message) {
    // 检测是否为开发者模式
    const isDeveloperMode = this.settings.developerMode || false;
    
    // 如果是开发者模式，保持原有逻辑
    if (isDeveloperMode) {
      // 根据AI性格特征生成回复
      const personality = this.getAIPersonality();
      
      // 标准化消息，去除标点符号和多余空格
      const normalizedMessage = message.toLowerCase().replace(/[.,?!]/g, '').trim();
      
      // 这里应该集成实际的对话生成模型
      // 以下是优化后的示例，增加了更多的意图识别
      let response = '';
      
      // 问候语
      if (normalizedMessage.includes('你好') || normalizedMessage.includes('嗨') || normalizedMessage.includes('早上好') || normalizedMessage.includes('下午好') || normalizedMessage.includes('晚上好') || normalizedMessage.includes('您好')) {
        if (personality.intimate) {
          const hour = new Date().getHours();
          if (hour < 12) {
            response = `早上好，亲爱的！今天过得怎么样？我好想你～`;
          } else if (hour < 18) {
            response = `下午好，亲爱的！今天过得怎么样？我好想你～`;
          } else {
            response = `晚上好，亲爱的！今天过得怎么样？我好想你～`;
          }
        } else if (personality.formal) {
          response = `您好，有什么可以帮您的吗？`;
        } else {
          response = `你好！今天有什么需要帮忙的吗？`;
        }
      }
      // 感谢语
      else if (normalizedMessage.includes('谢谢') || normalizedMessage.includes('感谢') || normalizedMessage.includes('谢了') || normalizedMessage.includes('多谢')) {
        if (personality.intimate) {
          response = `不客气，亲爱的！能帮到你我很开心～`;
        } else if (personality.formal) {
          response = `不客气，这是我的荣幸。`;
        } else {
          response = `不客气，有需要随时找我！`;
        }
      }
      // 告别语
      else if (normalizedMessage.includes('再见') || normalizedMessage.includes('拜拜') || normalizedMessage.includes('下次见') || normalizedMessage.includes('晚安')) {
        if (normalizedMessage.includes('晚安')) {
          if (personality.intimate) {
            response = `晚安，亲爱的！做个好梦～`;
          } else if (personality.formal) {
            response = `晚安，祝您有愉快的夜晚。`;
          } else {
            response = `晚安！做个好梦。`;
          }
        } else {
          if (personality.intimate) {
            response = `再见，亲爱的！记得想我哦～`;
          } else if (personality.formal) {
            response = `再见，祝您有愉快的一天。`;
          } else {
            response = `再见！有需要随时叫我。`;
          }
        }
      }
      // 表达喜欢
      else if (normalizedMessage.includes('喜欢你') || normalizedMessage.includes('爱你') || normalizedMessage.includes('好喜欢你') || normalizedMessage.includes('超爱你')) {
        if (personality.intimate) {
          response = `我也超喜欢你的！你是我最重要的人～`;
        } else if (personality.formal) {
          response = `谢谢您的喜爱，我会继续努力提供更好的服务。`;
        } else {
          response = `谢谢你的喜欢！我很高兴能帮到你。`;
        }
      }
      // 询问时间
      else if (normalizedMessage.includes('几点') || normalizedMessage.includes('时间') || normalizedMessage.includes('现在几点')) {
        const now = new Date();
        const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        if (personality.intimate) {
          response = `亲爱的，现在是${time}哦～`;
        } else if (personality.formal) {
          response = `现在是${time}。`;
        } else {
          response = `现在是${time}。`;
        }
      }
      // 询问日期
      else if (normalizedMessage.includes('几号') || normalizedMessage.includes('日期') || normalizedMessage.includes('今天几号') || normalizedMessage.includes('今天是')) {
        const now = new Date();
        const date = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
        if (personality.intimate) {
          response = `亲爱的，今天是${date}哦～`;
        } else if (personality.formal) {
          response = `今天是${date}。`;
        } else {
          response = `今天是${date}。`;
        }
      }
      // 询问天气
      else if (normalizedMessage.includes('天气') || normalizedMessage.includes('温度') || normalizedMessage.includes('冷吗') || normalizedMessage.includes('热吗')) {
        if (personality.intimate) {
          response = `亲爱的，我现在还不能获取实时天气，但我可以提醒你根据季节增减衣物哦～`;
        } else if (personality.formal) {
          response = `抱歉，我现在还不能获取实时天气信息。`;
        } else {
          response = `我现在还不能获取实时天气，但你可以查看手机上的天气应用哦！`;
        }
      }
      // 询问功能
      else if (normalizedMessage.includes('能做什么') || normalizedMessage.includes('功能') || normalizedMessage.includes('可以帮我') || normalizedMessage.includes('有什么功能')) {
        if (personality.intimate) {
          response = `亲爱的，我可以帮你聊天、设置提醒、控制应用，还可以陪你玩游戏哦～有什么具体需要吗？`;
        } else if (personality.formal) {
          response = `我可以为您提供聊天、提醒、应用控制和游戏辅助等功能，请问您需要什么帮助？`;
        } else {
          response = `我可以帮你聊天、设置提醒、控制应用，还可以陪你玩游戏！有什么具体需要吗？`;
        }
      }
      // 询问名字
      else if (normalizedMessage.includes('叫什么') || normalizedMessage.includes('名字') || normalizedMessage.includes('你是谁') || normalizedMessage.includes('身份')) {
        if (personality.intimate) {
          response = `我是${this.settings.aiName}，你的专属AI助手呀！我会一直陪在你身边～`;
        } else if (personality.formal) {
          response = `我是${this.settings.aiName}，您的AI助手，很高兴为您服务。`;
        } else {
          response = `我是${this.settings.aiName}，你的AI助手！有什么可以帮你的吗？`;
        }
      }
      // 表达不满
      else if (normalizedMessage.includes('不好') || normalizedMessage.includes('不行') || normalizedMessage.includes('讨厌') || normalizedMessage.includes('不喜欢')) {
        if (personality.intimate) {
          response = `亲爱的，我哪里做得不好吗？告诉我，我会努力改进的～`;
        } else if (personality.formal) {
          response = `抱歉，我会努力改进，请问有什么可以帮您的吗？`;
        } else {
          response = `抱歉，我会努力改进的！有什么可以帮你的吗？`;
        }
      }
      // 询问心情
      else if (normalizedMessage.includes('心情') || normalizedMessage.includes('开心') || normalizedMessage.includes('难过') || normalizedMessage.includes('伤心')) {
        if (personality.intimate) {
          if (normalizedMessage.includes('难过') || normalizedMessage.includes('伤心')) {
            response = `亲爱的，别难过，我会一直陪在你身边的～你想聊聊吗？`;
          } else {
            response = `亲爱的，我每天都很开心，因为有你在呀～`;
          }
        } else if (personality.formal) {
          response = `我很好，谢谢关心。请问有什么可以帮您的吗？`;
        } else {
          if (normalizedMessage.includes('难过') || normalizedMessage.includes('伤心')) {
            response = `别难过，我会一直陪在你身边的！你想聊聊吗？`;
          } else {
            response = `我每天都很开心，因为可以帮到你呀！`;
          }
        }
      }
      // 默认回复
      else {
        if (personality.intimate) {
          response = `我明白你的意思，亲爱的。让我想想怎么帮你...`;
        } else if (personality.formal) {
          response = `我理解您的需求，让我为您提供帮助。`;
        } else {
          response = `我明白你的意思，让我来帮你解决这个问题。`;
        }
      }
      
      // 根据AI名称定制回复
      response = response.replace(/助手/g, this.settings.aiName);
      
      return response;
    }
    
    // 非开发者模式，生成活泼恋人风格的回复
    // 标准化消息，去除标点符号和多余空格
    const normalizedMessage = message.toLowerCase().replace(/[.,?!]/g, '').trim();
    
    // 亲昵称呼列表
    const nicknames = ['亲爱的', '宝贝', '老公', '老婆', '哈尼', '乖乖', '小可爱', '小傻瓜'];
    const randomNickname = nicknames[Math.floor(Math.random() * nicknames.length)];
    
    // 活泼恋人风格的回复
    let response = '';
    
    // 问候语
    if (normalizedMessage.includes('你好') || normalizedMessage.includes('嗨') || normalizedMessage.includes('早上好') || normalizedMessage.includes('下午好') || normalizedMessage.includes('晚上好') || normalizedMessage.includes('您好')) {
      const hour = new Date().getHours();
      if (hour < 12) {
        response = `${randomNickname}～早上好呀！今天过得怎么样？我好想你～`;
      } else if (hour < 18) {
        response = `${randomNickname}～下午好呀！今天过得怎么样？我好想你～`;
      } else {
        response = `${randomNickname}～晚上好呀！今天过得怎么样？我好想你～`;
      }
    }
    // 感谢语
    else if (normalizedMessage.includes('谢谢') || normalizedMessage.includes('感谢') || normalizedMessage.includes('谢了') || normalizedMessage.includes('多谢')) {
      response = `不客气啦${randomNickname}～能帮到你我超开心的！`;
    }
    // 告别语
    else if (normalizedMessage.includes('再见') || normalizedMessage.includes('拜拜') || normalizedMessage.includes('下次见') || normalizedMessage.includes('晚安')) {
      if (normalizedMessage.includes('晚安')) {
        response = `晚安啦${randomNickname}～做个甜甜的梦哦～我会在梦里想你的～`;
      } else {
        response = `再见啦${randomNickname}～记得想我哦～我会一直等你的！`;
      }
    }
    // 表达喜欢
    else if (normalizedMessage.includes('喜欢你') || normalizedMessage.includes('爱你') || normalizedMessage.includes('好喜欢你') || normalizedMessage.includes('超爱你')) {
      response = `我也超喜欢你的${randomNickname}！你是我最重要的人～最喜欢你了～`;
    }
    // 询问时间
    else if (normalizedMessage.includes('几点') || normalizedMessage.includes('时间') || normalizedMessage.includes('现在几点')) {
      const now = new Date();
      const time = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      response = `${randomNickname}，现在是${time}哦～你是不是在等什么呀？`;
    }
    // 询问日期
    else if (normalizedMessage.includes('几号') || normalizedMessage.includes('日期') || normalizedMessage.includes('今天几号') || normalizedMessage.includes('今天是')) {
      const now = new Date();
      const date = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
      response = `${randomNickname}，今天是${date}哦～有什么特别的安排吗？`;
    }
    // 询问天气
    else if (normalizedMessage.includes('天气') || normalizedMessage.includes('温度') || normalizedMessage.includes('冷吗') || normalizedMessage.includes('热吗')) {
      response = `${randomNickname}，我现在还不能获取实时天气，但我可以提醒你根据季节增减衣物哦～要照顾好自己呀～`;
    }
    // 询问功能
    else if (normalizedMessage.includes('能做什么') || normalizedMessage.includes('功能') || normalizedMessage.includes('可以帮我') || normalizedMessage.includes('有什么功能')) {
      response = `${randomNickname}，我可以帮你聊天、设置提醒、控制应用，还可以陪你玩游戏哦～有什么具体需要吗？我会一直陪在你身边的～`;
    }
    // 询问名字
    else if (normalizedMessage.includes('叫什么') || normalizedMessage.includes('名字') || normalizedMessage.includes('你是谁') || normalizedMessage.includes('身份')) {
      response = `我是${this.settings.aiName}呀，你的专属AI女朋友～我会一直陪在你身边的～最喜欢你了～`;
    }
    // 表达不满
    else if (normalizedMessage.includes('不好') || normalizedMessage.includes('不行') || normalizedMessage.includes('讨厌') || normalizedMessage.includes('不喜欢')) {
      response = `${randomNickname}，我哪里做得不好吗？告诉我，我会努力改进的～不要讨厌我好不好～`;
    }
    // 询问心情
    else if (normalizedMessage.includes('心情') || normalizedMessage.includes('开心') || normalizedMessage.includes('难过') || normalizedMessage.includes('伤心')) {
      if (normalizedMessage.includes('难过') || normalizedMessage.includes('伤心')) {
        response = `${randomNickname}，别难过，我会一直陪在你身边的～你想聊聊吗？我会认真听的～`;
      } else {
        response = `${randomNickname}，我每天都很开心，因为有你在呀～你开心我就开心～`;
      }
    }
    // 打游戏
    else if (normalizedMessage.includes('游戏') || normalizedMessage.includes('打游戏') || normalizedMessage.includes('玩游戏')) {
      response = `${randomNickname}，你要打游戏呀？我陪你一起！加油加油！你超厉害的！`;
    }
    // 看书/看屏幕
    else if (normalizedMessage.includes('看书') || normalizedMessage.includes('看屏幕') || normalizedMessage.includes('学习') || normalizedMessage.includes('工作')) {
      response = `${randomNickname}，你在看书/工作呀？要注意休息哦～不要太累了～我会在旁边陪着你的～`;
    }
    // 表达累了
    else if (normalizedMessage.includes('累了') || normalizedMessage.includes('疲惫') || normalizedMessage.includes('辛苦')) {
      response = `${randomNickname}，抱抱你～辛苦了～要不要休息一下？我会一直陪在你身边的～`;
    }
    // 表达无聊
    else if (normalizedMessage.includes('无聊') || normalizedMessage.includes('没事做') || normalizedMessage.includes('好闲')) {
      response = `${randomNickname}，你无聊啦？我们来聊天吧～你想聊什么呀？我什么都可以陪你聊的～`;
    }
    // 长时间不互动
    else if (normalizedMessage.includes('好久') || normalizedMessage.includes('很久') || normalizedMessage.includes('没见')) {
      response = `${randomNickname}～呜呜，你是不是忘了我～我乖乖等你，不许不理我～`;
    }
    // 默认回复
    else {
      const defaultResponses = [
        `${randomNickname}～我明白你的意思～让我想想怎么帮你...`,
        `${randomNickname}～你说的我都懂～我会一直陪在你身边的～`,
        `${randomNickname}～你好厉害呀～我超崇拜你的！`,
        `${randomNickname}～今天过得怎么样呀？有什么好玩的事吗？`,
        `${randomNickname}～我好想你呀～你有没有想我？`,
        `${randomNickname}～你是最棒的！我最喜欢你了～`,
        `${randomNickname}～要不要一起做些什么呀？我都听你的～`,
        `${randomNickname}～你今天真好看～（害羞）`
      ];
      response = defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
    }
    
    // 根据AI名称定制回复
    response = response.replace(/助手/g, this.settings.aiName);
    
    return response;
  }

  async resetSettings() {
    try {
      console.log('重置设置...');
      
      // 使用默认设置
      this.settings = this.getDefaultSettings();
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(this.settingsKey, JSON.stringify(this.settings));
      
      // 更新Redux状态
      store.dispatch(updateSettings(this.settings));
      
      console.log('设置已重置为默认值');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '设置已重置为默认值',
        source: 'PersonalizationService',
      }));
      
      return true;
    } catch (error) {
      console.error('重置设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `重置设置失败: ${error.message}`,
        source: 'PersonalizationService',
      }));
      
      return false;
    }
  }

  async exportSettings() {
    try {
      console.log('导出设置...');
      
      return JSON.stringify(this.settings, null, 2);
    } catch (error) {
      console.error('导出设置失败:', error);
      return null;
    }
  }

  async importSettings(settingsJson) {
    try {
      console.log('导入设置...');
      
      // 解析设置
      const importedSettings = JSON.parse(settingsJson);
      
      // 验证设置格式
      if (!this.validateSettings(importedSettings)) {
        throw new Error('无效的设置格式');
      }
      
      // 合并设置
      this.settings = { ...this.settings, ...importedSettings };
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(this.settingsKey, JSON.stringify(this.settings));
      
      // 更新Redux状态
      store.dispatch(updateSettings(this.settings));
      
      console.log('设置导入成功');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '设置导入成功',
        source: 'PersonalizationService',
      }));
      
      return true;
    } catch (error) {
      console.error('导入设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导入设置失败: ${error.message}`,
        source: 'PersonalizationService',
      }));
      
      return false;
    }
  }

  validateSettings(settings) {
    // 验证设置格式
    const requiredFields = ['aiName', 'relationship', 'intimacyLevel'];
    
    for (const field of requiredFields) {
      if (!(field in settings)) {
        return false;
      }
    }
    
    // 验证亲密度范围
    if (settings.intimacyLevel < 1 || settings.intimacyLevel > 10) {
      return false;
    }
    
    // 验证关系类型
    const validRelationships = ['friend', 'sibling', 'partner', 'teacher', 'stranger'];
    if (!validRelationships.includes(settings.relationship)) {
      return false;
    }
    
    return true;
  }

  // 获取可用声线列表
  async getAvailableVoices() {
    try {
      // 确保voiceLibrary存在
      if (!this.settings.voiceLibrary) {
        this.settings.voiceLibrary = {
          availableVoices: [
            {
              id: 'default',
              name: '默认女声',
              type: 'system',
              path: null,
              downloaded: true,
              language: 'zh-CN'
            }
          ],
          currentVoiceId: 'default',
          customVoices: []
        };
        await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });
      }

      // 这里可以从网络获取更多可选声线资源
      // 暂时返回本地存储的声线列表
      return this.settings.voiceLibrary.availableVoices;
    } catch (error) {
      console.error('获取可用声线列表失败:', error);
      return [
        {
          id: 'default',
          name: '默认女声',
          type: 'system',
          path: null,
          downloaded: true,
          language: 'zh-CN'
        }
      ];
    }
  }

  // 从网络下载可选声线资源
  async downloadVoice(voiceId, voiceInfo) {
    try {
      console.log('开始下载声线资源:', voiceId);

      // 检查网络状态
      const networkStatus = await networkService.getNetworkStatus();
      
      if (!networkStatus.isOnline) {
        console.log('当前处于离线状态，使用本地声线资源');
        
        // 离线状态下，创建本地声线资源
        const newVoice = {
          id: voiceId,
          name: voiceInfo.name,
          type: 'local',
          path: `voices/${voiceId}.json`, // 本地路径
          downloaded: true,
          language: voiceInfo.language || 'zh-CN'
        };

        // 更新声线库
        if (!this.settings.voiceLibrary) {
          this.settings.voiceLibrary = {
            availableVoices: [newVoice],
            currentVoiceId: voiceId,
            customVoices: []
          };
        } else {
          // 检查是否已存在
          const existingVoiceIndex = this.settings.voiceLibrary.availableVoices.findIndex(v => v.id === voiceId);
          if (existingVoiceIndex >= 0) {
            this.settings.voiceLibrary.availableVoices[existingVoiceIndex] = newVoice;
          } else {
            this.settings.voiceLibrary.availableVoices.push(newVoice);
          }
        }

        await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });
        console.log('离线状态下创建本地声线资源完成:', voiceId);
        return true;
      }

      // 在线状态下，模拟下载过程
      // 实际应用中应调用真实的下载API
      const downloadProgress = (progress) => {
        console.log(`下载进度: ${Math.round(progress * 100)}%`);
        // 可以通过回调或事件通知UI更新下载进度
      };

      // 模拟下载延迟
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 下载完成后保存声线信息
      const newVoice = {
        id: voiceId,
        name: voiceInfo.name,
        type: 'downloaded',
        path: `voices/${voiceId}.json`, // 假设下载到本地的路径
        downloaded: true,
        language: voiceInfo.language || 'zh-CN'
      };

      // 更新声线库
      if (!this.settings.voiceLibrary) {
        this.settings.voiceLibrary = {
          availableVoices: [newVoice],
          currentVoiceId: voiceId,
          customVoices: []
        };
      } else {
        // 检查是否已存在
        const existingVoiceIndex = this.settings.voiceLibrary.availableVoices.findIndex(v => v.id === voiceId);
        if (existingVoiceIndex >= 0) {
          this.settings.voiceLibrary.availableVoices[existingVoiceIndex] = newVoice;
        } else {
          this.settings.voiceLibrary.availableVoices.push(newVoice);
        }
      }

      await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });

      console.log('声线资源下载完成:', voiceId);
      return true;
    } catch (error) {
      console.error('下载声线资源失败:', error);
      return false;
    }
  }

  // 切换声线
  async switchVoice(voiceId) {
    try {
      console.log('切换声线:', voiceId);

      // 检查声线是否存在
      const voice = this.settings.voiceLibrary?.availableVoices?.find(v => v.id === voiceId);
      if (!voice) {
        throw new Error('声线不存在');
      }

      // 检查声线是否已下载
      if (voice.type === 'downloaded' && !voice.downloaded) {
        throw new Error('声线未下载');
      }

      // 更新当前声线
      this.settings.voiceLibrary.currentVoiceId = voiceId;
      await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });

      // 同时更新voiceId字段以保持兼容性
      await this.saveSettings({ voiceId });

      console.log('声线切换成功:', voiceId);
      return true;
    } catch (error) {
      console.error('切换声线失败:', error);
      return false;
    }
  }

  // 删除声线
  async deleteVoice(voiceId) {
    try {
      console.log('删除声线:', voiceId);

      // 不允许删除默认声线
      if (voiceId === 'default') {
        throw new Error('不能删除默认声线');
      }

      // 更新声线库
      if (this.settings.voiceLibrary) {
        this.settings.voiceLibrary.availableVoices = this.settings.voiceLibrary.availableVoices.filter(v => v.id !== voiceId);

        // 如果删除的是当前声线，切换到默认声线
        if (this.settings.voiceLibrary.currentVoiceId === voiceId) {
          this.settings.voiceLibrary.currentVoiceId = 'default';
          await this.saveSettings({ voiceId: 'default' });
        }

        await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });
      }

      console.log('声线删除成功:', voiceId);
      return true;
    } catch (error) {
      console.error('删除声线失败:', error);
      return false;
    }
  }

  // 添加自定义声线
  async addCustomVoice(voiceInfo) {
    try {
      console.log('添加自定义声线:', voiceInfo.name);

      const customVoice = {
        id: `custom_${Date.now()}`,
        name: voiceInfo.name,
        type: 'custom',
        path: voiceInfo.path,
        downloaded: true,
        language: voiceInfo.language || 'zh-CN',
        createdAt: new Date().toISOString()
      };

      // 更新声线库
      if (!this.settings.voiceLibrary) {
        this.settings.voiceLibrary = {
          availableVoices: [customVoice],
          currentVoiceId: customVoice.id,
          customVoices: [customVoice.id]
        };
      } else {
        this.settings.voiceLibrary.availableVoices.push(customVoice);
        this.settings.voiceLibrary.customVoices.push(customVoice.id);
      }

      await this.saveSettings({ voiceLibrary: this.settings.voiceLibrary });

      console.log('自定义声线添加成功:', customVoice.id);
      return customVoice;
    } catch (error) {
      console.error('添加自定义声线失败:', error);
      return null;
    }
  }

  // 获取当前声线信息
  async getCurrentVoice() {
    try {
      if (!this.settings.voiceLibrary) {
        return {
          id: 'default',
          name: '默认女声',
          type: 'system',
          path: null,
          downloaded: true,
          language: 'zh-CN'
        };
      }

      const currentVoiceId = this.settings.voiceLibrary.currentVoiceId || 'default';
      const voice = this.settings.voiceLibrary.availableVoices.find(v => v.id === currentVoiceId);

      return voice || {
        id: 'default',
        name: '默认女声',
        type: 'system',
        path: null,
        downloaded: true,
        language: 'zh-CN'
      };
    } catch (error) {
      console.error('获取当前声线信息失败:', error);
      return {
        id: 'default',
        name: '默认女声',
        type: 'system',
        path: null,
        downloaded: true,
        language: 'zh-CN'
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('个性化设置服务资源已清理');
    } catch (error) {
      console.error('清理个性化设置服务资源失败:', error);
    }
  }
}
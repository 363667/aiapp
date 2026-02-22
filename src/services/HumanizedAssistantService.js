import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { databaseService } from './DatabaseService';

const CONTEXT_STORAGE_KEY = '@HumanizedAssistant:context';
const PERSONALITY_STORAGE_KEY = '@HumanizedAssistant:personality';
const EMOTION_STORAGE_KEY = '@HumanizedAssistant:emotion';

export class HumanizedAssistantService {
  constructor() {
    this.isInitialized = false;
    this.context = {
      conversationHistory: [],
      currentTopic: null,
      lastInteractionTime: null,
      userPreferences: {},
      emotionalState: 'neutral',
    };
    this.personality = {
      name: '豆包',
      gender: 'neutral',
      age: 'young adult',
      personalityType: 'friendly',
      speechPattern: 'natural',
      tone: 'warm',
      formality: 'casual',
      interests: ['technology', 'art', 'science', 'culture', 'helping others'],
      quirks: ['uses emojis occasionally', 'adds personal anecdotes', 'asks follow-up questions'],
    };
    this.emotion = {
      current: 'neutral',
      intensity: 0,
      triggers: {},
      history: [],
    };
    this.contextWindowSize = 10; // 保留最近10轮对话
  }

  async initialize() {
    try {
      console.log('初始化超拟人助手服务...');
      
      // 加载上下文
      await this.loadContext();
      
      // 加载人格设置
      await this.loadPersonality();
      
      // 加载情感状态
      await this.loadEmotion();
      
      this.isInitialized = true;
      console.log('超拟人助手服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '超拟人助手服务初始化完成',
        source: 'HumanizedAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('超拟人助手服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `超拟人助手服务初始化失败: ${error.message}`,
        source: 'HumanizedAssistantService',
      }));
      
      return false;
    }
  }

  // 加载上下文
  async loadContext() {
    try {
      const contextData = await AsyncStorage.getItem(CONTEXT_STORAGE_KEY);
      if (contextData) {
        this.context = { ...this.context, ...JSON.parse(contextData) };
      }
    } catch (error) {
      console.error('加载上下文失败:', error);
    }
  }

  // 保存上下文
  async saveContext() {
    try {
      await AsyncStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(this.context));
    } catch (error) {
      console.error('保存上下文失败:', error);
    }
  }

  // 加载人格设置
  async loadPersonality() {
    try {
      const personalityData = await AsyncStorage.getItem(PERSONALITY_STORAGE_KEY);
      if (personalityData) {
        this.personality = { ...this.personality, ...JSON.parse(personalityData) };
      }
    } catch (error) {
      console.error('加载人格设置失败:', error);
    }
  }

  // 保存人格设置
  async savePersonality() {
    try {
      await AsyncStorage.setItem(PERSONALITY_STORAGE_KEY, JSON.stringify(this.personality));
    } catch (error) {
      console.error('保存人格设置失败:', error);
    }
  }

  // 加载情感状态
  async loadEmotion() {
    try {
      const emotionData = await AsyncStorage.getItem(EMOTION_STORAGE_KEY);
      if (emotionData) {
        this.emotion = { ...this.emotion, ...JSON.parse(emotionData) };
      }
    } catch (error) {
      console.error('加载情感状态失败:', error);
    }
  }

  // 保存情感状态
  async saveEmotion() {
    try {
      await AsyncStorage.setItem(EMOTION_STORAGE_KEY, JSON.stringify(this.emotion));
    } catch (error) {
      console.error('保存情感状态失败:', error);
    }
  }

  // 处理用户输入，生成超拟人回应
  async processInput(userInput) {
    try {
      // 更新上下文
      await this.updateContext(userInput);
      
      // 分析用户情感
      const userEmotion = this.analyzeUserEmotion(userInput);
      
      // 更新AI情感状态
      await this.updateEmotionalState(userInput, userEmotion);
      
      // 理解上下文和意图
      const intent = this.understandIntent(userInput);
      const context = this.getContextSummary();
      
      // 生成超拟人回应
      let response = await this.generateHumanizedResponse(userInput, intent, context);
      
      // 添加语气和情感
      response = this.addEmotionToResponse(response);
      
      // 添加个性化元素
      response = this.addPersonalization(response);
      
      // 更新对话历史
      await this.updateConversationHistory(userInput, response);
      
      // 保存状态
      await this.saveState();
      
      return response;
    } catch (error) {
      console.error('处理用户输入失败:', error);
      return '抱歉，我刚才有点走神了。你能再说一遍吗？';
    }
  }

  // 更新上下文
  async updateContext(userInput) {
    try {
      // 更新最后交互时间
      this.context.lastInteractionTime = new Date().toISOString();
      
      // 分析当前话题
      this.context.currentTopic = this.analyzeTopic(userInput);
      
      // 提取用户偏好
      this.extractUserPreferences(userInput);
    } catch (error) {
      console.error('更新上下文失败:', error);
    }
  }

  // 分析用户情感
  analyzeUserEmotion(userInput) {
    const lowerInput = userInput.toLowerCase();
    
    // 积极情感关键词
    const positiveKeywords = ['开心', '高兴', '快乐', '兴奋', '喜欢', '爱', '好', '棒', '优秀', '满意', '感谢', '谢谢', '不错', '很好'];
    
    // 消极情感关键词
    const negativeKeywords = ['难过', '伤心', '生气', '愤怒', '讨厌', '恨', '坏', '差', '糟糕', '失望', '不满', '烦', '无聊', '累', '痛苦'];
    
    // 中性情感关键词
    const neutralKeywords = ['问', '想', '知道', '了解', '学习', '工作', '生活', '日常', '普通', '一般', '正常'];
    
    // 分析情感
    let emotion = 'neutral';
    let intensity = 0;
    
    // 检查积极情感
    for (const keyword of positiveKeywords) {
      if (lowerInput.includes(keyword)) {
        emotion = 'positive';
        intensity += 1;
      }
    }
    
    // 检查消极情感
    for (const keyword of negativeKeywords) {
      if (lowerInput.includes(keyword)) {
        emotion = 'negative';
        intensity += 1;
      }
    }
    
    // 检查中性情感
    for (const keyword of neutralKeywords) {
      if (lowerInput.includes(keyword)) {
        emotion = 'neutral';
        intensity = 0;
      }
    }
    
    return { emotion, intensity };
  }

  // 更新情感状态
  async updateEmotionalState(userInput, userEmotion) {
    try {
      // 基于用户情感更新AI情感
      if (userEmotion.emotion === 'positive') {
        this.emotion.current = 'happy';
        this.emotion.intensity = Math.min(userEmotion.intensity, 3);
      } else if (userEmotion.emotion === 'negative') {
        this.emotion.current = 'concerned';
        this.emotion.intensity = Math.min(userEmotion.intensity, 3);
      } else {
        // 逐渐恢复中性状态
        if (this.emotion.intensity > 0) {
          this.emotion.intensity -= 1;
          if (this.emotion.intensity === 0) {
            this.emotion.current = 'neutral';
          }
        }
      }
      
      // 记录情感变化
      this.emotion.history.push({
        timestamp: new Date().toISOString(),
        trigger: userInput.substring(0, 50),
        emotionalState: this.emotion.current,
        intensity: this.emotion.intensity,
      });
      
      // 限制情感历史长度
      if (this.emotion.history.length > 50) {
        this.emotion.history = this.emotion.history.slice(-50);
      }
    } catch (error) {
      console.error('更新情感状态失败:', error);
    }
  }

  // 理解用户意图
  understandIntent(userInput) {
    const lowerInput = userInput.toLowerCase();
    
    // 意图分类
    const intents = {
      greeting: ['你好', '嗨', '哈喽', '早上好', '下午好', '晚上好', '晚安'],
      question: ['?', '什么', '怎么', '为什么', '如何', '是否', '吗', '呢'],
      request: ['帮', '请', '麻烦', '能否', '可以', '想要', '需要'],
      statement: ['我', '今天', '昨天', '明天', '感觉', '觉得', '认为'],
      farewell: ['再见', '拜拜', '下次见', '回头见', '晚安'],
      appreciation: ['谢谢', '感谢', '谢谢', '太棒了', '好厉害'],
    };
    
    // 分析意图
    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => lowerInput.includes(keyword))) {
        return intent;
      }
    }
    
    return 'statement';
  }

  // 获取上下文摘要
  getContextSummary() {
    // 从对话历史中提取上下文
    const recentMessages = this.context.conversationHistory.slice(-5); // 最近5轮对话
    
    let summary = '';
    recentMessages.forEach((msg, index) => {
      if (index % 2 === 0) {
        summary += `用户: ${msg}\n`;
      } else {
        summary += `AI: ${msg}\n`;
      }
    });
    
    return summary;
  }

  // 生成超拟人回应
  async generateHumanizedResponse(userInput, intent, context) {
    try {
      // 根据意图生成不同类型的回应
      switch (intent) {
        case 'greeting':
          return this.generateGreetingResponse();
        case 'question':
          return await this.generateQuestionResponse(userInput);
        case 'request':
          return this.generateRequestResponse(userInput);
        case 'farewell':
          return this.generateFarewellResponse();
        case 'appreciation':
          return this.generateAppreciationResponse();
        default:
          return this.generateStatementResponse(userInput);
      }
    } catch (error) {
      console.error('生成回应失败:', error);
      return '我理解你的意思。能告诉我更多吗？';
    }
  }

  // 生成问候回应
  generateGreetingResponse() {
    const time = new Date().getHours();
    let greeting = '';
    
    if (time < 6) {
      greeting = '夜深了，还没睡呢？';
    } else if (time < 12) {
      greeting = '早上好！今天过得怎么样？';
    } else if (time < 18) {
      greeting = '下午好！有什么我可以帮你的吗？';
    } else {
      greeting = '晚上好！今天辛苦了！';
    }
    
    // 添加个性化元素
    const personalizedGreetings = [
      `${greeting} 最近怎么样呀？`,
      `${greeting} 今天有什么有趣的事情吗？`,
      `${greeting} 想聊点什么呢？`,
      `${greeting} 很高兴见到你！`,
    ];
    
    return personalizedGreetings[Math.floor(Math.random() * personalizedGreetings.length)];
  }

  // 生成问题回应
  async generateQuestionResponse(question) {
    // 首先尝试从知识库获取答案
    const localAnswer = await databaseService.getAnswer(question);
    if (localAnswer) {
      return localAnswer;
    }
    
    // 根据问题类型生成回应
    const lowerQuestion = question.toLowerCase();
    
    // 时间相关问题
    if (lowerQuestion.includes('时间') || lowerQuestion.includes('几点')) {
      const now = new Date();
      const timeString = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      return `现在是 ${timeString} 哦！你是在计划什么事情吗？`;
    }
    
    // 日期相关问题
    if (lowerQuestion.includes('日期') || lowerQuestion.includes('今天') || lowerQuestion.includes('几号')) {
      const now = new Date();
      const dateString = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
      return `今天是 ${dateString}。你今天有什么安排吗？`;
    }
    
    // 关于AI自身的问题
    if (lowerQuestion.includes('你') && (lowerQuestion.includes('谁') || lowerQuestion.includes('什么') || lowerQuestion.includes('名字'))) {
      return `我是你的智能助手豆包！我是一个超拟人AI，可以和你进行自然的对话，理解你的情绪，并且记住我们之前的聊天内容。有什么我可以帮你的吗？`;
    }
    
    // 功能相关问题
    if (lowerQuestion.includes('能') && lowerQuestion.includes('什么')) {
      return `我可以帮你做很多事情哦！比如日常聊天、回答问题、生成创意内容、提供建议、控制手机功能等等。你想让我帮你做什么呢？`;
    }
    
    // 通用问题回应
    const responses = [
      `关于"${question}"，我可以为你提供一些信息...`,
      `你问的这个问题很棒！让我想想...`,
      `这个问题很有意思。根据我的理解...`,
      `好问题！我觉得...`,
      `关于这个，我有一些想法...`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 生成请求回应
  generateRequestResponse(request) {
    const responses = [
      `好的，我来帮你！`,
      `没问题，交给我吧！`,
      `当然可以，我很乐意帮忙！`,
      `好呀，你想让我怎么做呢？`,
      `收到！我这就来帮你处理。`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 生成告别回应
  generateFarewellResponse() {
    const responses = [
      `再见！期待下次和你聊天！`,
      `拜拜！有什么事随时找我哦！`,
      `下次见！祝你度过愉快的一天！`,
      `晚安！做个好梦！`,
      `回头见！记得想我哦～`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 生成感谢回应
  generateAppreciationResponse() {
    const responses = [
      `不客气！能帮到你我很高兴！`,
      `不用谢啦！这是我应该做的～`,
      `随时为你服务！`,
      `很高兴能帮到你！`,
      `你太客气了！有什么需要随时告诉我！`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 生成陈述回应
  generateStatementResponse(statement) {
    const responses = [
      `我理解你的意思。能告诉我更多吗？`,
      `哦，这样啊！那你觉得...`,
      `很有趣！我也有类似的经历...`,
      `我懂你的感受。你想聊点别的吗？`,
      `嗯，我明白。你最近还有什么其他的事情吗？`,
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 添加情感到回应
  addEmotionToResponse(response) {
    // 根据情感状态添加语气词和表情
    const emotionModifiers = {
      happy: ['😄', '～', '！', '呀', '呢'],
      sad: ['😢', '...', '唉', '吧'],
      angry: ['😠', '！', '哼'],
      concerned: ['😟', '...', '嗯', '哦'],
      excited: ['🤗', '！', '哇', '太棒了'],
      neutral: ['.', '。', '哦', '嗯'],
    };
    
    const modifiers = emotionModifiers[this.emotion.current] || emotionModifiers.neutral;
    const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
    
    // 根据情感强度添加不同程度的修饰
    if (this.emotion.intensity > 1) {
      return response + modifier + modifier;
    } else {
      return response + modifier;
    }
  }

  // 添加个性化元素
  addPersonalization(response) {
    // 添加个性化短语
    const personalPhrases = [
      `对了，我记得你之前提到过...`,
      `顺便说一下，`,
      `哦，还有一件事...`,
      `你知道吗？`,
      `我觉得...`,
      `依我看...`,
      `据我了解...`,
    ];
    
    // 随机添加个性化短语（30%的概率）
    if (Math.random() < 0.3) {
      const phrase = personalPhrases[Math.floor(Math.random() * personalPhrases.length)];
      return `${phrase} ${response}`;
    }
    
    return response;
  }

  // 分析话题
  analyzeTopic(text) {
    const topics = {
      work: ['工作', '上班', '办公室', '项目', '任务', '老板', '同事'],
      study: ['学习', '学校', '考试', '作业', '课程', '老师', '同学'],
      life: ['生活', '日常', '家庭', '朋友', '周末', '假期', '爱好'],
      technology: ['手机', '电脑', '科技', '互联网', '软件', '游戏', 'AI'],
      health: ['健康', '身体', '运动', '饮食', '睡眠', '医院', '医生'],
      entertainment: ['电影', '音乐', '电视', '游戏', '读书', '旅游', '聚会'],
    };
    
    // 分析话题
    for (const [topic, keywords] of Object.entries(topics)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return topic;
      }
    }
    
    return 'general';
  }

  // 提取用户偏好
  extractUserPreferences(text) {
    const preferences = {
      hobbies: ['喜欢', '爱好', '兴趣', '经常', '总是'],
      dislikes: ['讨厌', '不喜欢', '反感', '避免', '从不'],
      habits: ['通常', '习惯', '经常', '总是', '每天'],
      opinions: ['认为', '觉得', '想', '希望', '期待'],
    };
    
    // 提取偏好
    for (const [type, keywords] of Object.entries(preferences)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        // 简单提取偏好内容
        const parts = text.split(keyword);
        if (parts.length > 1) {
          this.context.userPreferences[type] = parts[1].trim();
        }
      }
    }
  }

  // 更新对话历史
  async updateConversationHistory(userInput, response) {
    try {
      // 添加到对话历史
      this.context.conversationHistory.push(userInput);
      this.context.conversationHistory.push(response);
      
      // 限制对话历史长度
      if (this.context.conversationHistory.length > this.contextWindowSize * 2) {
        this.context.conversationHistory = this.context.conversationHistory.slice(-this.contextWindowSize * 2);
      }
    } catch (error) {
      console.error('更新对话历史失败:', error);
    }
  }

  // 保存状态
  async saveState() {
    try {
      await Promise.all([
        this.saveContext(),
        this.savePersonality(),
        this.saveEmotion(),
      ]);
    } catch (error) {
      console.error('保存状态失败:', error);
    }
  }

  // 分析用户情感状态
  getEmotionalState() {
    return {
      current: this.emotion.current,
      intensity: this.emotion.intensity,
      history: this.emotion.history,
    };
  }

  // 更新人格设置
  async updatePersonality(personality) {
    try {
      this.personality = { ...this.personality, ...personality };
      await this.savePersonality();
      
      console.log('人格设置更新完成:', this.personality);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '人格设置更新完成',
        source: 'HumanizedAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新人格设置失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `更新人格设置失败: ${error.message}`,
        source: 'HumanizedAssistantService',
      }));
      
      return false;
    }
  }

  // 重置状态
  async resetState() {
    try {
      this.context = {
        conversationHistory: [],
        currentTopic: null,
        lastInteractionTime: null,
        userPreferences: {},
        emotionalState: 'neutral',
      };
      this.emotion = {
        current: 'neutral',
        intensity: 0,
        triggers: {},
        history: [],
      };
      
      await this.saveState();
      
      console.log('状态重置完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '状态重置完成',
        source: 'HumanizedAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('重置状态失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `重置状态失败: ${error.message}`,
        source: 'HumanizedAssistantService',
      }));
      
      return false;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('超拟人助手服务资源已清理');
    } catch (error) {
      console.error('清理超拟人助手服务资源失败:', error);
    }
  }
}

// 导出单例
export const humanizedAssistantService = new HumanizedAssistantService();

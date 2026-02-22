import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { networkService } from './NetworkService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const QA_STORAGE_KEY = '@SmartQA:data';

class SmartQAService {
  constructor() {
    this.qaHistory = [];
    this.favoriteQuestions = [];
    this.knowledgeCategories = [
      'general',
      'science',
      'technology',
      'history',
      'geography',
      'mathematics',
      'literature',
      'art',
      'music',
      'sports',
      'health',
      'finance',
      'legal',
      'education',
      'career',
    ];
    this.isProcessing = false;
  }

  async initialize() {
    try {
      console.log('初始化智能问答服务...');
      await this.loadData();
      this.isInitialized = true;
      console.log('智能问答服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '智能问答服务初始化完成',
        source: 'SmartQAService',
      }));
      
      return true;
    } catch (error) {
      console.error('初始化智能问答服务失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `初始化智能问答服务失败: ${error.message}`,
        source: 'SmartQAService',
      }));
      
      return false;
    }
  }

  async loadData() {
    try {
      const data = await AsyncStorage.getItem(QA_STORAGE_KEY);
      if (data) {
        const parsedData = JSON.parse(data);
        this.qaHistory = parsedData.qaHistory || [];
        this.favoriteQuestions = parsedData.favoriteQuestions || [];
      }
    } catch (error) {
      console.error('加载问答数据失败:', error);
    }
  }

  async saveData() {
    try {
      const data = {
        qaHistory: this.qaHistory,
        favoriteQuestions: this.favoriteQuestions,
      };
      await AsyncStorage.setItem(QA_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('保存问答数据失败:', error);
    }
  }

  async askQuestion(question, category = 'general', options = {}) {
    try {
      console.log(`询问问题: ${question}, 类别: ${category}`);
      
      if (this.isProcessing) {
        throw new Error('正在处理中，请稍后再试');
      }
      
      this.isProcessing = true;
      
      const isOnline = await networkService.isOnline();
      if (!isOnline && !options.offlineMode) {
        throw new Error('网络连接不可用，无法回答问题');
      }
      
      // 实际项目中，这里应该调用真实的问答API
      // 这里使用模拟数据
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const answer = this.generateAnswer(question, category, isOnline);
      
      const qaResult = {
        id: Date.now().toString(),
        question,
        answer,
        category,
        options,
        isOnline,
        timestamp: new Date().toISOString(),
      };
      
      this.qaHistory.unshift(qaResult);
      if (this.qaHistory.length > 50) {
        this.qaHistory = this.qaHistory.slice(0, 50);
      }
      
      await this.saveData();
      
      this.isProcessing = false;
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `回答问题: ${question}`,
        source: 'SmartQAService',
      }));
      
      return qaResult;
    } catch (error) {
      console.error('回答问题失败:', error);
      this.isProcessing = false;
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `回答问题失败: ${error.message}`,
        source: 'SmartQAService',
      }));
      
      throw error;
    }
  }

  generateAnswer(question, category, isOnline) {
    const lowerQuestion = question.toLowerCase();
    
    // 简单的问答逻辑
    if (lowerQuestion.includes('hello') || lowerQuestion.includes('hi') || lowerQuestion.includes('hey')) {
      return '你好！有什么我可以帮助你的吗？';
    } else if (lowerQuestion.includes('how are you') || lowerQuestion.includes('how r u')) {
      return '我很好，谢谢！你呢？';
    } else if (lowerQuestion.includes('thank you') || lowerQuestion.includes('thanks')) {
      return '不客气！';
    } else if (lowerQuestion.includes('what is your name') || lowerQuestion.includes('who are you')) {
      return '我是你的智能助手，可以回答你的各种问题。';
    } else if (lowerQuestion.includes('what time is it') || lowerQuestion.includes('current time')) {
      const now = new Date();
      return `现在是 ${now.getHours()}:${now.getMinutes()} ${now.getHours() >= 12 ? '下午' : '上午'}`;
    } else if (lowerQuestion.includes('what is the weather') || lowerQuestion.includes('weather today')) {
      return isOnline ? '今天天气晴朗，温度25度' : '离线状态，无法获取天气信息';
    } else if (lowerQuestion.includes('who invented') || lowerQuestion.includes('invented by')) {
      return `根据我的知识，${question.split('who invented')[1] || question.split('invented by')[1]} 是由某位科学家发明的。`;
    } else if (lowerQuestion.includes('when was') || lowerQuestion.includes('born in')) {
      return `根据我的知识，${question.split('when was')[1] || question.split('born in')[1]} 出生于某个年份。`;
    } else if (lowerQuestion.includes('how to') || lowerQuestion.includes('how do I')) {
      return `要${question.split('how to')[1] || question.split('how do I')[1]}，你可以按照以下步骤操作：1. 第一步 2. 第二步 3. 第三步`;
    } else if (lowerQuestion.includes('why') || lowerQuestion.includes('because')) {
      return `因为${question.split('why')[1] || question.split('because')[1]}，所以会发生这种情况。`;
    } else {
      return `这是一个关于${category}的问题。${isOnline ? '根据我的知识' : '根据我的本地知识'}，${question}的答案是：这是一个示例回答。实际项目中，这里会调用真实的问答API来获取准确的答案。`;
    }
  }

  async getQAHIstory() {
    return this.qaHistory;
  }

  async clearQAHIstory() {
    this.qaHistory = [];
    await this.saveData();
    return true;
  }

  async addToFavoriteQuestions(qaId) {
    const qaItem = this.qaHistory.find(item => item.id === qaId);
    if (qaItem) {
      const existing = this.favoriteQuestions.find(item => item.id === qaId);
      if (!existing) {
        this.favoriteQuestions.push({ ...qaItem, favoritedAt: new Date().toISOString() });
        await this.saveData();
      }
    }
    return this.favoriteQuestions;
  }

  async removeFromFavoriteQuestions(qaId) {
    this.favoriteQuestions = this.favoriteQuestions.filter(item => item.id !== qaId);
    await this.saveData();
    return this.favoriteQuestions;
  }

  async getFavoriteQuestions() {
    return this.favoriteQuestions;
  }

  async getKnowledgeCategories() {
    return this.knowledgeCategories;
  }

  async getRecommendedQuestions(category = 'general', limit = 5) {
    try {
      console.log(`获取推荐问题: ${category}, 限制: ${limit}`);
      
      // 实际项目中，这里应该调用真实的推荐API
      // 这里使用模拟数据
      const recommendedQuestions = this.generateRecommendedQuestions(category, limit);
      
      return recommendedQuestions;
    } catch (error) {
      console.error('获取推荐问题失败:', error);
      throw error;
    }
  }

  generateRecommendedQuestions(category, limit) {
    const mockQuestions = {
      general: [
        '什么是人工智能？',
        '如何保持健康的生活方式？',
        '什么是区块链？',
        '如何提高学习效率？',
        '什么是元宇宙？',
      ],
      science: [
        '什么是黑洞？',
        '进化论的主要观点是什么？',
        '量子力学的基本原理是什么？',
        '什么是相对论？',
        '宇宙大爆炸理论是什么？',
      ],
      technology: [
        '什么是云计算？',
        '人工智能和机器学习的区别是什么？',
        '什么是5G技术？',
        '区块链技术的应用有哪些？',
        '什么是物联网？',
      ],
      history: [
        '第二次世界大战的起因是什么？',
        '秦始皇统一中国的时间是什么时候？',
        '美国独立战争的时间是什么时候？',
        '法国大革命的影响是什么？',
        '工业革命开始于什么时候？',
      ],
      geography: [
        '世界上最高的山峰是什么？',
        '亚马逊河有多长？',
        '撒哈拉沙漠的面积是多少？',
        '世界上最大的国家是哪个？',
        '中国的首都是哪里？',
      ],
    };
    
    return mockQuestions[category] || mockQuestions.general;
  }

  async getRelatedQuestions(question, limit = 5) {
    try {
      console.log(`获取相关问题: ${question}, 限制: ${limit}`);
      
      // 实际项目中，这里应该调用真实的相关问题API
      // 这里使用模拟数据
      const relatedQuestions = [
        `关于${question}的相关问题1`,
        `关于${question}的相关问题2`,
        `关于${question}的相关问题3`,
      ];
      
      return relatedQuestions;
    } catch (error) {
      console.error('获取相关问题失败:', error);
      throw error;
    }
  }

  async provideFeedback(qaId, feedback) {
    try {
      console.log(`提供反馈: ${qaId}, ${feedback}`);
      
      const qaItem = this.qaHistory.find(item => item.id === qaId);
      if (qaItem) {
        qaItem.feedback = feedback;
        qaItem.feedbackAt = new Date().toISOString();
        await this.saveData();
      }
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `提供反馈: ${feedback}`,
        source: 'SmartQAService',
      }));
      
      return true;
    } catch (error) {
      console.error('提供反馈失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `提供反馈失败: ${error.message}`,
        source: 'SmartQAService',
      }));
      
      throw error;
    }
  }
}

export const smartQAService = new SmartQAService();

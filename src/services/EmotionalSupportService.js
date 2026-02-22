import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EMOTIONAL_STORAGE_KEY = '@EmotionalSupport:data';

class EmotionalSupportService {
  constructor() {
    this.conversations = [];
    this.moodHistory = [];
    this.emotionalResources = [
      {
        id: '1',
        title: '深呼吸练习',
        description: '通过深呼吸来缓解压力和焦虑',
        type: 'exercise',
        duration: '5分钟',
        difficulty: '简单',
        category: 'anxiety',
        content: '1. 找一个安静的地方坐下或躺下\n2. 闭上眼睛，放松全身\n3. 慢慢地吸气，数到4\n4. 屏住呼吸，数到4\n5. 慢慢地呼气，数到6\n6. 重复这个过程5分钟',
      },
      {
        id: '2',
        title: '积极 affirmations',
        description: '通过积极的自我对话来提升情绪',
        type: 'affirmation',
        duration: '3分钟',
        difficulty: '简单',
        category: 'depression',
        content: '1. 我是有价值的\n2. 我值得被爱\n3. 我有能力克服困难\n4. 今天是新的一天，充满了机会\n5. 我对自己有信心',
      },
      {
        id: '3',
        title: '正念冥想',
        description: '通过正念冥想来提高专注力和情绪稳定性',
        type: 'meditation',
        duration: '10分钟',
        difficulty: '中等',
        category: 'stress',
        content: '1. 找一个舒适的姿势坐下\n2. 闭上眼睛，专注于你的呼吸\n3. 当思绪飘走时，温柔地将注意力带回呼吸\n4. 观察你的想法和感受，但不评判它们\n5. 持续10分钟',
      },
    ];
    this.emotionCategories = [
      'happy',
      'sad',
      'angry',
      'anxious',
      'stressed',
      'lonely',
      'confused',
      'frustrated',
      'overwhelmed',
      'grateful',
    ];
  }

  async initialize() {
    try {
      console.log('初始化情感支持服务...');
      await this.loadData();
      this.isInitialized = true;
      console.log('情感支持服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '情感支持服务初始化完成',
        source: 'EmotionalSupportService',
      }));
      
      return true;
    } catch (error) {
      console.error('初始化情感支持服务失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `初始化情感支持服务失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      return false;
    }
  }

  async loadData() {
    try {
      const data = await AsyncStorage.getItem(EMOTIONAL_STORAGE_KEY);
      if (data) {
        const parsedData = JSON.parse(data);
        this.conversations = parsedData.conversations || [];
        this.moodHistory = parsedData.moodHistory || [];
      }
    } catch (error) {
      console.error('加载情感数据失败:', error);
    }
  }

  async saveData() {
    try {
      const data = {
        conversations: this.conversations,
        moodHistory: this.moodHistory,
      };
      await AsyncStorage.setItem(EMOTIONAL_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('保存情感数据失败:', error);
    }
  }

  async startConversation(mood, initialMessage) {
    try {
      console.log('开始情感对话:', mood);
      
      const newConversation = {
        id: Date.now().toString(),
        mood,
        initialMessage,
        messages: [
          {
            id: '1',
            sender: 'user',
            content: initialMessage,
            timestamp: new Date().toISOString(),
          },
          {
            id: '2',
            sender: 'assistant',
            content: this.generateInitialResponse(mood),
            timestamp: new Date().toISOString(),
          },
        ],
        startTime: new Date().toISOString(),
        endTime: null,
        status: 'active', // active, ended
        moodChanges: [
          {
            mood,
            timestamp: new Date().toISOString(),
            note: '对话开始',
          },
        ],
      };
      
      this.conversations.unshift(newConversation);
      if (this.conversations.length > 20) {
        this.conversations = this.conversations.slice(0, 20);
      }
      
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `开始情感对话: ${mood}`,
        source: 'EmotionalSupportService',
      }));
      
      return newConversation;
    } catch (error) {
      console.error('开始情感对话失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始情感对话失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      throw error;
    }
  }

  generateInitialResponse(mood) {
    const responses = {
      happy: '很高兴听到你心情愉快！能分享一下是什么让你这么开心吗？',
      sad: '我很抱歉听到你心情低落。想聊聊是什么让你感到难过吗？我在这里倾听。',
      angry: '我能理解你现在很生气。能告诉我是什么事让你这么愤怒吗？',
      anxious: '焦虑是很常见的感受。想聊聊是什么让你感到焦虑吗？我会尽力帮助你。',
      stressed: '压力大的时候确实很难受。想分享一下是什么给你带来了压力吗？',
      lonely: '感到孤独是很痛苦的。想聊聊你的感受吗？我在这里陪伴你。',
      confused: '困惑的时候确实会让人感到不安。想聊聊你正在经历的事情吗？',
      frustrated: '挫折感确实会让人难受。想分享一下是什么让你感到沮丧吗？',
      overwhelmed: '当事情太多时，确实会感到不知所措。想聊聊你现在面临的挑战吗？',
      grateful: '感恩是一种美好的情感。能分享一下你感恩的事情吗？',
    };
    
    return responses[mood] || '我在这里倾听你的感受。想聊聊你现在的心情吗？';
  }

  async continueConversation(conversationId, message) {
    try {
      console.log('继续情感对话:', conversationId);
      
      const conversation = this.conversations.find(c => c.id === conversationId);
      if (!conversation) {
        throw new Error('对话不存在');
      }
      
      if (conversation.status === 'ended') {
        throw new Error('对话已结束');
      }
      
      // 添加用户消息
      conversation.messages.push({
        id: Date.now().toString(),
        sender: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      });
      
      // 生成助手回复
      const response = this.generateResponse(message, conversation.mood);
      conversation.messages.push({
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      });
      
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `继续情感对话: ${conversationId}`,
        source: 'EmotionalSupportService',
      }));
      
      return conversation;
    } catch (error) {
      console.error('继续情感对话失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `继续情感对话失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      throw error;
    }
  }

  generateResponse(message, mood) {
    // 简单的情感回复逻辑
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('thank you') || lowerMessage.includes('thanks')) {
      return '不客气！我很高兴能帮到你。';
    } else if (lowerMessage.includes('i feel') || lowerMessage.includes('i am')) {
      return '谢谢你分享你的感受。这对我理解你现在的状态很有帮助。你想进一步聊聊这个感受吗？';
    } else if (lowerMessage.includes('help') || lowerMessage.includes('advice')) {
      return '我很乐意帮助你。能具体说说你需要哪方面的建议吗？';
    } else if (lowerMessage.includes('worried') || lowerMessage.includes('scared')) {
      return '担心和恐惧是很正常的感受。你能分享一下具体在担心什么吗？';
    } else if (lowerMessage.includes('sad') || lowerMessage.includes('depressed')) {
      return '感到悲伤是很正常的。记住，这种感觉不会永远持续下去。你想聊聊是什么让你感到悲伤吗？';
    } else if (lowerMessage.includes('angry') || lowerMessage.includes('mad')) {
      return '愤怒是一种自然的情绪反应。能告诉我是什么触发了这种情绪吗？';
    } else {
      return '我在认真听你说。请继续分享你的感受，我在这里支持你。';
    }
  }

  async endConversation(conversationId, finalMood, note) {
    try {
      console.log('结束情感对话:', conversationId);
      
      const conversation = this.conversations.find(c => c.id === conversationId);
      if (!conversation) {
        throw new Error('对话不存在');
      }
      
      conversation.status = 'ended';
      conversation.endTime = new Date().toISOString();
      conversation.moodChanges.push({
        mood: finalMood,
        timestamp: new Date().toISOString(),
        note: note || '对话结束',
      });
      
      // 添加结束消息
      conversation.messages.push({
        id: Date.now().toString(),
        sender: 'assistant',
        content: this.generateEndingResponse(finalMood),
        timestamp: new Date().toISOString(),
      });
      
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `结束情感对话: ${conversationId}`,
        source: 'EmotionalSupportService',
      }));
      
      return conversation;
    } catch (error) {
      console.error('结束情感对话失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `结束情感对话失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      throw error;
    }
  }

  generateEndingResponse(finalMood) {
    const responses = {
      happy: '很高兴看到你现在心情好多了！记住，无论何时你需要倾听和支持，我都在这里。',
      sad: '虽然你现在可能仍然感到难过，但我相信你会慢慢好起来的。如果你需要再次聊聊，我随时在这里。',
      angry: '希望这次对话能帮助你缓解一些愤怒的情绪。记住，表达和处理情绪是健康的。',
      anxious: '焦虑是很常见的，重要的是我们如何应对它。如果你需要更多的支持，我在这里。',
      stressed: '希望这次对话能帮助你减轻一些压力。记得照顾好自己，给自己一些休息的时间。',
      lonely: '你并不孤独，我在这里陪伴你。如果你需要再次聊聊，随时告诉我。',
      confused: '困惑是暂时的，随着时间的推移，事情会变得更加清晰。如果你需要更多的帮助，我在这里。',
      frustrated: '挫折是成长的一部分，它会让你变得更加坚强。记住，我在这里支持你。',
      overwhelmed: '当事情太多时，记得一步一步来。如果你需要更多的支持，我在这里。',
      grateful: '感恩是一种美好的情感，它能帮助我们看到生活中的积极面。很高兴能和你分享这些。',
    };
    
    return responses[finalMood] || '谢谢你的分享。记住，无论何时你需要倾听和支持，我都在这里。';
  }

  async trackMood(mood, intensity, note) {
    try {
      console.log('跟踪情绪:', mood, intensity);
      
      const moodEntry = {
        id: Date.now().toString(),
        mood,
        intensity: Math.max(1, Math.min(10, intensity)), // 限制在1-10之间
        note: note || '',
        timestamp: new Date().toISOString(),
      };
      
      this.moodHistory.unshift(moodEntry);
      if (this.moodHistory.length > 100) {
        this.moodHistory = this.moodHistory.slice(0, 100);
      }
      
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `跟踪情绪: ${mood} (${intensity}/10)`,
        source: 'EmotionalSupportService',
      }));
      
      return moodEntry;
    } catch (error) {
      console.error('跟踪情绪失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `跟踪情绪失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      throw error;
    }
  }

  async getMoodHistory(startDate, endDate) {
    try {
      console.log('获取情绪历史');
      
      let filteredHistory = this.moodHistory;
      if (startDate && endDate) {
        filteredHistory = this.moodHistory.filter(entry => {
          const entryDate = new Date(entry.timestamp);
          return entryDate >= new Date(startDate) && entryDate <= new Date(endDate);
        });
      }
      
      return filteredHistory;
    } catch (error) {
      console.error('获取情绪历史失败:', error);
      throw error;
    }
  }

  async getMoodInsights() {
    try {
      console.log('获取情绪洞察');
      
      if (this.moodHistory.length === 0) {
        return {
          message: '还没有足够的情绪数据来生成洞察',
          data: null,
        };
      }
      
      // 计算平均情绪强度
      const avgIntensity = this.moodHistory.reduce((sum, entry) => sum + entry.intensity, 0) / this.moodHistory.length;
      
      // 统计最常见的情绪
      const moodCounts = {};
      this.moodHistory.forEach(entry => {
        moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
      });
      
      const mostCommonMood = Object.keys(moodCounts).reduce((a, b) => moodCounts[a] > moodCounts[b] ? a : b);
      
      // 计算情绪趋势（简单的线性回归）
      const recentMoods = this.moodHistory.slice(0, 7); // 最近7天
      let trend = 'stable';
      if (recentMoods.length >= 3) {
        const firstHalf = recentMoods.slice(0, Math.floor(recentMoods.length / 2));
        const secondHalf = recentMoods.slice(Math.floor(recentMoods.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, entry) => sum + entry.intensity, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, entry) => sum + entry.intensity, 0) / secondHalf.length;
        
        if (secondAvg - firstAvg > 1) {
          trend = 'improving';
        } else if (firstAvg - secondAvg > 1) {
          trend = 'declining';
        }
      }
      
      return {
        message: '情绪洞察分析完成',
        data: {
          averageIntensity: avgIntensity.toFixed(1),
          mostCommonMood,
          moodCount: this.moodHistory.length,
          trend,
          recentMoods: recentMoods.slice(0, 5),
        },
      };
    } catch (error) {
      console.error('获取情绪洞察失败:', error);
      throw error;
    }
  }

  async getEmotionalResources(category) {
    try {
      console.log('获取情感资源:', category);
      
      let filteredResources = this.emotionalResources;
      if (category) {
        filteredResources = this.emotionalResources.filter(resource => resource.category === category);
      }
      
      return filteredResources;
    } catch (error) {
      console.error('获取情感资源失败:', error);
      throw error;
    }
  }

  async getConversations() {
    return this.conversations;
  }

  async getConversation(conversationId) {
    return this.conversations.find(c => c.id === conversationId);
  }

  async getEmotionCategories() {
    return this.emotionCategories;
  }

  async clearData() {
    try {
      this.conversations = [];
      this.moodHistory = [];
      await AsyncStorage.removeItem(EMOTIONAL_STORAGE_KEY);
      console.log('情感数据已清空');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '情感数据已清空',
        source: 'EmotionalSupportService',
      }));
      
      return true;
    } catch (error) {
      console.error('清空情感数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清空情感数据失败: ${error.message}`,
        source: 'EmotionalSupportService',
      }));
      
      throw error;
    }
  }
}

export const emotionalSupportService = new EmotionalSupportService();

import * as Network from 'expo-network';
import * as SQLite from 'expo-sqlite';
import { ggufModelService } from './index';

class SmartAssistantService {
  constructor() {
    this.db = SQLite.openDatabase('smart_assistant.db');
    this.initDatabase();
  }

  // 初始化数据库
  initDatabase() {
    this.db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS assistant_knowledge (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category TEXT,
          question TEXT,
          answer TEXT,
          usage_count INTEGER DEFAULT 0,
          created_at INTEGER
        );
        
        CREATE TABLE IF NOT EXISTS creative_templates (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT,
          template TEXT,
          example TEXT,
          created_at INTEGER
        );
        
        CREATE TABLE IF NOT EXISTS user_preferences (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          key TEXT UNIQUE,
          value TEXT,
          updated_at INTEGER
        );`
      );
    });
  }

  // 智能回复
  async generateResponse(message) {
    try {
      // 检查网络连接
      const networkState = await Network.getNetworkStateAsync();
      const isConnected = networkState.isConnected;

      // 分析消息类型
      const messageType = this.analyzeMessageType(message);
      
      // 尝试使用GGUF模型生成回复
      let response = await this.generateResponseWithGGUF(message, isConnected);
      
      // 如果GGUF模型未启用或生成失败，使用传统方法
      if (!response) {
        // 根据消息类型生成回复
        switch (messageType) {
          case 'greeting':
            response = this.generateGreetingResponse();
            break;
          case 'question':
            response = await this.generateQuestionResponse(message, isConnected);
            break;
          case 'creative':
            response = await this.generateCreativeResponse(message, isConnected);
            break;
          case 'command':
            response = this.generateCommandResponse(message);
            break;
          default:
            response = this.generateGeneralResponse(message);
        }
      }

      // 保存对话到本地
      await this.saveConversation(message, response);

      return response;
    } catch (error) {
      console.error('生成回复错误:', error);
      return '抱歉，我暂时无法回答这个问题。请稍后再试。';
    }
  }

  // 使用GGUF模型生成回复
  async generateResponseWithGGUF(message, isConnected) {
    try {
      // 检查GGUF模型服务是否可用
      // 注意：这里我们只是尝试使用GGUF模型，即使失败也不会影响传统回复
      
      // 准备模型路径（在实际应用中，这里需要指定真实的GGUF模型路径）
      const modelPath = 'path/to/your/model.gguf';
      
      // 尝试使用GGUF模型生成回复
      try {
        // 注意：由于我们使用的是模拟实现，这里可能会失败
        // 在实际应用中，需要确保模型文件存在
        const result = await ggufModelService.runModel(modelPath, message, {
          nThreads: 4,
          nCtx: 2048,
          quantization: 'int8',
        });
        
        if (result.success) {
          console.log('使用GGUF模型生成回复成功');
          return result.generatedText;
        }
      } catch (ggufError) {
        console.warn('使用GGUF模型生成回复失败，使用传统方法:', ggufError);
        // GGUF模型使用失败，返回null，让调用方使用传统方法
      }
      
      return null;
    } catch (error) {
      console.error('使用GGUF模型生成回复错误:', error);
      return null;
    }
  }

  // 分析消息类型
  analyzeMessageType(message) {
    const lowerMessage = message.toLowerCase();
    
    // 问候语
    const greetingKeywords = ['你好', '嗨', '哈喽', '早上好', '下午好', '晚上好', '晚安'];
    if (greetingKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'greeting';
    }

    // 问题
    if (lowerMessage.includes('?') || 
        lowerMessage.includes('什么') || 
        lowerMessage.includes('怎么') || 
        lowerMessage.includes('为什么') || 
        lowerMessage.includes('如何') || 
        lowerMessage.includes('是否') || 
        lowerMessage.includes('吗') || 
        lowerMessage.includes('呢')) {
      return 'question';
    }

    // 创意生成
    const creativeKeywords = ['写', '创作', '生成', '设计', '编', '故事', '文章', '诗歌', '歌词', '文案', '计划', '方案'];
    if (creativeKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'creative';
    }

    // 命令
    const commandKeywords = ['打开', '启动', '关闭', '停止', '设置', '调整', '修改', '帮忙'];
    if (commandKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return 'command';
    }

    return 'general';
  }

  // 生成问候语回复
  generateGreetingResponse() {
    const greetings = [
      '你好！很高兴见到你！今天有什么可以帮你的吗？',
      '嗨！最近怎么样？有什么我可以协助你的吗？',
      '哈喽！欢迎回来！今天想聊点什么呢？',
      '早上好！希望你今天过得愉快！有什么需要帮忙的吗？',
      '下午好！今天过得怎么样？有什么我可以帮你的吗？',
      '晚上好！今天辛苦了！有什么可以聊的吗？',
      '晚安！早点休息哦！明天有什么计划吗？'
    ];

    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  // 生成问题回复
  async generateQuestionResponse(question, isConnected) {
    // 先尝试从本地知识库获取答案
    const localAnswer = await this.getLocalAnswer(question);
    if (localAnswer) {
      return localAnswer;
    }

    // 根据问题类型生成回复
    const lowerQuestion = question.toLowerCase();
    
    // 时间相关问题
    if (lowerQuestion.includes('时间') || lowerQuestion.includes('几点')) {
      const now = new Date();
      const timeString = now.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      return `现在是 ${timeString}。`;
    }

    // 日期相关问题
    if (lowerQuestion.includes('日期') || lowerQuestion.includes('今天') || lowerQuestion.includes('几号')) {
      const now = new Date();
      const dateString = now.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long'
      });
      return `今天是 ${dateString}。`;
    }

    // 天气相关问题
    if (lowerQuestion.includes('天气')) {
      return isConnected 
        ? '抱歉，我暂时无法获取实时天气信息。你可以打开天气应用查看详细信息。'
        : '离线模式下无法获取天气信息，请连接网络后重试。';
    }

    // 关于AI自身的问题
    if (lowerQuestion.includes('你') && (lowerQuestion.includes('谁') || lowerQuestion.includes('什么') || lowerQuestion.includes('名字'))) {
      return '我是你的智能助手，一个运行在本地的AI助手，可以帮你聊天、回答问题、生成创意内容等。你可以叫我豆包！';
    }

    // 功能相关问题
    if (lowerQuestion.includes('能') && lowerQuestion.includes('什么')) {
      return '我可以帮你做很多事情，比如：\n1. 日常聊天\n2. 回答各种问题\n3. 生成创意内容（故事、诗歌、文案等）\n4. 提供实用建议\n5. 控制手机功能\n6. 自动玩游戏\n7. 识别图像中的文字和物品\n8. 翻译文本\n\n你想让我帮你做什么呢？';
    }

    // 通用问题回复
    return isConnected
      ? `关于"${question}"，我可以为你提供一些信息和建议。${this.generateGeneralAdvice(question)}`
      : `离线模式下，我可以尝试回答一些基本问题。${this.generateOfflineAdvice(question)}`;
  }

  // 生成创意回复
  async generateCreativeResponse(message, isConnected) {
    const lowerMessage = message.toLowerCase();

    // 故事生成
    if (lowerMessage.includes('故事')) {
      if (lowerMessage.includes('写') || lowerMessage.includes('生成') || lowerMessage.includes('编')) {
        return this.generateStory(message);
      }
    }

    // 诗歌生成
    if (lowerMessage.includes('诗') || lowerMessage.includes('诗歌')) {
      if (lowerMessage.includes('写') || lowerMessage.includes('生成') || lowerMessage.includes('作')) {
        return this.generatePoem(message);
      }
    }

    // 文案生成
    if (lowerMessage.includes('文案')) {
      if (lowerMessage.includes('写') || lowerMessage.includes('生成') || lowerMessage.includes('创作')) {
        return this.generateCopywriting(message);
      }
    }

    // 计划生成
    if (lowerMessage.includes('计划') || lowerMessage.includes('方案')) {
      if (lowerMessage.includes('做') || lowerMessage.includes('生成') || lowerMessage.includes('制定')) {
        return this.generatePlan(message);
      }
    }

    // 通用创意回复
    return '我可以帮你生成各种创意内容，比如故事、诗歌、文案、计划等。请告诉我你具体想要什么类型的创意内容，以及相关的主题或要求。';
  }

  // 生成命令回复
  generateCommandResponse(message) {
    const lowerMessage = message.toLowerCase();

    // 打开应用
    if (lowerMessage.includes('打开') || lowerMessage.includes('启动')) {
      if (lowerMessage.includes('设置')) {
        return '好的，我可以帮你打开设置应用。请稍等...';
      } else if (lowerMessage.includes('相机')) {
        return '好的，我可以帮你打开相机应用。请稍等...';
      } else if (lowerMessage.includes('相册')) {
        return '好的，我可以帮你打开相册应用。请稍等...';
      } else {
        return '好的，我可以帮你打开应用。请告诉我具体要打开什么应用？';
      }
    }

    // 关闭应用
    if (lowerMessage.includes('关闭') || lowerMessage.includes('停止')) {
      return '好的，我可以帮你关闭应用。请告诉我具体要关闭什么应用？';
    }

    // 设置相关
    if (lowerMessage.includes('设置') || lowerMessage.includes('调整') || lowerMessage.includes('修改')) {
      if (lowerMessage.includes('声音') || lowerMessage.includes('音量')) {
        return '好的，我可以帮你调整音量设置。请告诉我你想要调高还是调低音量？';
      } else if (lowerMessage.includes('亮度')) {
        return '好的，我可以帮你调整屏幕亮度。请告诉我你想要调亮还是调暗？';
      } else {
        return '好的，我可以帮你进行相关设置。请告诉我具体要设置什么？';
      }
    }

    return '好的，我可以帮你执行这个命令。请提供更多细节，以便我能更好地帮助你。';
  }

  // 生成通用回复
  generateGeneralResponse(message) {
    const responses = [
      `我收到了你的消息："${message}"。有什么我可以帮你的吗？`,
      `关于"${message}"，我很感兴趣。你能告诉我更多细节吗？`,
      `"${message}"，这是一个很好的话题！我可以为你提供更多相关信息。`,
      `我理解你的意思。你想让我帮你做什么呢？`,
      `好的，我明白了。有什么具体的问题或需求吗？`
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 生成故事
  generateStory(message) {
    const storyThemes = [
      '冒险故事',
      '科幻故事',
      '童话故事',
      '悬疑故事',
      '爱情故事'
    ];

    const theme = storyThemes[Math.floor(Math.random() * storyThemes.length)];
    
    return `我来为你生成一个${theme}：\n\n从前，在一个遥远的地方，有一个勇敢的年轻人。一天，他/她发现了一个神秘的宝藏地图，于是决定踏上寻宝之旅。在旅途中，他/她遇到了各种挑战和困难，但凭借着勇气和智慧，最终找到了宝藏，并明白了真正的财富不是金银财宝，而是旅途中的经历和成长。\n\n这个故事告诉我们，人生的意义在于不断探索和成长，而不是仅仅追求物质财富。`;
  }

  // 生成诗歌
  generatePoem(message) {
    const poemThemes = [
      '春天',
      '爱情',
      '友情',
      '自然',
      '梦想'
    ];

    const theme = poemThemes[Math.floor(Math.random() * poemThemes.length)];
    
    return `我来为你写一首关于${theme}的诗：\n\n《${theme}》\n\n${theme}像一首无声的歌，\n在心中轻轻回荡。\n它带来希望和温暖，\n让生活充满阳光。\n\n每一个${theme}的瞬间，\n都是生命的礼物。\n让我们珍惜当下，\n让${theme}永远相伴。`;
  }

  // 生成文案
  generateCopywriting(message) {
    const copyTypes = [
      '产品推广',
      '活动宣传',
      '品牌介绍',
      '社交媒体',
      '广告标语'
    ];

    const type = copyTypes[Math.floor(Math.random() * copyTypes.length)];
    
    return `我来为你生成一段${type}文案：\n\n【震撼发布】\n\n全新升级，重磅来袭！\n\n我们很高兴地宣布，[产品名称]正式上市！\n\n这款产品采用最新技术，为你带来前所未有的体验。无论是性能还是设计，都达到了行业领先水平。\n\n现在购买，还可享受限时优惠！\n\n数量有限，先到先得！\n\n[品牌名称]，为品质生活而生！`;
  }

  // 生成计划
  generatePlan(message) {
    return `我来为你制定一个计划：\n\n【详细计划】\n\n1. **准备阶段**（1-2天）\n   - 收集相关信息\n   - 确定具体目标\n   - 制定时间表\n\n2. **执行阶段**（3-5天）\n   - 按照计划逐步实施\n   - 定期检查进度\n   - 及时调整策略\n\n3. **总结阶段**（1天）\n   - 评估结果\n   - 总结经验教训\n   - 制定后续计划\n\n这个计划可以根据具体情况进行调整，希望对你有所帮助！`;
  }

  // 生成通用建议
  generateGeneralAdvice(question) {
    const advices = [
      '\n\n建议你可以通过以下方式获取更多相关信息：\n1. 查阅相关书籍和资料\n2. 咨询专业人士\n3. 搜索互联网\n4. 与他人交流讨论',
      '\n\n根据我的了解，关于这个问题，你可以考虑以下几个方面：\n1. 从多个角度分析问题\n2. 参考他人的经验和建议\n3. 结合实际情况做出决策\n4. 保持开放的心态，不断学习',
      '\n\n对于这个问题，我有以下几点建议：\n1. 明确自己的需求和目标\n2. 收集足够的信息\n3. 权衡利弊，做出选择\n4. 勇于尝试，不断调整'
    ];

    return advices[Math.floor(Math.random() * advices.length)];
  }

  // 生成离线建议
  generateOfflineAdvice(question) {
    const offlineAdvices = [
      '\n\n在离线模式下，我可以为你提供一些基本的建议和信息。当你连接网络后，我可以为你提供更详细的内容。',
      '\n\n离线模式下，我会基于本地知识为你提供帮助。如果你需要更全面的信息，建议连接网络后再试。',
      '\n\n我是一个本地运行的AI助手，在离线模式下也能为你提供基本服务。有什么我可以帮你的吗？'
    ];

    return offlineAdvices[Math.floor(Math.random() * offlineAdvices.length)];
  }

  // 从本地知识库获取答案
  async getLocalAnswer(question) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'SELECT answer FROM assistant_knowledge WHERE question LIKE ? ORDER BY usage_count DESC LIMIT 1',
          [`%${question.substring(0, 50)}%`],
          (_, { rows }) => {
            if (rows.length > 0) {
              const answer = rows.item(0).answer;
              // 更新使用次数
              this.db.transaction(tx2 => {
                tx2.executeSql(
                  'UPDATE assistant_knowledge SET usage_count = usage_count + 1 WHERE answer = ?',
                  [answer]
                );
              });
              resolve(answer);
            } else {
              resolve(null);
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 保存对话到本地
  async saveConversation(question, answer) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO assistant_knowledge (category, question, answer, created_at) VALUES (?, ?, ?, ?)',
          ['conversation', question, answer, Date.now()],
          (_, { rowsAffected }) => {
            if (rowsAffected > 0) {
              resolve();
            } else {
              reject(new Error('保存失败'));
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 获取用户偏好设置
  async getUserPreference(key) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'SELECT value FROM user_preferences WHERE key = ?',
          [key],
          (_, { rows }) => {
            if (rows.length > 0) {
              resolve(rows.item(0).value);
            } else {
              resolve(null);
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 设置用户偏好
  async setUserPreference(key, value) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'INSERT OR REPLACE INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)',
          [key, value, Date.now()],
          (_, { rowsAffected }) => {
            if (rowsAffected > 0) {
              resolve();
            } else {
              reject(new Error('保存失败'));
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 清理旧数据
  async cleanupOldData(days = 30) {
    const cutoffTimestamp = Date.now() - (days * 24 * 60 * 60 * 1000);
    
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM assistant_knowledge WHERE created_at < ? AND usage_count < 5',
          [cutoffTimestamp]
        );
      },
      error => {
        reject(error);
      },
      () => {
        resolve();
      });
    });
  }
}

// 导出单例
export default new SmartAssistantService();
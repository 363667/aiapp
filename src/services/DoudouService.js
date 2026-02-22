import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import SmartAssistantService from './SmartAssistantService';
import { databaseService } from './index';

class DoudouService {
  constructor() {
    this.tools = [];
    this.skills = [];
    this.isInitialized = false;
  }

  async initialize() {
    try {
      console.log('初始化豆包服务...');
      
      // 加载工具和技能
      await this.loadTools();
      await this.loadSkills();
      
      this.isInitialized = true;
      console.log('豆包服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '豆包服务初始化完成',
        source: 'DoudouService',
      }));
      
      return true;
    } catch (error) {
      console.error('豆包服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `豆包服务初始化失败: ${error.message}`,
        source: 'DoudouService',
      }));
      
      return false;
    }
  }

  async loadTools() {
    try {
      // 定义内置工具
      this.tools = [
        {
          id: 'calculator',
          name: '计算器',
          description: '进行数学计算',
          icon: 'calculator',
          category: '实用工具',
          handler: this.calculate.bind(this),
        },
        {
          id: 'translator',
          name: '翻译',
          description: '中英文翻译',
          icon: 'language',
          category: '实用工具',
          handler: this.translate.bind(this),
        },
        {
          id: 'weather',
          name: '天气查询',
          description: '查询城市天气',
          icon: 'partly-sunny',
          category: '实用工具',
          handler: this.getWeather.bind(this),
        },
        {
          id: 'code_generator',
          name: '代码生成',
          description: '生成各种编程语言代码',
          icon: 'code-slash',
          category: '创意工具',
          handler: this.generateCode.bind(this),
        },
        {
          id: 'article_writer',
          name: '文章生成',
          description: '生成各种类型的文章',
          icon: 'document-text',
          category: '创意工具',
          handler: this.generateArticle.bind(this),
        },
        {
          id: 'poem_writer',
          name: '诗歌创作',
          description: '创作各种风格的诗歌',
          icon: 'book',
          category: '创意工具',
          handler: this.generatePoem.bind(this),
        },
        {
          id: 'schedule',
          name: '日程管理',
          description: '管理个人日程',
          icon: 'calendar',
          category: '生活工具',
          handler: this.manageSchedule.bind(this),
        },
        {
          id: 'recipe',
          name: '菜谱推荐',
          description: '推荐各种美食菜谱',
          icon: 'restaurant',
          category: '生活工具',
          handler: this.recommendRecipe.bind(this),
        },
      ];
      
      console.log('工具加载完成:', this.tools.length, '个工具');
    } catch (error) {
      console.error('加载工具失败:', error);
    }
  }

  async loadSkills() {
    try {
      // 定义内置技能
      this.skills = [
        {
          id: 'chat_enhance',
          name: '对话增强',
          description: '提升对话的连贯性和自然度',
          icon: 'chatbubbles',
          category: '核心技能',
          isInstalled: true,
        },
        {
          id: 'emotion_analysis',
          name: '情感分析',
          description: '分析用户情感并给出相应回应',
          icon: 'heart',
          category: '核心技能',
          isInstalled: true,
        },
        {
          id: 'context_understanding',
          name: '上下文理解',
          description: '更好地理解对话上下文',
          icon: 'layers',
          category: '核心技能',
          isInstalled: true,
        },
        {
          id: 'creative_writing',
          name: '创意写作',
          description: '生成富有创意的文本内容',
          icon: 'sparkles',
          category: '创意技能',
          isInstalled: true,
        },
        {
          id: 'knowledge_qa',
          name: '知识问答',
          description: '回答各种知识类问题',
          icon: 'school',
          category: '学习技能',
          isInstalled: true,
        },
      ];
      
      console.log('技能加载完成:', this.skills.length, '个技能');
    } catch (error) {
      console.error('加载技能失败:', error);
    }
  }

  async processMessage(userInput) {
    try {
      console.log('处理用户消息:', userInput);
      
      // 检查是否需要调用工具
      const toolCall = await this.checkToolCall(userInput);
      if (toolCall) {
        return await this.executeToolCall(toolCall);
      }
      
      // 检查是否需要调用技能
      const skillCall = await this.checkSkillCall(userInput);
      if (skillCall) {
        return await this.executeSkillCall(skillCall);
      }
      
      // 普通对话处理
      return await this.processConversation(userInput);
    } catch (error) {
      console.error('处理消息失败:', error);
      return '抱歉，我刚才有点忙，你能再说一遍吗？';
    }
  }

  async checkToolCall(userInput) {
    try {
      const lowerInput = userInput.toLowerCase();
      
      // 简单的工具调用检测
      for (const tool of this.tools) {
        if (lowerInput.includes(tool.name.toLowerCase())) {
          return {
            tool: tool,
            input: userInput,
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('检查工具调用失败:', error);
      return null;
    }
  }

  async executeToolCall(toolCall) {
    try {
      console.log('执行工具调用:', toolCall.tool.name);
      
      const result = await toolCall.tool.handler(toolCall.input);
      return result;
    } catch (error) {
      console.error('执行工具调用失败:', error);
      return `抱歉，${toolCall.tool.name}工具执行失败，请重试。`;
    }
  }

  async checkSkillCall(userInput) {
    try {
      // 这里可以实现更复杂的技能调用检测逻辑
      return null;
    } catch (error) {
      console.error('检查技能调用失败:', error);
      return null;
    }
  }

  async executeSkillCall(skillCall) {
    try {
      console.log('执行技能调用:', skillCall.skill.name);
      // 实现技能调用逻辑
      return `正在使用${skillCall.skill.name}技能...`;
    } catch (error) {
      console.error('执行技能调用失败:', error);
      return `抱歉，${skillCall.skill.name}技能执行失败，请重试。`;
    }
  }

  async processConversation(userInput) {
    try {
      // 使用现有的智能助手服务生成回复
      const response = await SmartAssistantService.generateResponse(userInput);
      return response;
    } catch (error) {
      console.error('处理对话失败:', error);
      return '抱歉，我刚才有点忙，你能再说一遍吗？';
    }
  }

  // 工具处理函数
  async calculate(input) {
    try {
      // 简单的数学计算处理
      const expression = input.replace(/[^0-9+\-*\/()\s]/g, '');
      if (expression) {
        // 安全的计算方式
        const result = eval(expression);
        return `计算结果：${expression} = ${result}`;
      }
      return '请输入有效的数学表达式，例如：2+3*4';
    } catch (error) {
      console.error('计算失败:', error);
      return '计算失败，请检查输入的表达式是否正确。';
    }
  }

  async translate(input) {
    try {
      // 简单的翻译处理
      const text = input.replace(/[翻译]/g, '').trim();
      if (text) {
        // 这里可以集成实际的翻译API
        return `翻译结果：这是对"${text}"的翻译`;
      }
      return '请输入要翻译的文本，例如：翻译 hello world';
    } catch (error) {
      console.error('翻译失败:', error);
      return '翻译失败，请重试。';
    }
  }

  async getWeather(input) {
    try {
      // 简单的天气查询处理
      const city = input.replace(/[天气查询]/g, '').trim();
      if (city) {
        // 这里可以集成实际的天气API
        return `${city}的天气：晴，25℃，微风`;
      }
      return '请输入要查询的城市，例如：北京天气';
    } catch (error) {
      console.error('查询天气失败:', error);
      return '查询天气失败，请重试。';
    }
  }

  async generateCode(input) {
    try {
      // 代码生成处理
      const requirement = input.replace(/[代码生成]/g, '').trim();
      if (requirement) {
        return `// 生成的代码\nfunction example() {\n  console.log("${requirement}");\n}`;
      }
      return '请输入代码生成的需求，例如：生成一个计算器函数';
    } catch (error) {
      console.error('生成代码失败:', error);
      return '生成代码失败，请重试。';
    }
  }

  async generateArticle(input) {
    try {
      // 文章生成处理
      const topic = input.replace(/[文章生成]/g, '').trim();
      if (topic) {
        return `# ${topic}\n\n这是一篇关于${topic}的文章。\n\n文章内容...`;
      }
      return '请输入文章的主题，例如：生成一篇关于人工智能的文章';
    } catch (error) {
      console.error('生成文章失败:', error);
      return '生成文章失败，请重试。';
    }
  }

  async generatePoem(input) {
    try {
      // 诗歌创作处理
      const theme = input.replace(/[诗歌创作]/g, '').trim();
      if (theme) {
        return `# ${theme}\n\n这是一首关于${theme}的诗歌。\n\n诗歌内容...`;
      }
      return '请输入诗歌的主题，例如：创作一首关于春天的诗歌';
    } catch (error) {
      console.error('创作诗歌失败:', error);
      return '创作诗歌失败，请重试。';
    }
  }

  async manageSchedule(input) {
    try {
      // 日程管理处理
      const schedule = input.replace(/[日程管理]/g, '').trim();
      if (schedule) {
        return `已添加日程：${schedule}`;
      }
      return '请输入要添加的日程，例如：明天下午3点开会';
    } catch (error) {
      console.error('管理日程失败:', error);
      return '管理日程失败，请重试。';
    }
  }

  async recommendRecipe(input) {
    try {
      // 菜谱推荐处理
      const ingredient = input.replace(/[菜谱推荐]/g, '').trim();
      if (ingredient) {
        return `${ingredient}的菜谱推荐：\n1. ${ingredient}炒肉丝\n2. ${ingredient}汤\n3. ${ingredient}沙拉`;
      }
      return '请输入食材名称，例如：推荐西红柿的菜谱';
    } catch (error) {
      console.error('推荐菜谱失败:', error);
      return '推荐菜谱失败，请重试。';
    }
  }

  // 获取工具列表
  getTools() {
    return this.tools;
  }

  // 获取技能列表
  getSkills() {
    return this.skills;
  }

  // 按分类获取工具
  getToolsByCategory(category) {
    return this.tools.filter(tool => tool.category === category);
  }

  // 按分类获取技能
  getSkillsByCategory(category) {
    return this.skills.filter(skill => skill.category === category);
  }

  // 搜索工具
  searchTools(query) {
    const lowerQuery = query.toLowerCase();
    return this.tools.filter(tool => 
      tool.name.toLowerCase().includes(lowerQuery) || 
      tool.description.toLowerCase().includes(lowerQuery)
    );
  }

  // 搜索技能
  searchSkills(query) {
    const lowerQuery = query.toLowerCase();
    return this.skills.filter(skill => 
      skill.name.toLowerCase().includes(lowerQuery) || 
      skill.description.toLowerCase().includes(lowerQuery)
    );
  }
}

const doudouService = new DoudouService();
export default doudouService;
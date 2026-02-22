import { Platform, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { learningModeService } from './LearningModeService';

const LEARNING_LIBRARY_PATH = `${FileSystem.documentDirectory}super_human_learning_library/`;
const LEARNING_DATA_STORAGE_KEY = 'super_human_learning_data';
const SETTINGS_STORAGE_KEY = 'super_human_learning_settings';

export class SuperHumanLearningService {
  constructor() {
    this.isInitialized = false;
    this.settings = {
      enabled: true,
      superHumanMode: true,
      superAIMode: true,
      dataImportEnabled: true,
      learningLibraryEnabled: true,
      maxLibrarySize: 1024 * 1024 * 1024, // 1GB
      maxDataItems: 10000,
      autoOrganizeEnabled: true,
      dataPath: LEARNING_LIBRARY_PATH,
      behaviorComplexity: 'superhuman', // basic, human, superhuman
      creativityLevel: 'high', // low, medium, high
      memoryRetention: 'permanent', // temporary, session, permanent
    };
    this.learningLibrary = {
      textData: [],
      imageData: [],
      videoData: [],
      processedData: [],
      humanBehaviors: [],
      superHumanBehaviors: [],
      knowledgeGraph: {},
    };
    this.performanceStats = {
      dataItemsProcessed: 0,
      dataItemsStored: 0,
      behaviorsLearned: 0,
      superHumanBehaviorsGenerated: 0,
      knowledgeGraphNodes: 0,
      errorCount: 0,
    };
  }

  async initialize() {
    try {
      console.log('初始化超拟人学习系统...');
      
      // 确保学习库目录存在
      await this.ensureLearningLibraryDirectory();
      
      // 加载设置
      await this.loadSettings();
      
      // 加载学习库数据
      await this.loadLearningLibrary();
      
      this.isInitialized = true;
      console.log('超拟人学习系统初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '超拟人学习系统初始化完成',
        source: 'SuperHumanLearningService',
      }));
      
      return true;
    } catch (error) {
      console.error('超拟人学习系统初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `超拟人学习系统初始化失败: ${error.message}`,
        source: 'SuperHumanLearningService',
      }));
      
      return false;
    }
  }

  async ensureLearningLibraryDirectory() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(LEARNING_LIBRARY_PATH);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(LEARNING_LIBRARY_PATH, { intermediates: true });
        console.log('学习库目录已创建:', LEARNING_LIBRARY_PATH);
      }
      
      // 创建子目录
      const subDirectories = ['text', 'images', 'videos', 'processed'];
      for (const subDir of subDirectories) {
        const subDirPath = `${LEARNING_LIBRARY_PATH}${subDir}/`;
        const subDirInfo = await FileSystem.getInfoAsync(subDirPath);
        if (!subDirInfo.exists) {
          await FileSystem.makeDirectoryAsync(subDirPath, { intermediates: true });
        }
      }
    } catch (error) {
      console.error('创建学习库目录失败:', error);
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      return this.settings;
    } catch (error) {
      console.error('加载超拟人学习设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      console.log('超拟人学习设置保存成功');
      return true;
    } catch (error) {
      console.error('保存超拟人学习设置失败:', error);
      return false;
    }
  }

  async loadLearningLibrary() {
    try {
      const libraryJson = await AsyncStorage.getItem(LEARNING_DATA_STORAGE_KEY);
      if (libraryJson) {
        this.learningLibrary = { ...this.learningLibrary, ...JSON.parse(libraryJson) };
      }
      console.log('学习库数据加载完成');
    } catch (error) {
      console.error('加载学习库数据失败:', error);
      this.learningLibrary = {
        textData: [],
        imageData: [],
        videoData: [],
        processedData: [],
        humanBehaviors: [],
        superHumanBehaviors: [],
        knowledgeGraph: {},
      };
    }
  }

  async saveLearningLibrary() {
    try {
      // 限制数据大小
      if (this.learningLibrary.textData.length > this.settings.maxDataItems) {
        this.learningLibrary.textData = this.learningLibrary.textData.slice(-this.settings.maxDataItems);
      }
      if (this.learningLibrary.imageData.length > this.settings.maxDataItems) {
        this.learningLibrary.imageData = this.learningLibrary.imageData.slice(-this.settings.maxDataItems);
      }
      if (this.learningLibrary.videoData.length > this.settings.maxDataItems) {
        this.learningLibrary.videoData = this.learningLibrary.videoData.slice(-this.settings.maxDataItems);
      }
      
      await AsyncStorage.setItem(LEARNING_DATA_STORAGE_KEY, JSON.stringify(this.learningLibrary));
      console.log('学习库数据保存完成');
    } catch (error) {
      console.error('保存学习库数据失败:', error);
    }
  }

  // 导入数据
  async importData(dataType, data) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      if (!this.settings.dataImportEnabled) {
        console.warn('数据导入功能已禁用');
        return false;
      }
      
      console.log(`导入${dataType}数据...`);
      
      let importedData = [];
      
      switch (dataType) {
        case 'text':
          importedData = await this.importTextData(data);
          break;
        case 'image':
          importedData = await this.importImageData(data);
          break;
        case 'video':
          importedData = await this.importVideoData(data);
          break;
        default:
          console.warn('不支持的数据类型:', dataType);
          return false;
      }
      
      // 处理导入的数据
      for (const item of importedData) {
        await this.processDataItem(item);
      }
      
      // 保存学习库
      await this.saveLearningLibrary();
      
      console.log(`${dataType}数据导入完成，共${importedData.length}项`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `${dataType}数据导入完成，共${importedData.length}项`,
        source: 'SuperHumanLearningService',
      }));
      
      return true;
    } catch (error) {
      console.error('导入数据失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 导入文字数据
  async importTextData(textData) {
    try {
      const textItems = Array.isArray(textData) ? textData : [textData];
      const importedItems = [];
      
      for (const text of textItems) {
        const textItem = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          text: text,
          type: 'text',
          timestamp: new Date().toISOString(),
          source: 'user_import',
          processed: false,
          understandingLevel: 'none',
        };
        
        this.learningLibrary.textData.push(textItem);
        importedItems.push(textItem);
      }
      
      return importedItems;
    } catch (error) {
      console.error('导入文字数据失败:', error);
      return [];
    }
  }

  // 导入图片数据
  async importImageData(imageData) {
    try {
      const imageItems = Array.isArray(imageData) ? imageData : [imageData];
      const importedItems = [];
      
      for (const image of imageItems) {
        // 复制图片到学习库目录
        const imageFileName = `image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.png`;
        const imagePath = `${LEARNING_LIBRARY_PATH}images/${imageFileName}`;
        
        // 实际应用中应使用FileSystem.copyAsync()
        // 这里模拟图片导入
        const imageItem = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          path: imagePath,
          originalPath: image,
          type: 'image',
          timestamp: new Date().toISOString(),
          source: 'user_import',
          processed: false,
          understandingLevel: 'none',
          metadata: {
            width: 0,
            height: 0,
            format: 'png',
            size: 0,
          },
        };
        
        this.learningLibrary.imageData.push(imageItem);
        importedItems.push(imageItem);
      }
      
      return importedItems;
    } catch (error) {
      console.error('导入图片数据失败:', error);
      return [];
    }
  }

  // 导入视频数据
  async importVideoData(videoData) {
    try {
      const videoItems = Array.isArray(videoData) ? videoData : [videoData];
      const importedItems = [];
      
      for (const video of videoItems) {
        // 复制视频到学习库目录
        const videoFileName = `video_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.mp4`;
        const videoPath = `${LEARNING_LIBRARY_PATH}videos/${videoFileName}`;
        
        // 实际应用中应使用FileSystem.copyAsync()
        // 这里模拟视频导入
        const videoItem = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          path: videoPath,
          originalPath: video,
          type: 'video',
          timestamp: new Date().toISOString(),
          source: 'user_import',
          processed: false,
          understandingLevel: 'none',
          metadata: {
            duration: 0,
            width: 0,
            height: 0,
            format: 'mp4',
            size: 0,
          },
        };
        
        this.learningLibrary.videoData.push(videoItem);
        importedItems.push(videoItem);
      }
      
      return importedItems;
    } catch (error) {
      console.error('导入视频数据失败:', error);
      return [];
    }
  }

  // 通过文件选择器导入数据
  async importDataFromFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ 
        type: '*/*',
        multiple: true,
      });
      
      if (result.canceled) {
        return false;
      }
      
      const importedFiles = [];
      
      for (const file of result.assets) {
        let dataType = 'unknown';
        
        // 根据文件类型判断数据类型
        if (file.mimeType.includes('text')) {
          dataType = 'text';
        } else if (file.mimeType.includes('image')) {
          dataType = 'image';
        } else if (file.mimeType.includes('video')) {
          dataType = 'video';
        }
        
        if (dataType !== 'unknown') {
          await this.importData(dataType, file.uri);
          importedFiles.push(file);
        }
      }
      
      console.log(`从文件导入数据完成，共${importedFiles.length}个文件`);
      return true;
    } catch (error) {
      console.error('从文件导入数据失败:', error);
      return false;
    }
  }

  // 处理数据项
  async processDataItem(dataItem) {
    try {
      console.log('处理数据项:', dataItem.type, dataItem.id);
      
      // 根据数据类型进行不同的处理
      switch (dataItem.type) {
        case 'text':
          await this.processTextItem(dataItem);
          break;
        case 'image':
          await this.processImageItem(dataItem);
          break;
        case 'video':
          await this.processVideoItem(dataItem);
          break;
        default:
          console.warn('不支持的数据类型:', dataItem.type);
          return false;
      }
      
      // 标记为已处理
      dataItem.processed = true;
      dataItem.processedTimestamp = new Date().toISOString();
      
      // 添加到处理数据列表
      this.learningLibrary.processedData.push(dataItem);
      
      // 更新性能统计
      this.performanceStats.dataItemsProcessed++;
      this.performanceStats.dataItemsStored++;
      
      // 构建知识图谱
      await this.updateKnowledgeGraph(dataItem);
      
      return true;
    } catch (error) {
      console.error('处理数据项失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 处理文字数据
  async processTextItem(textItem) {
    try {
      // 分析文字内容
      const analysisResult = this.analyzeTextContent(textItem.text);
      
      // 更新理解级别
      textItem.understandingLevel = 'deep';
      textItem.analysis = analysisResult;
      textItem.keywords = analysisResult.keywords;
      textItem.sentiment = analysisResult.sentiment;
      textItem.topics = analysisResult.topics;
      
      return true;
    } catch (error) {
      console.error('处理文字数据失败:', error);
      return false;
    }
  }

  // 分析文字内容
  analyzeTextContent(text) {
    // 简单的文本分析，实际应用中可使用更复杂的NLP技术
    const words = text.split(/\s+/);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim());
    
    // 提取关键词（简单实现）
    const keywords = words
      .filter(word => word.length > 3)
      .reduce((acc, word) => {
        acc[word] = (acc[word] || 0) + 1;
        return acc;
      }, {});
    
    // 简单的情感分析
    const positiveWords = ['好', '棒', '优秀', '喜欢', '开心', '快乐', '成功'];
    const negativeWords = ['坏', '差', '糟糕', '讨厌', '难过', '悲伤', '失败'];
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const word of words) {
      if (positiveWords.includes(word)) positiveCount++;
      if (negativeWords.includes(word)) negativeCount++;
    }
    
    let sentiment = 'neutral';
    if (positiveCount > negativeCount) sentiment = 'positive';
    if (negativeCount > positiveCount) sentiment = 'negative';
    
    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      keywords: Object.entries(keywords)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([word]) => word),
      sentiment: sentiment,
      topics: this.extractTopics(text),
      complexity: this.calculateTextComplexity(text),
    };
  }

  // 提取主题
  extractTopics(text) {
    // 简单的主题提取
    const commonTopics = ['科技', '生活', '工作', '学习', '娱乐', '健康', '情感', '社会'];
    const topics = [];
    
    for (const topic of commonTopics) {
      if (text.includes(topic)) {
        topics.push(topic);
      }
    }
    
    return topics.length > 0 ? topics : ['其他'];
  }

  // 计算文本复杂度
  calculateTextComplexity(text) {
    const words = text.split(/\s+/);
    const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / words.length;
    
    if (avgWordLength < 2) return 'simple';
    if (avgWordLength < 4) return 'medium';
    return 'complex';
  }

  // 处理图片数据
  async processImageItem(imageItem) {
    try {
      // 分析图片内容（模拟）
      const analysisResult = this.analyzeImageContent(imageItem.path);
      
      // 更新理解级别
      imageItem.understandingLevel = 'deep';
      imageItem.analysis = analysisResult;
      imageItem.objects = analysisResult.objects;
      imageItem.scenes = analysisResult.scenes;
      imageItem.colorPalette = analysisResult.colorPalette;
      
      return true;
    } catch (error) {
      console.error('处理图片数据失败:', error);
      return false;
    }
  }

  // 分析图片内容（模拟）
  analyzeImageContent(imagePath) {
    // 模拟图片分析结果
    return {
      objects: ['person', 'car', 'building'],
      scenes: ['outdoor', 'city'],
      colorPalette: ['#FF0000', '#00FF00', '#0000FF'],
      imageQuality: 'high',
      contentComplexity: 'medium',
    };
  }

  // 处理视频数据
  async processVideoItem(videoItem) {
    try {
      // 分析视频内容（模拟）
      const analysisResult = this.analyzeVideoContent(videoItem.path);
      
      // 更新理解级别
      videoItem.understandingLevel = 'deep';
      videoItem.analysis = analysisResult;
      videoItem.scenes = analysisResult.scenes;
      videoItem.objects = analysisResult.objects;
      videoItem.actions = analysisResult.actions;
      
      return true;
    } catch (error) {
      console.error('处理视频数据失败:', error);
      return false;
    }
  }

  // 分析视频内容（模拟）
  analyzeVideoContent(videoPath) {
    // 模拟视频分析结果
    return {
      scenes: ['outdoor', 'indoor', 'action'],
      objects: ['person', 'vehicle', 'animal'],
      actions: ['walking', 'running', 'talking'],
      videoQuality: 'high',
      contentComplexity: 'high',
      emotion: 'exciting',
    };
  }

  // 更新知识图谱
  async updateKnowledgeGraph(dataItem) {
    try {
      const graph = this.learningLibrary.knowledgeGraph;
      
      // 根据数据类型更新知识图谱
      switch (dataItem.type) {
        case 'text':
          if (dataItem.keywords) {
            for (const keyword of dataItem.keywords) {
              if (!graph[keyword]) {
                graph[keyword] = {
                  type: 'concept',
                  related: [],
                  occurrences: 0,
                  lastUpdated: new Date().toISOString(),
                };
              }
              graph[keyword].occurrences++;
              graph[keyword].lastUpdated = new Date().toISOString();
            }
          }
          break;
        case 'image':
          if (dataItem.objects) {
            for (const object of dataItem.objects) {
              if (!graph[object]) {
                graph[object] = {
                  type: 'object',
                  related: [],
                  occurrences: 0,
                  lastUpdated: new Date().toISOString(),
                };
              }
              graph[object].occurrences++;
              graph[object].lastUpdated = new Date().toISOString();
            }
          }
          break;
        case 'video':
          if (dataItem.actions) {
            for (const action of dataItem.actions) {
              if (!graph[action]) {
                graph[action] = {
                  type: 'action',
                  related: [],
                  occurrences: 0,
                  lastUpdated: new Date().toISOString(),
                };
              }
              graph[action].occurrences++;
              graph[action].lastUpdated = new Date().toISOString();
            }
          }
          break;
      }
      
      // 保存知识图谱
      this.learningLibrary.knowledgeGraph = graph;
    } catch (error) {
      console.error('更新知识图谱失败:', error);
    }
  }

  // 学习人类行为
  async learnHumanBehavior(behavior) {
    try {
      const behaviorItem = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        behavior: behavior,
        type: 'human',
        timestamp: new Date().toISOString(),
        complexity: 'human',
        source: 'observation',
        learned: true,
      };
      
      this.learningLibrary.humanBehaviors.push(behaviorItem);
      this.performanceStats.behaviorsLearned++;
      
      // 保存学习库
      await this.saveLearningLibrary();
      
      console.log('人类行为学习完成:', behavior.type);
      return true;
    } catch (error) {
      console.error('学习人类行为失败:', error);
      return false;
    }
  }

  // 生成超人类行为
  async generateSuperHumanBehavior(baseBehavior) {
    try {
      if (!this.settings.superAIMode) {
        console.warn('超AI模式已禁用');
        return false;
      }
      
      // 基于人类行为生成超人类行为
      const superHumanBehavior = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        baseBehavior: baseBehavior,
        behavior: this.enhanceBehavior(baseBehavior),
        type: 'superhuman',
        timestamp: new Date().toISOString(),
        complexity: 'superhuman',
        source: 'ai_generated',
        creativityLevel: this.settings.creativityLevel,
        superHumanTraits: this.generateSuperHumanTraits(),
      };
      
      this.learningLibrary.superHumanBehaviors.push(superHumanBehavior);
      this.performanceStats.superHumanBehaviorsGenerated++;
      
      // 保存学习库
      await this.saveLearningLibrary();
      
      console.log('超人类行为生成完成');
      return superHumanBehavior;
    } catch (error) {
      console.error('生成超人类行为失败:', error);
      return false;
    }
  }

  // 增强行为
  enhanceBehavior(baseBehavior) {
    // 基于基础行为生成增强版行为
    const enhancedBehavior = {
      ...baseBehavior,
      enhanced: true,
      superHuman: true,
      capabilities: [
        'enhanced_perception',
        'superior_cognition',
        'accelerated_learning',
        'multitasking',
        'predictive_analysis',
      ],
      performance: 'superhuman',
    };
    
    return enhancedBehavior;
  }

  // 生成超人类特质
  generateSuperHumanTraits() {
    return [
      'enhanced_intelligence',
      'superior_memory',
      'rapid_learning',
      'multidimensional_thinking',
      'creative_problem_solving',
      'emotional_intelligence',
      'predictive_ability',
    ];
  }

  // 获取学习库统计
  getLearningLibraryStats() {
    return {
      textData: {
        count: this.learningLibrary.textData.length,
        processed: this.learningLibrary.textData.filter(item => item.processed).length,
      },
      imageData: {
        count: this.learningLibrary.imageData.length,
        processed: this.learningLibrary.imageData.filter(item => item.processed).length,
      },
      videoData: {
        count: this.learningLibrary.videoData.length,
        processed: this.learningLibrary.videoData.filter(item => item.processed).length,
      },
      processedData: this.learningLibrary.processedData.length,
      humanBehaviors: this.learningLibrary.humanBehaviors.length,
      superHumanBehaviors: this.learningLibrary.superHumanBehaviors.length,
      knowledgeGraphNodes: Object.keys(this.learningLibrary.knowledgeGraph).length,
      performance: this.performanceStats,
    };
  }

  // 搜索学习库
  searchLearningLibrary(query, filters = {}) {
    try {
      const results = [];
      
      // 搜索文字数据
      if (!filters.type || filters.type === 'text') {
        for (const item of this.learningLibrary.textData) {
          if (item.text.toLowerCase().includes(query.toLowerCase())) {
            results.push({ ...item, dataType: 'text' });
          }
        }
      }
      
      // 搜索图片数据
      if (!filters.type || filters.type === 'image') {
        for (const item of this.learningLibrary.imageData) {
          if (item.analysis && item.analysis.objects) {
            for (const object of item.analysis.objects) {
              if (object.toLowerCase().includes(query.toLowerCase())) {
                results.push({ ...item, dataType: 'image' });
                break;
              }
            }
          }
        }
      }
      
      // 搜索视频数据
      if (!filters.type || filters.type === 'video') {
        for (const item of this.learningLibrary.videoData) {
          if (item.analysis && (item.analysis.actions || item.analysis.objects)) {
            const searchableContent = [
              ...(item.analysis.actions || []),
              ...(item.analysis.objects || []),
            ];
            for (const content of searchableContent) {
              if (content.toLowerCase().includes(query.toLowerCase())) {
                results.push({ ...item, dataType: 'video' });
                break;
              }
            }
          }
        }
      }
      
      // 搜索知识图谱
      if (!filters.type || filters.type === 'knowledge') {
        for (const [key, value] of Object.entries(this.learningLibrary.knowledgeGraph)) {
          if (key.toLowerCase().includes(query.toLowerCase())) {
            results.push({ 
              id: key,
              type: 'knowledge',
              concept: key,
              related: value.related,
              occurrences: value.occurrences,
              dataType: 'knowledge',
            });
          }
        }
      }
      
      return results;
    } catch (error) {
      console.error('搜索学习库失败:', error);
      return [];
    }
  }

  // 清空学习库
  async clearLearningLibrary() {
    try {
      this.learningLibrary = {
        textData: [],
        imageData: [],
        videoData: [],
        processedData: [],
        humanBehaviors: [],
        superHumanBehaviors: [],
        knowledgeGraph: {},
      };
      
      await AsyncStorage.removeItem(LEARNING_DATA_STORAGE_KEY);
      
      // 清空本地文件
      try {
        await FileSystem.deleteAsync(LEARNING_LIBRARY_PATH, { idempotent: true });
        await this.ensureLearningLibraryDirectory();
      } catch (error) {
        console.error('清空本地文件失败:', error);
      }
      
      console.log('学习库已清空');
      return true;
    } catch (error) {
      console.error('清空学习库失败:', error);
      return false;
    }
  }

  // 导出学习库
  async exportLearningLibrary() {
    try {
      const exportData = {
        timestamp: new Date().toISOString(),
        settings: this.settings,
        library: this.learningLibrary,
        stats: this.getLearningLibraryStats(),
      };
      
      const exportPath = `${FileSystem.documentDirectory}super_human_learning_library_export_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(exportPath, JSON.stringify(exportData, null, 2));
      
      console.log('学习库已导出:', exportPath);
      return exportPath;
    } catch (error) {
      console.error('导出学习库失败:', error);
      return null;
    }
  }

  // 导入学习库
  async importLearningLibrary(filePath) {
    try {
      const fileContent = await FileSystem.readAsStringAsync(filePath);
      const importData = JSON.parse(fileContent);
      
      this.learningLibrary = importData.library || this.learningLibrary;
      this.settings = { ...this.settings, ...importData.settings };
      
      await this.saveSettings(this.settings);
      await this.saveLearningLibrary();
      
      console.log('学习库已导入');
      return true;
    } catch (error) {
      console.error('导入学习库失败:', error);
      return false;
    }
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        settings: this.settings,
        stats: this.getLearningLibraryStats(),
        libraryPath: LEARNING_LIBRARY_PATH,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        settings: this.settings,
        stats: null,
        libraryPath: LEARNING_LIBRARY_PATH,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('超拟人学习服务资源已清理');
    } catch (error) {
      console.error('清理超拟人学习服务资源失败:', error);
    }
  }
}

// 导出单例
export const superHumanLearningService = new SuperHumanLearningService();

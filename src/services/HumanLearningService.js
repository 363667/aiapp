import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';

// 内置学科数据
const SUBJECTS = {
  traditionalChineseMedicine: {
    id: 'traditionalChineseMedicine',
    name: '中医',
    description: '中国传统医学知识',
    topics: [
      { id: 'tcm_basic', name: '中医基础理论', progress: 0 },
      { id: 'tcm_herbs', name: '中药知识', progress: 0 },
      { id: 'tcm_acupuncture', name: '针灸疗法', progress: 0 },
      { id: 'tcm_diagnosis', name: '中医诊断', progress: 0 },
    ],
  },
  westernMedicine: {
    id: 'westernMedicine',
    name: '西医',
    description: '现代西方医学知识',
    topics: [
      { id: 'wm_anatomy', name: '人体解剖学', progress: 0 },
      { id: 'wm_physiology', name: '生理学', progress: 0 },
      { id: 'wm_pharmacology', name: '药理学', progress: 0 },
      { id: 'wm_pathology', name: '病理学', progress: 0 },
    ],
  },
  astronomy: {
    id: 'astronomy',
    name: '天文',
    description: '天体和宇宙知识',
    topics: [
      { id: 'astro_planets', name: '太阳系行星', progress: 0 },
      { id: 'astro_stars', name: '恒星与星系', progress: 0 },
      { id: 'astro_cosmology', name: '宇宙学', progress: 0 },
      { id: 'astro_observation', name: '天文观测', progress: 0 },
    ],
  },
  geography: {
    id: 'geography',
    name: '地理',
    description: '地球和地理知识',
    topics: [
      { id: 'geo_continents', name: '大洲与大洋', progress: 0 },
      { id: 'geo_countries', name: '国家与地区', progress: 0 },
      { id: 'geo_climate', name: '气候与环境', progress: 0 },
      { id: 'geo_culture', name: '人文地理', progress: 0 },
    ],
  },
  network: {
    id: 'network',
    name: '网络',
    description: '计算机网络知识',
    topics: [
      { id: 'net_basic', name: '网络基础', progress: 0 },
      { id: 'net_protocols', name: '网络协议', progress: 0 },
      { id: 'net_security', name: '网络安全', progress: 0 },
      { id: 'net_architecture', name: '网络架构', progress: 0 },
    ],
  },
  mathematics: {
    id: 'mathematics',
    name: '数学',
    description: '数学知识',
    topics: [
      { id: 'math_algebra', name: '代数', progress: 0 },
      { id: 'math_geometry', name: '几何', progress: 0 },
      { id: 'math_calculus', name: '微积分', progress: 0 },
      { id: 'math_statistics', name: '统计学', progress: 0 },
    ],
  },
};

export class HumanLearningService {
  constructor() {
    this.isInitialized = false;
    this.subjects = { ...SUBJECTS };
    this.currentSubject = null;
    this.currentTopic = null;
    this.learningHistory = [];
    this.importedFiles = [];
    this.subjectsKey = 'aiAssistantHumanLearningSubjects';
    this.historyKey = 'aiAssistantHumanLearningHistory';
    this.filesKey = 'aiAssistantHumanLearningFiles';
  }

  async initialize() {
    try {
      console.log('初始化人类学习服务...');
      
      // 加载保存的学科数据
      await this.loadSubjects();
      
      // 加载学习历史
      await this.loadLearningHistory();
      
      // 加载导入的文件
      await this.loadImportedFiles();
      
      this.isInitialized = true;
      console.log('人类学习服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '人类学习服务初始化完成',
        source: 'HumanLearningService',
      }));
      
      return true;
    } catch (error) {
      console.error('人类学习服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `人类学习服务初始化失败: ${error.message}`,
        source: 'HumanLearningService',
      }));
      
      return false;
    }
  }

  async loadSubjects() {
    try {
      const savedSubjects = await AsyncStorage.getItem(this.subjectsKey);
      if (savedSubjects) {
        this.subjects = JSON.parse(savedSubjects);
        console.log('学科数据加载成功');
      } else {
        // 保存默认学科数据
        await this.saveSubjects();
        console.log('使用默认学科数据');
      }
    } catch (error) {
      console.error('加载学科数据失败:', error);
    }
  }

  async saveSubjects() {
    try {
      await AsyncStorage.setItem(this.subjectsKey, JSON.stringify(this.subjects));
      console.log('学科数据保存成功');
    } catch (error) {
      console.error('保存学科数据失败:', error);
    }
  }

  async loadLearningHistory() {
    try {
      const savedHistory = await AsyncStorage.getItem(this.historyKey);
      if (savedHistory) {
        this.learningHistory = JSON.parse(savedHistory);
        console.log('学习历史加载成功');
      }
    } catch (error) {
      console.error('加载学习历史失败:', error);
    }
  }

  async saveLearningHistory() {
    try {
      await AsyncStorage.setItem(this.historyKey, JSON.stringify(this.learningHistory));
      console.log('学习历史保存成功');
    } catch (error) {
      console.error('保存学习历史失败:', error);
    }
  }

  async loadImportedFiles() {
    try {
      const savedFiles = await AsyncStorage.getItem(this.filesKey);
      if (savedFiles) {
        this.importedFiles = JSON.parse(savedFiles);
        console.log('导入文件加载成功');
      }
    } catch (error) {
      console.error('加载导入文件失败:', error);
    }
  }

  async saveImportedFiles() {
    try {
      await AsyncStorage.setItem(this.filesKey, JSON.stringify(this.importedFiles));
      console.log('导入文件保存成功');
    } catch (error) {
      console.error('保存导入文件失败:', error);
    }
  }

  async startLearning(subjectId, topicId) {
    try {
      const subject = this.subjects[subjectId];
      if (!subject) {
        throw new Error('学科不存在');
      }

      const topic = subject.topics.find(t => t.id === topicId);
      if (!topic) {
        throw new Error('主题不存在');
      }

      this.currentSubject = subject;
      this.currentTopic = topic;

      console.log(`开始学习: ${subject.name} - ${topic.name}`);

      // 记录学习历史
      const historyItem = {
        id: `history_${Date.now()}`,
        subjectId: subject.id,
        subjectName: subject.name,
        topicId: topic.id,
        topicName: topic.name,
        startTime: new Date().toISOString(),
        endTime: null,
        progress: 0,
      };

      this.learningHistory.push(historyItem);
      await this.saveLearningHistory();

      return historyItem;
    } catch (error) {
      console.error('开始学习失败:', error);
      throw error;
    }
  }

  async endLearning(progress) {
    try {
      if (!this.currentSubject || !this.currentTopic) {
        throw new Error('没有正在进行的学习');
      }

      // 更新最近的学习历史
      const lastHistoryItem = this.learningHistory[this.learningHistory.length - 1];
      if (lastHistoryItem) {
        lastHistoryItem.endTime = new Date().toISOString();
        lastHistoryItem.progress = progress;
        await this.saveLearningHistory();
      }

      // 更新学科主题进度
      this.currentSubject.topics = this.currentSubject.topics.map(topic => {
        if (topic.id === this.currentTopic.id) {
          return { ...topic, progress };
        }
        return topic;
      });

      this.subjects[this.currentSubject.id] = this.currentSubject;
      await this.saveSubjects();

      const completedSubject = this.currentSubject;
      const completedTopic = this.currentTopic;

      // 重置当前学习
      this.currentSubject = null;
      this.currentTopic = null;

      console.log(`结束学习: ${completedSubject.name} - ${completedTopic.name}, 进度: ${progress}%`);

      return { subject: completedSubject, topic: completedTopic, progress };
    } catch (error) {
      console.error('结束学习失败:', error);
      throw error;
    }
  }

  async importFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/plain', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return null;
      }

      const file = result.assets[0];
      const fileInfo = {
        id: `file_${Date.now()}`,
        name: file.name,
        uri: file.uri,
        type: file.mimeType,
        size: file.size,
        importedAt: new Date().toISOString(),
        subjectId: null, // 可以关联到特定学科
        processed: false,
      };

      this.importedFiles.push(fileInfo);
      await this.saveImportedFiles();

      console.log(`导入文件成功: ${file.name}`);

      return fileInfo;
    } catch (error) {
      console.error('导入文件失败:', error);
      throw error;
    }
  }

  async getSubjects() {
    return this.subjects;
  }

  async getSubject(subjectId) {
    return this.subjects[subjectId];
  }

  async getLearningHistory() {
    return this.learningHistory;
  }

  async getImportedFiles() {
    return this.importedFiles;
  }

  async resetProgress() {
    try {
      // 重置所有学科进度
      Object.keys(this.subjects).forEach(subjectId => {
        this.subjects[subjectId].topics = this.subjects[subjectId].topics.map(topic => ({
          ...topic,
          progress: 0,
        }));
      });

      await this.saveSubjects();
      console.log('学习进度已重置');
      return true;
    } catch (error) {
      console.error('重置进度失败:', error);
      throw error;
    }
  }

  async cleanup() {
    try {
      console.log('清理人类学习服务资源');
      // 这里可以添加清理资源的代码
      return true;
    } catch (error) {
      console.error('清理人类学习服务资源失败:', error);
      throw error;
    }
  }
}
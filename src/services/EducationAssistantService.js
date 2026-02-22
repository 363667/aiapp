import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EDUCATION_STORAGE_KEY = '@EducationAssistant:data';

class EducationAssistantService {
  constructor() {
    this.learningPlans = [];
    this.courses = [];
    this.progress = {};
    this.achievements = [];
    this.learningStyles = [
      'visual',
      'auditory',
      'kinesthetic',
      'read-write',
    ];
    this.subjects = [
      'math',
      'science',
      'language',
      'history',
      'art',
      'music',
      'physical education',
      'computer science',
    ];
  }

  async initialize() {
    try {
      console.log('初始化教育助手服务...');
      await this.loadData();
      this.isInitialized = true;
      console.log('教育助手服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '教育助手服务初始化完成',
        source: 'EducationAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('初始化教育助手服务失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `初始化教育助手服务失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      return false;
    }
  }

  async loadData() {
    try {
      const data = await AsyncStorage.getItem(EDUCATION_STORAGE_KEY);
      if (data) {
        const parsedData = JSON.parse(data);
        this.learningPlans = parsedData.learningPlans || [];
        this.courses = parsedData.courses || [];
        this.progress = parsedData.progress || {};
        this.achievements = parsedData.achievements || [];
      }
    } catch (error) {
      console.error('加载教育数据失败:', error);
    }
  }

  async saveData() {
    try {
      const data = {
        learningPlans: this.learningPlans,
        courses: this.courses,
        progress: this.progress,
        achievements: this.achievements,
      };
      await AsyncStorage.setItem(EDUCATION_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('保存教育数据失败:', error);
    }
  }

  async createLearningPlan(planData) {
    try {
      console.log('创建学习计划:', planData);
      
      const newPlan = {
        id: Date.now().toString(),
        title: planData.title,
        description: planData.description,
        subject: planData.subject,
        learningStyle: planData.learningStyle,
        startDate: planData.startDate,
        endDate: planData.endDate,
        goals: planData.goals || [],
        resources: planData.resources || [],
        createdAt: new Date().toISOString(),
        status: 'active', // active, completed, paused
      };
      
      this.learningPlans.push(newPlan);
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `创建学习计划: ${planData.title}`,
        source: 'EducationAssistantService',
      }));
      
      return newPlan;
    } catch (error) {
      console.error('创建学习计划失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `创建学习计划失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      throw error;
    }
  }

  async getRecommendedCourses(subject, learningStyle) {
    try {
      console.log(`获取推荐课程: ${subject}, 学习风格: ${learningStyle}`);
      
      // 实际项目中，这里应该调用真实的推荐API
      // 这里使用模拟数据
      const recommendedCourses = this.generateMockCourses(subject, learningStyle);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `获取推荐课程完成: ${subject}`,
        source: 'EducationAssistantService',
      }));
      
      return recommendedCourses;
    } catch (error) {
      console.error('获取推荐课程失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `获取推荐课程失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      throw error;
    }
  }

  generateMockCourses(subject, learningStyle) {
    const mockCourses = [
      {
        id: '1',
        title: `Introduction to ${subject}`,
        description: `A comprehensive introduction to ${subject} for beginners.`,
        subject,
        level: 'beginner',
        duration: '4 weeks',
        learningStyle,
        modules: [
          { title: 'Module 1: Basics', duration: '1 week' },
          { title: 'Module 2: Intermediate', duration: '2 weeks' },
          { title: 'Module 3: Advanced', duration: '1 week' },
        ],
        resources: [
          'Video lectures',
          'Interactive exercises',
          'Practice quizzes',
        ],
        instructor: 'Expert Instructor',
        rating: 4.5,
        enrolled: 1000,
      },
      {
        id: '2',
        title: `Advanced ${subject} Concepts`,
        description: `Dive deeper into advanced ${subject} concepts and applications.`,
        subject,
        level: 'advanced',
        duration: '6 weeks',
        learningStyle,
        modules: [
          { title: 'Module 1: Advanced Topics', duration: '2 weeks' },
          { title: 'Module 2: Applications', duration: '2 weeks' },
          { title: 'Module 3: Project Work', duration: '2 weeks' },
        ],
        resources: [
          'Video lectures',
          'Case studies',
          'Group projects',
        ],
        instructor: 'Advanced Instructor',
        rating: 4.8,
        enrolled: 500,
      },
    ];
    
    return mockCourses;
  }

  async trackProgress(courseId, moduleId, progress) {
    try {
      console.log(`跟踪学习进度: ${courseId}, ${moduleId}, ${progress}%`);
      
      if (!this.progress[courseId]) {
        this.progress[courseId] = {};
      }
      
      this.progress[courseId][moduleId] = {
        progress,
        lastUpdated: new Date().toISOString(),
      };
      
      await this.saveData();
      
      // 检查是否完成课程
      const courseProgress = this.progress[courseId];
      const allModulesCompleted = Object.values(courseProgress).every(module => module.progress >= 100);
      
      if (allModulesCompleted) {
        await this.awardAchievement('course_completion', {
          courseId,
          completedAt: new Date().toISOString(),
        });
      }
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `更新学习进度: ${courseId} - ${progress}%`,
        source: 'EducationAssistantService',
      }));
      
      return this.progress[courseId];
    } catch (error) {
      console.error('跟踪学习进度失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `跟踪学习进度失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      throw error;
    }
  }

  async awardAchievement(type, details) {
    try {
      const newAchievement = {
        id: Date.now().toString(),
        type,
        title: this.getAchievementTitle(type),
        description: this.getAchievementDescription(type),
        details,
        awardedAt: new Date().toISOString(),
        icon: this.getAchievementIcon(type),
      };
      
      this.achievements.push(newAchievement);
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `获得成就: ${newAchievement.title}`,
        source: 'EducationAssistantService',
      }));
      
      return newAchievement;
    } catch (error) {
      console.error('颁发成就失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `颁发成就失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      throw error;
    }
  }

  getAchievementTitle(type) {
    const titles = {
      'course_completion': 'Course Completed',
      'streak': 'Learning Streak',
      'quiz_master': 'Quiz Master',
      'project_completion': 'Project Completed',
    };
    return titles[type] || 'Achievement Unlocked';
  }

  getAchievementDescription(type) {
    const descriptions = {
      'course_completion': 'Congratulations on completing a course!',
      'streak': 'You\'ve maintained a learning streak!',
      'quiz_master': 'You\'re a quiz master!',
      'project_completion': 'Great job completing your project!',
    };
    return descriptions[type] || 'You\'ve unlocked an achievement!';
  }

  getAchievementIcon(type) {
    const icons = {
      'course_completion': '🏆',
      'streak': '🔥',
      'quiz_master': '🎯',
      'project_completion': '✅',
    };
    return icons[type] || '🌟';
  }

  async getLearningPlans() {
    return this.learningPlans;
  }

  async updateLearningPlan(planId, updates) {
    const planIndex = this.learningPlans.findIndex(plan => plan.id === planId);
    if (planIndex !== -1) {
      this.learningPlans[planIndex] = { ...this.learningPlans[planIndex], ...updates };
      await this.saveData();
      return this.learningPlans[planIndex];
    }
    throw new Error('学习计划不存在');
  }

  async deleteLearningPlan(planId) {
    this.learningPlans = this.learningPlans.filter(plan => plan.id !== planId);
    await this.saveData();
    return true;
  }

  async getProgress() {
    return this.progress;
  }

  async getAchievements() {
    return this.achievements;
  }

  async getSubjects() {
    return this.subjects;
  }

  async getLearningStyles() {
    return this.learningStyles;
  }

  async getPersonalizedRecommendations(learningStyle, subjects) {
    try {
      console.log('获取个性化学习推荐:', learningStyle, subjects);
      
      // 实际项目中，这里应该调用真实的推荐API
      // 这里使用模拟数据
      const recommendations = [];
      
      subjects.forEach(subject => {
        const course = this.generateMockCourses(subject, learningStyle)[0];
        recommendations.push(course);
      });
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '获取个性化学习推荐完成',
        source: 'EducationAssistantService',
      }));
      
      return recommendations;
    } catch (error) {
      console.error('获取个性化学习推荐失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `获取个性化学习推荐失败: ${error.message}`,
        source: 'EducationAssistantService',
      }));
      
      throw error;
    }
  }
}

export const educationAssistantService = new EducationAssistantService();

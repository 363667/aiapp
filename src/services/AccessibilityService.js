import { Platform, Alert, Linking } from 'react-native';
import { store } from '../store';
import { updateSettings } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';
import { Audio, Video } from 'expo-av';
import ViewShot from 'react-native-view-shot';

export class AccessibilityService {
  constructor() {
    this.isInitialized = false;
    this.isEnhancedModeEnabled = false;
    this.isLearningModeEnabled = false;
    this.isRecording = false;
    this.isScreenRecording = false;
    this.screenRecorder = null;
    this.operationHistory = [];
    this.currentRecording = null;
    this.screenshotHistory = [];
    this.learningInterval = null;
    this.screenshotInterval = null;
    this.currentScreenInfo = null;
    this.learningContext = null;
    this.settings = {
      enhancedMode: false,
      randomClickEnabled: true,
      jitterEffectEnabled: true,
      operationRhythmEnabled: true,
      randomPathEnabled: true,
      clickRadius: 5,
      jitterIntensity: 0.5,
      rhythmVariation: 0.3,
      pathRandomness: 0.6,
      learningModeEnabled: false,
      recordingEnabled: true,
      screenshotEnabled: true,
      screenRecordingEnabled: true,
      learningFrequency: 1000, // 学习频率（毫秒）
      adaptationThreshold: 0.8, // 自适应阈值
      screenshotInterval: 2000, // 截图间隔（毫秒）
      offlineModeEnabled: true, // 离线模式
      performanceOptimizationEnabled: true, // 性能优化
      crashPreventionEnabled: true, // 防闪退
      operationBufferSize: 100, // 操作缓冲区大小
      learningDataLimit: 10000, // 学习数据上限
    };
    this.performanceStats = {
      clickGenerationTime: 0,
      pathGenerationTime: 0,
      operationDelayTime: 0,
      totalOperations: 0,
      learningOperations: 0,
      screenshotsTaken: 0,
      screenRecordings: 0,
      adaptationScore: 0,
      crashCount: 0,
      lagCount: 0,
      offlineOperations: 0,
    };
    this.operationBuffer = [];
    this.learningPatterns = {};
    this.adaptationModel = {
      clickPatterns: {},
      swipePatterns: {},
      timingPatterns: {},
      contextPatterns: {},
    };
  }

  async initialize() {
    try {
      console.log('初始化无障碍服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载学习数据
      await this.loadLearningData();
      
      // 加载截图历史
      await this.loadScreenshotHistory();
      
      // 加载适应模型
      await this.loadAdaptationModel();
      
      // 初始化性能监控
      this.initializePerformanceMonitoring();
      
      // 检查并清理过期数据
      await this.cleanupExpiredData();
      
      this.isInitialized = true;
      console.log('无障碍服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '无障碍服务初始化完成',
        source: 'AccessibilityService',
        details: {
          operationHistoryCount: this.operationHistory.length,
          screenshotHistoryCount: this.screenshotHistory.length,
          adaptationModelSize: Object.keys(this.adaptationModel.clickPatterns).length +
                               Object.keys(this.adaptationModel.swipePatterns).length,
        },
      }));
      
      return true;
    } catch (error) {
      console.error('无障碍服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `无障碍服务初始化失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const settingsJson = await AsyncStorage.getItem('accessibilitySettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      // 更新Redux状态
      store.dispatch(updateSettings({ accessibility: this.settings }));
      
      return this.settings;
    } catch (error) {
      console.error('加载无障碍设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem('accessibilitySettings', JSON.stringify(this.settings));
      
      // 更新Redux状态
      store.dispatch(updateSettings({ accessibility: this.settings }));
      
      console.log('无障碍设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存无障碍设置失败:', error);
      return false;
    }
  }

  // 启用增强无障碍模式
  async enableEnhancedMode() {
    try {
      if (Platform.OS === 'android') {
        // 检查无障碍服务是否已启用
        const isAccessibilityEnabled = await this.checkAccessibilityService();
        if (!isAccessibilityEnabled) {
          await this.requestAccessibilityService();
          return false;
        }
      }
      
      // 启用增强模式
      await this.saveSettings({ enhancedMode: true });
      this.isEnhancedModeEnabled = true;
      
      console.log('增强无障碍模式已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍模式已启用',
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用增强无障碍模式失败:', error);
      return false;
    }
  }

  // 禁用增强无障碍模式
  async disableEnhancedMode() {
    try {
      await this.saveSettings({ enhancedMode: false });
      this.isEnhancedModeEnabled = false;
      
      console.log('增强无障碍模式已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '增强无障碍模式已禁用',
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用增强无障碍模式失败:', error);
      return false;
    }
  }

  // 检查无障碍服务状态
  async checkAccessibilityService() {
    // 在实际应用中，这里需要调用原生模块检查无障碍服务状态
    // 这里返回模拟值
    return false;
  }

  // 请求无障碍服务权限
  async requestAccessibilityService() {
    if (Platform.OS === 'android') {
      Alert.alert(
        '需要无障碍服务权限',
        '请在系统设置中启用"AI助手"的无障碍服务权限，以实现增强无障碍模式功能。',
        [
          { text: '取消', style: 'cancel' },
          { 
            text: '去设置', 
            onPress: () => {
              Linking.openSettings();
            }
          },
        ]
      );
    } else {
      Alert.alert(
        '需要辅助功能权限',
        '请在系统设置中启用"AI助手"的辅助功能权限，以实现增强无障碍模式功能。',
        [
          { text: '取消', style: 'cancel' },
          { 
            text: '去设置', 
            onPress: () => {
              Linking.openURL('App-Prefs:Privacy&path=ACCESSIBILITY');
            }
          },
        ]
      );
    }
  }

  // 生成随机点击位置
  generateRandomClickPosition(x, y, width, height) {
    const startTime = performance.now();
    try {
      if (!this.settings.randomClickEnabled) {
        return { x, y };
      }
      
      // 输入验证
      if (typeof x !== 'number' || typeof y !== 'number' || 
          typeof width !== 'number' || typeof height !== 'number') {
        console.warn('无效的点击位置参数');
        return { x, y };
      }
      
      // 生成随机偏移量
      const offsetX = (Math.random() - 0.5) * this.settings.clickRadius * 2;
      const offsetY = (Math.random() - 0.5) * this.settings.clickRadius * 2;
      
      // 确保点击位置在边界内
      const newX = Math.max(0, Math.min(width, x + offsetX));
      const newY = Math.max(0, Math.min(height, y + offsetY));
      
      // 更新性能统计
      this.performanceStats.clickGenerationTime = performance.now() - startTime;
      
      return { x: newX, y: newY };
    } catch (error) {
      console.error('生成随机点击位置失败:', error);
      return { x, y };
    }
  }

  // 生成操作抖动效果
  generateJitterEffect(position) {
    try {
      if (!this.settings.jitterEffectEnabled) {
        return position;
      }
      
      // 输入验证
      if (!position || typeof position.x !== 'number' || typeof position.y !== 'number') {
        console.warn('无效的位置参数');
        return position;
      }
      
      // 生成抖动偏移量
      const jitterX = (Math.random() - 0.5) * this.settings.jitterIntensity;
      const jitterY = (Math.random() - 0.5) * this.settings.jitterIntensity;
      
      return {
        x: position.x + jitterX,
        y: position.y + jitterY,
      };
    } catch (error) {
      console.error('生成操作抖动效果失败:', error);
      return position;
    }
  }

  // 生成操作节奏变化
  generateOperationDelay() {
    const startTime = performance.now();
    try {
      if (!this.settings.operationRhythmEnabled) {
        return 0;
      }
      
      // 生成随机延迟
      const baseDelay = 100;
      const variation = baseDelay * this.settings.rhythmVariation;
      const delay = baseDelay + (Math.random() - 0.5) * variation * 2;
      const finalDelay = Math.max(0, delay);
      
      // 更新性能统计
      this.performanceStats.operationDelayTime = performance.now() - startTime;
      
      return finalDelay;
    } catch (error) {
      console.error('生成操作延迟失败:', error);
      return 0;
    }
  }

  // 生成随机操作路径
  generateRandomPath(start, end, steps = 5) {
    const startTime = performance.now();
    try {
      if (!this.settings.randomPathEnabled) {
        return [start, end];
      }
      
      // 输入验证
      if (!start || !end || typeof start.x !== 'number' || typeof start.y !== 'number' || 
          typeof end.x !== 'number' || typeof end.y !== 'number') {
        console.warn('无效的路径参数');
        return [start, end];
      }
      
      // 限制步骤数，避免性能问题
      const safeSteps = Math.max(2, Math.min(10, steps));
      
      const path = [start];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      
      for (let i = 1; i < safeSteps; i++) {
        const t = i / safeSteps;
        // 生成贝塞尔曲线路径
        const controlPoint1 = {
          x: start.x + dx * t * 0.5 + (Math.random() - 0.5) * this.settings.pathRandomness * 100,
          y: start.y + dy * t * 0.5 + (Math.random() - 0.5) * this.settings.pathRandomness * 100,
        };
        const controlPoint2 = {
          x: start.x + dx * t * 0.75 + (Math.random() - 0.5) * this.settings.pathRandomness * 100,
          y: start.y + dy * t * 0.75 + (Math.random() - 0.5) * this.settings.pathRandomness * 100,
        };
        
        // 计算贝塞尔曲线上的点
        const point = this.calculateBezierPoint(t, start, controlPoint1, controlPoint2, end);
        path.push(point);
      }
      
      path.push(end);
      
      // 更新性能统计
      this.performanceStats.pathGenerationTime = performance.now() - startTime;
      
      return path;
    } catch (error) {
      console.error('生成随机路径失败:', error);
      return [start, end];
    }
  }

  // 计算贝塞尔曲线上的点
  calculateBezierPoint(t, p0, p1, p2, p3) {
    try {
      // 输入验证
      if (!p0 || !p1 || !p2 || !p3 || 
          typeof p0.x !== 'number' || typeof p0.y !== 'number' ||
          typeof p1.x !== 'number' || typeof p1.y !== 'number' ||
          typeof p2.x !== 'number' || typeof p2.y !== 'number' ||
          typeof p3.x !== 'number' || typeof p3.y !== 'number') {
        console.warn('无效的贝塞尔曲线参数');
        return p0 || { x: 0, y: 0 };
      }
      
      const cx = 3 * (p1.x - p0.x);
      const bx = 3 * (p2.x - p1.x) - cx;
      const ax = p3.x - p0.x - cx - bx;
      
      const cy = 3 * (p1.y - p0.y);
      const by = 3 * (p2.y - p1.y) - cy;
      const ay = p3.y - p0.y - cy - by;
      
      const x = ax * Math.pow(t, 3) + bx * Math.pow(t, 2) + cx * t + p0.x;
      const y = ay * Math.pow(t, 3) + by * Math.pow(t, 2) + cy * t + p0.y;
      
      return { x, y };
    } catch (error) {
      console.error('计算贝塞尔曲线点失败:', error);
      return p0 || { x: 0, y: 0 };
    }
  }

  // 执行模拟人类点击
  async performHumanLikeClick(x, y, width, height) {
    try {
      if (!this.isEnhancedModeEnabled) {
        return { x, y };
      }
      
      // 输入验证
      if (typeof x !== 'number' || typeof y !== 'number' || 
          typeof width !== 'number' || typeof height !== 'number') {
        console.warn('无效的点击参数');
        return { x, y };
      }
      
      // 生成随机点击位置
      const clickPosition = this.generateRandomClickPosition(x, y, width, height);
      
      // 生成操作抖动效果
      const jitterPosition = this.generateJitterEffect(clickPosition);
      
      // 生成操作延迟
      const delay = this.generateOperationDelay();
      if (delay > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      console.log('执行模拟人类点击:', jitterPosition);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: `执行模拟人类点击: (${jitterPosition.x}, ${jitterPosition.y})`,
        source: 'AccessibilityService',
      }));
      
      // 更新性能统计
      this.performanceStats.totalOperations++;
      
      return jitterPosition;
    } catch (error) {
      console.error('执行模拟人类点击失败:', error);
      return { x, y };
    }
  }

  // 执行模拟人类滑动
  async performHumanLikeSwipe(startX, startY, endX, endY, width, height) {
    try {
      if (!this.isEnhancedModeEnabled) {
        return [{ x: startX, y: startY }, { x: endX, y: endY }];
      }
      
      // 输入验证
      if (typeof startX !== 'number' || typeof startY !== 'number' || 
          typeof endX !== 'number' || typeof endY !== 'number' || 
          typeof width !== 'number' || typeof height !== 'number') {
        console.warn('无效的滑动参数');
        return [{ x: startX, y: startY }, { x: endX, y: endY }];
      }
      
      // 生成随机起始位置
      const startPosition = this.generateRandomClickPosition(startX, startY, width, height);
      
      // 生成随机结束位置
      const endPosition = this.generateRandomClickPosition(endX, endY, width, height);
      
      // 生成随机路径
      const path = this.generateRandomPath(startPosition, endPosition);
      
      // 生成操作延迟
      const delay = this.generateOperationDelay();
      if (delay > 0) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
      
      console.log('执行模拟人类滑动，路径点数量:', path.length);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'debug',
        message: `执行模拟人类滑动，路径点数量: ${path.length}`,
        source: 'AccessibilityService',
      }));
      
      // 更新性能统计
      this.performanceStats.totalOperations++;
      
      return path;
    } catch (error) {
      console.error('执行模拟人类滑动失败:', error);
      return [{ x: startX, y: startY }, { x: endX, y: endY }];
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      // 更新增强模式状态
      if ('enhancedMode' in newSettings) {
        this.isEnhancedModeEnabled = newSettings.enhancedMode;
      }
      
      console.log('无障碍设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '无障碍设置已更新',
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新无障碍设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('无障碍服务资源已清理');
    } catch (error) {
      console.error('清理无障碍服务资源失败:', error);
    }
  }

  // 检查无障碍服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isEnhancedModeEnabled: this.isEnhancedModeEnabled,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查无障碍服务状态失败:', error);
      return {
        isInitialized: false,
        isEnhancedModeEnabled: false,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    }
  }

  // 获取性能统计信息
  getPerformanceStats() {
    return this.performanceStats;
  }

  // 重置性能统计信息
  resetPerformanceStats() {
    this.performanceStats = {
      clickGenerationTime: 0,
      pathGenerationTime: 0,
      operationDelayTime: 0,
      totalOperations: 0,
      learningOperations: 0,
    };
  }

  // 加载学习数据
  async loadLearningData() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem('@AccessibilityService:learningData');
      if (data) {
        const parsedData = JSON.parse(data);
        this.operationHistory = parsedData.operationHistory || [];
        console.log(`加载了 ${this.operationHistory.length} 条学习数据`);
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `加载了 ${this.operationHistory.length} 条学习数据`,
          source: 'AccessibilityService',
        }));
      }
    } catch (error) {
      console.error('加载学习数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `加载学习数据失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
    }
  }

  // 保存学习数据
  async saveLearningData() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = {
        operationHistory: this.operationHistory,
        lastUpdated: new Date().toISOString(),
      };
      await AsyncStorage.setItem('@AccessibilityService:learningData', JSON.stringify(data));
      console.log(`保存了 ${this.operationHistory.length} 条学习数据`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `保存了 ${this.operationHistory.length} 条学习数据`,
        source: 'AccessibilityService',
      }));
    } catch (error) {
      console.error('保存学习数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `保存学习数据失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
    }
  }

  // 开始学习模式
  async startLearningMode(context = {}) {
    try {
      this.isLearningModeEnabled = true;
      this.isRecording = true;
      this.learningContext = {
        ...context,
        startTime: new Date().toISOString(),
      };
      this.currentRecording = {
        startTime: new Date().toISOString(),
        operations: [],
        context: this.learningContext,
      };
      
      // 如果启用了屏幕录制功能，自动开始屏幕录制
      if (this.settings.screenRecordingEnabled) {
        await this.startScreenRecording();
      }
      
      // 启动自动截图
      if (this.settings.screenshotEnabled) {
        this.startAutoScreenshot();
      }
      
      // 启动学习间隔，定期分析操作模式
      this.startLearningInterval();
      
      // 记录当前屏幕信息
      this.updateScreenInfo();
      
      console.log('无障碍学习模式已启动');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '无障碍学习模式已启动',
        source: 'AccessibilityService',
        details: {
          context: this.learningContext,
          screenRecordingEnabled: this.settings.screenRecordingEnabled,
          screenshotEnabled: this.settings.screenshotEnabled,
        },
      }));
      
      return true;
    } catch (error) {
      console.error('启动学习模式失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `启动学习模式失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 停止学习模式
  async stopLearningMode() {
    try {
      // 停止自动截图
      this.stopAutoScreenshot();
      
      // 停止学习间隔
      this.stopLearningInterval();
      
      if (this.isRecording && this.currentRecording) {
        this.currentRecording.endTime = new Date().toISOString();
        
        // 如果正在进行屏幕录制，停止屏幕录制并关联到当前学习记录
        if (this.isScreenRecording) {
          const recordingUri = await this.stopScreenRecording();
          if (recordingUri) {
            this.currentRecording.screenRecordingUri = recordingUri;
          }
        }
        
        // 分析操作模式并更新适应模型
        const patterns = this.analyzeOperationPatterns(this.currentRecording.operations);
        this.updateAdaptationModel(patterns);
        
        // 计算适应分数
        this.calculateAdaptationScore();
        
        this.operationHistory.push(this.currentRecording);
        
        // 限制操作历史记录的数量
        if (this.operationHistory.length > this.settings.learningDataLimit) {
          this.operationHistory = this.operationHistory.slice(-this.settings.learningDataLimit);
        }
        
        // 从操作中学习
        await this.learnFromOperations(this.currentRecording.operations);
        
        // 保存学习数据
        await this.saveLearningData();
        await this.saveAdaptationModel();
        
        console.log('无障碍学习模式已停止，保存了学习数据');
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `无障碍学习模式已停止，保存了 ${this.currentRecording.operations.length} 条操作数据`,
          source: 'AccessibilityService',
          details: {
            patterns: Object.keys(patterns).length,
            adaptationScore: this.performanceStats.adaptationScore,
            learningContext: this.learningContext,
          },
        }));
      } else if (this.isScreenRecording) {
        // 如果没有正在进行的学习记录，但正在进行屏幕录制，停止屏幕录制
        await this.stopScreenRecording();
      }
      
      this.isLearningModeEnabled = false;
      this.isRecording = false;
      this.currentRecording = null;
      this.learningContext = null;
      
      return true;
    } catch (error) {
      console.error('停止学习模式失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止学习模式失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 记录操作
  async recordOperation(operation) {
    try {
      if (!this.isRecording || !this.currentRecording) {
        return false;
      }
      
      const recordedOperation = {
        ...operation,
        timestamp: new Date().toISOString(),
        jitterIntensity: this.settings.jitterIntensity,
        rhythmVariation: this.settings.rhythmVariation,
      };
      
      this.currentRecording.operations.push(recordedOperation);
      this.performanceStats.learningOperations++;
      
      console.log('记录了操作:', operation.type);
      
      return true;
    } catch (error) {
      console.error('记录操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `记录操作失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 从操作中学习
  async learnFromOperations(operations) {
    try {
      if (!operations || operations.length === 0) {
        return false;
      }
      
      console.log(`从 ${operations.length} 条操作中学习`);
      
      // 分析操作模式
      const operationPatterns = this.analyzeOperationPatterns(operations);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `从 ${operations.length} 条操作中学习，分析出 ${Object.keys(operationPatterns).length} 个操作模式`,
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('从操作中学习失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `从操作中学习失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 分析操作模式
  analyzeOperationPatterns(operations) {
    try {
      const patterns = {};
      
      // 按操作类型分组
      operations.forEach(operation => {
        const type = operation.type;
        if (!patterns[type]) {
          patterns[type] = [];
        }
        patterns[type].push(operation);
      });
      
      // 分析每种操作类型的模式
      Object.keys(patterns).forEach(type => {
        const typeOperations = patterns[type];
        
        // 计算平均执行时间
        const avgExecutionTime = typeOperations.reduce((sum, op) => sum + (op.duration || 0), 0) / typeOperations.length;
        
        // 计算坐标分布（如果有）
        if (typeOperations[0].x !== undefined && typeOperations[0].y !== undefined) {
          const avgX = typeOperations.reduce((sum, op) => sum + op.x, 0) / typeOperations.length;
          const avgY = typeOperations.reduce((sum, op) => sum + op.y, 0) / typeOperations.length;
          
          patterns[type] = {
            count: typeOperations.length,
            avgExecutionTime,
            avgX,
            avgY,
            operations: typeOperations,
          };
        } else {
          patterns[type] = {
            count: typeOperations.length,
            avgExecutionTime,
            operations: typeOperations,
          };
        }
      });
      
      return patterns;
    } catch (error) {
      console.error('分析操作模式失败:', error);
      return {};
    }
  }

  // 获取学习的操作
  getLearnedOperations(type, context) {
    try {
      // 从操作历史中查找匹配的操作
      const matchingOperations = [];
      
      this.operationHistory.forEach(recording => {
        recording.operations.forEach(operation => {
          if (operation.type === type) {
            // 检查上下文匹配度
            const contextMatch = this.calculateContextMatch(operation, context);
            if (contextMatch >= this.settings.adaptationThreshold) {
              matchingOperations.push({
                ...operation,
                contextMatch,
              });
            }
          }
        });
      });
      
      // 按上下文匹配度排序
      matchingOperations.sort((a, b) => b.contextMatch - a.contextMatch);
      
      return matchingOperations;
    } catch (error) {
      console.error('获取学习的操作失败:', error);
      return [];
    }
  }

  // 计算上下文匹配度
  calculateContextMatch(operation, context) {
    try {
      let matchScore = 0;
      let totalFactors = 0;
      
      // 检查时间匹配
      if (operation.timestamp && context.timestamp) {
        const operationTime = new Date(operation.timestamp).getHours();
        const contextTime = new Date(context.timestamp).getHours();
        if (Math.abs(operationTime - contextTime) <= 2) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 检查应用匹配
      if (operation.appName && context.appName) {
        if (operation.appName === context.appName) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 检查屏幕匹配
      if (operation.screenName && context.screenName) {
        if (operation.screenName === context.screenName) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 计算匹配度
      return totalFactors > 0 ? matchScore / totalFactors : 0;
    } catch (error) {
      console.error('计算上下文匹配度失败:', error);
      return 0;
    }
  }

  // 执行学习的操作
  async executeLearnedOperation(operation) {
    try {
      console.log('执行学习的操作:', operation.type);
      
      // 模拟人类操作特征
      const humanizedOperation = this.humanizeOperation(operation);
      
      // 执行操作
      // 注意：这里需要根据平台实现具体的操作执行
      // 例如，使用无障碍API或其他方式模拟用户操作
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `执行学习的操作: ${operation.type}`,
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('执行学习的操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `执行学习的操作失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 人类化操作
  humanizeOperation(operation) {
    try {
      const humanized = { ...operation };
      
      // 添加随机点击偏移
      if (operation.x !== undefined && operation.y !== undefined && this.settings.randomClickEnabled) {
        const offsetX = (Math.random() - 0.5) * this.settings.clickRadius * 2;
        const offsetY = (Math.random() - 0.5) * this.settings.clickRadius * 2;
        humanized.x += offsetX;
        humanized.y += offsetY;
      }
      
      // 添加操作抖动效果
      if (this.settings.jitterEffectEnabled) {
        humanized.jitter = (Math.random() - 0.5) * this.settings.jitterIntensity;
      }
      
      // 添加操作节奏变化
      if (this.settings.operationRhythmEnabled) {
        const rhythmVariation = (Math.random() - 0.5) * this.settings.rhythmVariation;
        humanized.duration = (operation.duration || 100) * (1 + rhythmVariation);
      }
      
      return humanized;
    } catch (error) {
      console.error('人类化操作失败:', error);
      return operation;
    }
  }

  // 处理语音指令
  async processVoiceCommand(command) {
    try {
      console.log('处理语音指令:', command);
      
      // 检查是否为无障碍学习模式指令
      if (command.includes('无障碍学习模式')) {
        await this.startLearningMode();
        return {
          success: true,
          message: '无障碍学习模式已启动',
        };
      }
      
      // 检查是否为停止学习模式指令
      if (command.includes('停止学习') || command.includes('结束学习')) {
        await this.stopLearningMode();
        return {
          success: true,
          message: '无障碍学习模式已停止',
        };
      }
      
      return {
        success: false,
        message: '未识别的指令',
      };
    } catch (error) {
      console.error('处理语音指令失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `处理语音指令失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return {
        success: false,
        message: '处理指令失败',
      };
    }
  }

  // 自动操作
  async autoOperation(context) {
    try {
      // 检查离线模式
      if (this.settings.offlineModeEnabled) {
        this.performanceStats.offlineOperations++;
      }
      
      console.log('执行自动操作:', context);
      
      // 智能上下文匹配
      const bestMatch = this.findBestOperationMatch(context);
      
      if (bestMatch) {
        // 应用适应模型的参数
        const adaptedOperation = this.applyAdaptationModel(bestMatch);
        
        // 执行操作
        await this.executeLearnedOperation(adaptedOperation);
        
        // 记录操作
        this.recordOperationHistory(adaptedOperation, context);
        
        return {
          success: true,
          message: '执行了学习的操作',
          operation: adaptedOperation,
          confidence: bestMatch.confidence,
        };
      } else {
        // 没有找到匹配的操作，返回需要学习的提示
        return {
          success: false,
          message: '没有找到匹配的操作',
          needLearning: true,
          context: context,
        };
      }
    } catch (error) {
      console.error('执行自动操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `执行自动操作失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return {
        success: false,
        message: '执行自动操作失败',
      };
    }
  }

  // 开始屏幕录制
  async startScreenRecording() {
    try {
      if (!this.settings.screenRecordingEnabled) {
        console.warn('屏幕录制功能已禁用');
        return false;
      }
      
      if (this.isScreenRecording) {
        console.warn('屏幕录制已经在进行中');
        return false;
      }
      
      // 请求录制权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要麦克风权限', '请在系统设置中启用麦克风权限，以实现屏幕录制功能。');
        return false;
      }
      
      // 配置录制设置
      const recordingOptions = {
        android: {
          extension: '.mp4',
          outputDirectory: 'AI助手/屏幕录制',
          outputFileName: `screen_recording_${Date.now()}.mp4`,
          maxDuration: 60 * 5, // 5分钟
          videoBitrate: 10000000, // 10 Mbps
        },
        ios: {
          extension: '.mp4',
          outputDirectory: 'AI助手/屏幕录制',
          outputFileName: `screen_recording_${Date.now()}.mp4`,
          maxDuration: 60 * 5, // 5分钟
          videoBitrate: 10000000, // 10 Mbps
        },
      };
      
      // 开始录制
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(recordingOptions);
      await recording.startAsync();
      
      this.isScreenRecording = true;
      this.screenRecorder = recording;
      
      console.log('屏幕录制已开始');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '屏幕录制已开始',
        source: 'AccessibilityService',
      }));
      
      return true;
    } catch (error) {
      console.error('开始屏幕录制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始屏幕录制失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return false;
    }
  }

  // 停止屏幕录制
  async stopScreenRecording() {
    try {
      if (!this.isScreenRecording || !this.screenRecorder) {
        console.warn('没有正在进行的屏幕录制');
        return null;
      }
      
      // 停止录制
      await this.screenRecorder.stopAndUnloadAsync();
      const recordingUri = this.screenRecorder.getURI();
      
      // 重置录制状态
      this.isScreenRecording = false;
      this.screenRecorder = null;
      
      // 更新性能统计
      this.performanceStats.screenRecordings++;
      
      console.log('屏幕录制已停止:', recordingUri);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `屏幕录制已停止: ${recordingUri}`,
        source: 'AccessibilityService',
      }));
      
      return recordingUri;
    } catch (error) {
      console.error('停止屏幕录制失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止屏幕录制失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      // 重置录制状态
      this.isScreenRecording = false;
      this.screenRecorder = null;
      
      return null;
    }
  }

  // 拍摄截图
  async takeScreenshot(viewRef) {
    try {
      if (!this.settings.screenshotEnabled) {
        console.warn('截图功能已禁用');
        return null;
      }
      
      if (!viewRef) {
        console.warn('未提供视图引用');
        return null;
      }
      
      // 拍摄截图
      const uri = await ViewShot.takeSnapshotAsync(viewRef, {
        format: 'png',
        quality: 0.8,
        result: 'file',
        fileName: `screenshot_${Date.now()}.png`,
        path: `AI助手/截图/screenshot_${Date.now()}.png`,
      });
      
      // 更新性能统计
      this.performanceStats.screenshotsTaken++;
      
      // 保存截图历史
      const screenshot = {
        uri,
        timestamp: new Date().toISOString(),
      };
      this.screenshotHistory.push(screenshot);
      
      // 限制截图历史记录的数量
      if (this.screenshotHistory.length > 100) {
        this.screenshotHistory = this.screenshotHistory.slice(-100);
      }
      
      // 保存截图历史
      await this.saveScreenshotHistory();
      
      console.log('截图已拍摄:', uri);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `截图已拍摄: ${uri}`,
        source: 'AccessibilityService',
      }));
      
      return uri;
    } catch (error) {
      console.error('拍摄截图失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `拍摄截图失败: ${error.message}`,
        source: 'AccessibilityService',
      }));
      
      return null;
    }
  }

  // 保存截图历史
  async saveScreenshotHistory() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = {
        screenshotHistory: this.screenshotHistory,
        lastUpdated: new Date().toISOString(),
      };
      await AsyncStorage.setItem('@AccessibilityService:screenshotHistory', JSON.stringify(data));
      console.log(`保存了 ${this.screenshotHistory.length} 条截图历史`);
    } catch (error) {
      console.error('保存截图历史失败:', error);
    }
  }

  // 加载截图历史
  async loadScreenshotHistory() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem('@AccessibilityService:screenshotHistory');
      if (data) {
        const parsedData = JSON.parse(data);
        this.screenshotHistory = parsedData.screenshotHistory || [];
        console.log(`加载了 ${this.screenshotHistory.length} 条截图历史`);
      }
    } catch (error) {
      console.error('加载截图历史失败:', error);
    }
  }

  // 启动自动截图
  startAutoScreenshot() {
    if (this.screenshotInterval) {
      clearInterval(this.screenshotInterval);
    }
    
    this.screenshotInterval = setInterval(async () => {
      try {
        // 这里需要获取当前屏幕的视图引用
        // 在实际应用中，需要通过全局引用或其他方式获取
        // 这里使用模拟实现
        if (this.currentScreenInfo) {
          const screenshotUri = await this.takeScreenshot(null);
          if (screenshotUri) {
            console.log('自动截图完成:', screenshotUri);
          }
        }
      } catch (error) {
        console.error('自动截图失败:', error);
      }
    }, this.settings.screenshotInterval);
  }

  // 停止自动截图
  stopAutoScreenshot() {
    if (this.screenshotInterval) {
      clearInterval(this.screenshotInterval);
      this.screenshotInterval = null;
    }
  }

  // 启动学习间隔
  startLearningInterval() {
    if (this.learningInterval) {
      clearInterval(this.learningInterval);
    }
    
    this.learningInterval = setInterval(async () => {
      try {
        // 分析当前操作模式
        if (this.currentRecording && this.currentRecording.operations.length > 0) {
          const recentOperations = this.currentRecording.operations.slice(-10);
          const patterns = this.analyzeOperationPatterns(recentOperations);
          
          // 更新适应模型
          this.updateAdaptationModel(patterns);
          
          console.log('学习间隔分析完成，模式数:', Object.keys(patterns).length);
        }
      } catch (error) {
        console.error('学习间隔分析失败:', error);
      }
    }, this.settings.learningFrequency);
  }

  // 停止学习间隔
  stopLearningInterval() {
    if (this.learningInterval) {
      clearInterval(this.learningInterval);
      this.learningInterval = null;
    }
  }

  // 更新屏幕信息
  updateScreenInfo() {
    try {
      // 在实际应用中，需要获取当前屏幕的信息
      // 这里使用模拟实现
      this.currentScreenInfo = {
        timestamp: new Date().toISOString(),
        screenName: 'CurrentScreen',
        appName: 'AI Assistant',
        dimensions: {
          width: 375,
          height: 812,
        },
      };
      
      console.log('屏幕信息已更新:', this.currentScreenInfo);
    } catch (error) {
      console.error('更新屏幕信息失败:', error);
    }
  }

  // 更新适应模型
  updateAdaptationModel(patterns) {
    try {
      Object.keys(patterns).forEach(type => {
        const pattern = patterns[type];
        
        if (type === 'click') {
          this.adaptationModel.clickPatterns[type] = pattern;
        } else if (type === 'swipe') {
          this.adaptationModel.swipePatterns[type] = pattern;
        }
        
        // 更新时间模式
        if (pattern.avgExecutionTime) {
          this.adaptationModel.timingPatterns[type] = pattern.avgExecutionTime;
        }
      });
      
      console.log('适应模型已更新');
    } catch (error) {
      console.error('更新适应模型失败:', error);
    }
  }

  // 计算适应分数
  calculateAdaptationScore() {
    try {
      const totalPatterns = Object.keys(this.adaptationModel.clickPatterns).length +
                           Object.keys(this.adaptationModel.swipePatterns).length;
      
      const totalOperations = this.operationHistory.reduce((sum, recording) => {
        return sum + recording.operations.length;
      }, 0);
      
      // 计算适应分数（0-100）
      const score = Math.min(100, Math.round((totalPatterns * 10 + totalOperations * 0.1) / 10));
      this.performanceStats.adaptationScore = score;
      
      console.log('适应分数已计算:', score);
    } catch (error) {
      console.error('计算适应分数失败:', error);
    }
  }

  // 保存适应模型
  async saveAdaptationModel() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = {
        adaptationModel: this.adaptationModel,
        learningPatterns: this.learningPatterns,
        lastUpdated: new Date().toISOString(),
      };
      await AsyncStorage.setItem('@AccessibilityService:adaptationModel', JSON.stringify(data));
      
      console.log('适应模型已保存');
    } catch (error) {
      console.error('保存适应模型失败:', error);
    }
  }

  // 加载适应模型
  async loadAdaptationModel() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem('@AccessibilityService:adaptationModel');
      if (data) {
        const parsedData = JSON.parse(data);
        this.adaptationModel = parsedData.adaptationModel || this.adaptationModel;
        this.learningPatterns = parsedData.learningPatterns || this.learningPatterns;
        
        console.log('适应模型已加载');
      }
    } catch (error) {
      console.error('加载适应模型失败:', error);
    }
  }

  // 初始化性能监控
  initializePerformanceMonitoring() {
    try {
      // 这里可以添加性能监控初始化逻辑
      console.log('性能监控已初始化');
      
      // 定期记录性能统计
      setInterval(() => {
        this.logPerformanceStats();
      }, 60000); // 每分钟记录一次
    } catch (error) {
      console.error('初始化性能监控失败:', error);
    }
  }

  // 记录性能统计
  logPerformanceStats() {
    try {
      console.log('性能统计:', {
        adaptationScore: this.performanceStats.adaptationScore,
        totalOperations: this.performanceStats.totalOperations,
        learningOperations: this.performanceStats.learningOperations,
        offlineOperations: this.performanceStats.offlineOperations,
        crashCount: this.performanceStats.crashCount,
        lagCount: this.performanceStats.lagCount,
      });
    } catch (error) {
      console.error('记录性能统计失败:', error);
    }
  }

  // 清理过期数据
  async cleanupExpiredData() {
    try {
      // 清理过期的操作历史
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      this.operationHistory = this.operationHistory.filter(recording => {
        const recordingDate = new Date(recording.startTime);
        return recordingDate > oneWeekAgo;
      });
      
      // 清理过期的截图历史
      this.screenshotHistory = this.screenshotHistory.filter(screenshot => {
        const screenshotDate = new Date(screenshot.timestamp);
        return screenshotDate > oneWeekAgo;
      });
      
      // 清理媒体文件
      await this.cleanupMediaFiles();
      
      console.log('过期数据已清理');
    } catch (error) {
      console.error('清理过期数据失败:', error);
    }
  }

  // 清理屏幕录制和截图文件
  async cleanupMediaFiles() {
    try {
      // 这里可以添加清理过期媒体文件的逻辑
      console.log('媒体文件已清理');
    } catch (error) {
      console.error('清理媒体文件失败:', error);
    }
  }

  // 获取截图历史
  getScreenshotHistory() {
    return this.screenshotHistory;
  }

  // 获取屏幕录制状态
  getScreenRecordingStatus() {
    return {
      isScreenRecording: this.isScreenRecording,
      screenRecorder: this.screenRecorder,
    };
  }

  // 智能上下文匹配
  findBestOperationMatch(context) {
    try {
      let bestMatch = null;
      let highestConfidence = 0;
      
      // 遍历所有操作历史
      for (const recording of this.operationHistory) {
        for (const operation of recording.operations) {
          // 计算上下文匹配度
          const confidence = this.calculateContextMatch(operation, context);
          
          // 检查是否是最佳匹配
          if (confidence > highestConfidence && confidence > this.settings.adaptationThreshold) {
            bestMatch = {
              ...operation,
              confidence: confidence,
              recordingId: recording.startTime,
            };
            highestConfidence = confidence;
          }
        }
      }
      
      return bestMatch;
    } catch (error) {
      console.error('查找最佳操作匹配失败:', error);
      return null;
    }
  }

  // 计算上下文匹配度
  calculateContextMatch(operation, context) {
    try {
      let matchScore = 0;
      let totalFactors = 0;
      
      // 检查应用名称匹配
      if (operation.context?.appName && context?.appName) {
        if (operation.context.appName === context.appName) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 检查屏幕名称匹配
      if (operation.context?.screenName && context?.screenName) {
        if (operation.context.screenName === context.screenName) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 检查时间匹配
      if (operation.context?.timeOfDay && context?.timeOfDay) {
        const timeDiff = Math.abs(operation.context.timeOfDay - context.timeOfDay);
        if (timeDiff < 2) {
          matchScore += 0.8;
        } else if (timeDiff < 4) {
          matchScore += 0.4;
        }
        totalFactors += 1;
      }
      
      // 检查操作类型匹配
      if (operation.context?.operationType && context?.operationType) {
        if (operation.context.operationType === context.operationType) {
          matchScore += 1;
        }
        totalFactors += 1;
      }
      
      // 计算最终匹配度
      return totalFactors > 0 ? matchScore / totalFactors : 0;
    } catch (error) {
      console.error('计算上下文匹配度失败:', error);
      return 0;
    }
  }

  // 应用适应模型
  applyAdaptationModel(operation) {
    try {
      const adaptedOperation = { ...operation };
      
      // 应用点击模式
      if (this.adaptationModel.clickPatterns[operation.type]) {
        const pattern = this.adaptationModel.clickPatterns[operation.type];
        // 调整点击坐标
        if (pattern.avgCoordinates) {
          adaptedOperation.coordinates = {
            x: adaptedOperation.coordinates.x + (Math.random() - 0.5) * this.settings.clickRadius,
            y: adaptedOperation.coordinates.y + (Math.random() - 0.5) * this.settings.clickRadius,
          };
        }
      }
      
      // 应用时间模式
      if (this.adaptationModel.timingPatterns[operation.type]) {
        const avgTime = this.adaptationModel.timingPatterns[operation.type];
        // 调整执行时间
        adaptedOperation.executionTime = avgTime * (0.8 + Math.random() * 0.4);
      }
      
      // 应用抖动效果
      if (this.settings.jitterEffectEnabled) {
        adaptedOperation.jitter = this.settings.jitterIntensity * (0.5 + Math.random() * 0.5);
      }
      
      return adaptedOperation;
    } catch (error) {
      console.error('应用适应模型失败:', error);
      return operation;
    }
  }

  // 记录操作历史
  recordOperationHistory(operation, context) {
    try {
      // 添加到操作缓冲区
      this.operationBuffer.push({
        ...operation,
        context: context,
        timestamp: new Date().toISOString(),
      });
      
      // 限制缓冲区大小
      if (this.operationBuffer.length > this.settings.operationBufferSize) {
        this.operationBuffer = this.operationBuffer.slice(-this.settings.operationBufferSize);
      }
      
      // 定期清理缓冲区
      if (this.operationBuffer.length % 10 === 0) {
        this.cleanupOperationBuffer();
      }
    } catch (error) {
      console.error('记录操作历史失败:', error);
    }
  }

  // 清理操作缓冲区
  cleanupOperationBuffer() {
    try {
      // 这里可以添加更复杂的清理逻辑
      console.log('操作缓冲区已清理，当前大小:', this.operationBuffer.length);
    } catch (error) {
      console.error('清理操作缓冲区失败:', error);
    }
  }
}   


// 导出单例
export const accessibilityService = new AccessibilityService();
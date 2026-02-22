import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deviceInfoService } from './DeviceService';
import * as Device from 'expo-device';

const PERFORMANCE_STORAGE_KEY = '@PerformanceMonitor:data';
const MEMORY_THRESHOLD = 200 * 1024 * 1024; // 200MB
const FPS_THRESHOLD = 30;
const HIGH_PERFORMANCE_FPS = 50;
const LOW_PERFORMANCE_FPS = 20;

export class PerformanceMonitor {
  constructor() {
    this.isMonitoring = false;
    this.frameCount = 0;
    this.lastFrameTime = 0;
    this.fps = 0;
    this.memoryUsage = 0;
    this.performanceData = [];
    this.memoryCheckInterval = null;
    this.fpsCheckInterval = null;
    this.devicePerformanceLevel = 'medium'; // low, medium, high
    this.adaptiveSettings = {};
    this.performanceHistory = [];
  }

  async initialize() {
    try {
      console.log('初始化性能监控...');
      
      // 加载之前的性能数据
      await this.loadPerformanceData();
      
      // 检测设备性能
      await this.detectDevicePerformance();
      
      // 初始化自适应设置
      this.initializeAdaptiveSettings();
      
      // 开始性能监控
      this.startMonitoring();
      
      this.isInitialized = true;
      console.log('性能监控初始化完成');
      console.log('设备性能等级:', this.devicePerformanceLevel);
      console.log('自适应设置:', this.adaptiveSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '性能监控初始化完成',
        source: 'PerformanceMonitor',
        details: {
          devicePerformanceLevel: this.devicePerformanceLevel,
          adaptiveSettings: this.adaptiveSettings,
        },
      }));
      
      return true;
    } catch (error) {
      console.error('性能监控初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `性能监控初始化失败: ${error.message}`,
        source: 'PerformanceMonitor',
      }));
      
      return false;
    }
  }

  // 开始性能监控
  startMonitoring() {
    if (this.isMonitoring) {
      return;
    }
    
    this.isMonitoring = true;
    
    // 开始帧率监控
    this.startFPSMonitoring();
    
    // 开始内存监控
    this.startMemoryMonitoring();
    
    console.log('性能监控已启动');
  }

  // 检测设备性能
  async detectDevicePerformance() {
    try {
      console.log('开始检测设备性能...');
      
      // 获取设备信息
      const deviceInfo = await deviceInfoService.getDeviceInfo();
      
      // 根据设备信息评估性能等级
      if (deviceInfo) {
        const { platform, osVersion, deviceType, memorySize, processorCount } = deviceInfo;
        
        // 更详细的性能评估逻辑
        if (platform === 'iOS') {
          // iOS设备性能评估
          if (osVersion >= 16) {
            // 检查设备型号
            const deviceModel = Device.modelName;
            if (deviceModel && (deviceModel.includes('iPhone 14') || deviceModel.includes('iPhone 15') || deviceModel.includes('iPad Pro'))) {
              this.devicePerformanceLevel = 'high';
            } else if (memorySize && memorySize >= 4096) { // 4GB以上内存
              this.devicePerformanceLevel = 'high';
            } else if (osVersion >= 14 && (memorySize && memorySize >= 3072)) { // 3GB以上内存
              this.devicePerformanceLevel = 'medium';
            } else {
              this.devicePerformanceLevel = 'low';
            }
          } else if (osVersion >= 12) {
            if (memorySize && memorySize >= 3072) { // 3GB以上内存
              this.devicePerformanceLevel = 'medium';
            } else {
              this.devicePerformanceLevel = 'low';
            }
          } else {
            this.devicePerformanceLevel = 'low';
          }
        } else if (platform === 'Android') {
          // Android设备性能评估
          if (osVersion >= 13) {
            if (memorySize && memorySize >= 6144) { // 6GB以上内存
              this.devicePerformanceLevel = 'high';
            } else if (memorySize && memorySize >= 4096) { // 4GB以上内存
              this.devicePerformanceLevel = 'medium';
            } else {
              this.devicePerformanceLevel = 'low';
            }
          } else if (osVersion >= 10) {
            if (memorySize && memorySize >= 4096) { // 4GB以上内存
              this.devicePerformanceLevel = 'medium';
            } else {
              this.devicePerformanceLevel = 'low';
            }
          } else if (osVersion >= 8) {
            this.devicePerformanceLevel = 'low';
          } else {
            this.devicePerformanceLevel = 'low';
          }
        }
      }
      
      console.log('设备性能检测完成:', this.devicePerformanceLevel);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `设备性能检测完成: ${this.devicePerformanceLevel}`,
        source: 'PerformanceMonitor',
        details: {
          deviceInfo: deviceInfo || {},
          deviceModel: Device.modelName,
        },
      }));
      
      return this.devicePerformanceLevel;
    } catch (error) {
      console.error('检测设备性能失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `检测设备性能失败: ${error.message}`,
        source: 'PerformanceMonitor',
      }));
      
      // 默认性能等级
      this.devicePerformanceLevel = 'medium';
      return this.devicePerformanceLevel;
    }
  }
  
  // 初始化自适应设置
  initializeAdaptiveSettings() {
    console.log('初始化自适应设置...');
    
    // 根据设备性能等级设置自适应参数
    switch (this.devicePerformanceLevel) {
      case 'high':
        this.adaptiveSettings = {
          animationEnabled: true,
          highQualityRendering: true,
          backgroundTasksLimit: 10,
          memoryCacheLimit: 150 * 1024 * 1024, // 150MB
          imageCacheLimit: 80 * 1024 * 1024, // 80MB
          refreshRate: 60,
          maxConcurrentRequests: 10,
          rendering3dEnabled: true,
          quality3d: 'high',
          imageQuality: 'high',
          videoQuality: 'high',
          preloadAssets: true,
          batchUpdates: false, // 高性能设备可以禁用批处理以获得更流畅的体验
        };
        break;
      case 'medium':
        this.adaptiveSettings = {
          animationEnabled: true,
          highQualityRendering: true,
          backgroundTasksLimit: 7,
          memoryCacheLimit: 100 * 1024 * 1024, // 100MB
          imageCacheLimit: 50 * 1024 * 1024, // 50MB
          refreshRate: 60,
          maxConcurrentRequests: 7,
          rendering3dEnabled: true,
          quality3d: 'medium',
          imageQuality: 'medium',
          videoQuality: 'medium',
          preloadAssets: true,
          batchUpdates: true,
        };
        break;
      case 'low':
        this.adaptiveSettings = {
          animationEnabled: false,
          highQualityRendering: false,
          backgroundTasksLimit: 4,
          memoryCacheLimit: 60 * 1024 * 1024, // 60MB
          imageCacheLimit: 30 * 1024 * 1024, // 30MB
          refreshRate: 30,
          maxConcurrentRequests: 4,
          rendering3dEnabled: false,
          quality3d: 'low',
          imageQuality: 'low',
          videoQuality: 'low',
          preloadAssets: false,
          batchUpdates: true,
        };
        break;
      default:
        this.adaptiveSettings = {
          animationEnabled: true,
          highQualityRendering: true,
          backgroundTasksLimit: 7,
          memoryCacheLimit: 100 * 1024 * 1024, // 100MB
          imageCacheLimit: 50 * 1024 * 1024, // 50MB
          refreshRate: 60,
          maxConcurrentRequests: 7,
          rendering3dEnabled: true,
          quality3d: 'medium',
          imageQuality: 'medium',
          videoQuality: 'medium',
          preloadAssets: true,
          batchUpdates: true,
        };
    }
    
    console.log('自适应设置初始化完成:', this.adaptiveSettings);
    
    // 应用自适应设置
    this.applyAdaptiveSettings();
    
    return this.adaptiveSettings;
  }
  
  // 应用自适应设置
  applyAdaptiveSettings() {
    console.log('应用自适应设置...');
    
    // 这里可以根据自适应设置调整应用的各个方面
    // 例如：
    // 1. 调整动画效果
    // 2. 调整渲染质量
    // 3. 调整后台任务数量
    // 4. 调整缓存大小
    // 5. 调整网络请求并发数
    
    // 记录日志
    store.dispatch(addLog({
      level: 'info',
      message: '自适应设置已应用',
      source: 'PerformanceMonitor',
      details: this.adaptiveSettings,
    }));
  }
  
  // 动态调整性能设置
  adjustPerformanceSettings() {
    console.log('动态调整性能设置...');
    
    // 分析最近的性能数据
    const recentData = this.performanceData.slice(-15); // 最近15条数据
    if (recentData.length === 0) return;
    
    // 计算平均帧率
    const avgFps = recentData.reduce((sum, data) => sum + (data.fps || 0), 0) / recentData.length;
    
    // 计算平均内存使用
    const avgMemory = recentData.reduce((sum, data) => sum + (data.memoryUsage || 0), 0) / recentData.length;
    
    // 计算帧率方差，评估性能稳定性
    const fpsVariance = recentData.reduce((sum, data) => sum + Math.pow((data.fps || 0) - avgFps, 2), 0) / recentData.length;
    
    console.log('性能分析结果:', {
      avgFps,
      avgMemory,
      fpsVariance,
      dataPoints: recentData.length,
    });
    
    // 根据性能分析结果动态调整设置
    if (avgFps < LOW_PERFORMANCE_FPS) {
      // 帧率过低，降低性能消耗
      console.log('帧率过低，降低性能消耗');
      this.adaptiveSettings.animationEnabled = false;
      this.adaptiveSettings.highQualityRendering = false;
      this.adaptiveSettings.rendering3dEnabled = false;
      this.adaptiveSettings.backgroundTasksLimit = Math.max(2, this.adaptiveSettings.backgroundTasksLimit - 2);
      this.adaptiveSettings.maxConcurrentRequests = Math.max(2, this.adaptiveSettings.maxConcurrentRequests - 2);
      this.adaptiveSettings.preloadAssets = false;
      this.adaptiveSettings.batchUpdates = true;
      
      // 降低缓存大小
      this.adaptiveSettings.memoryCacheLimit = Math.max(30 * 1024 * 1024, this.adaptiveSettings.memoryCacheLimit * 0.8);
      this.adaptiveSettings.imageCacheLimit = Math.max(15 * 1024 * 1024, this.adaptiveSettings.imageCacheLimit * 0.8);
    } else if (avgFps > HIGH_PERFORMANCE_FPS && avgMemory < this.adaptiveSettings.memoryCacheLimit * 0.7 && fpsVariance < 50) {
      // 性能良好且稳定，可以适当提高性能设置
      console.log('性能良好，提高性能设置');
      if (this.devicePerformanceLevel !== 'low') {
        this.adaptiveSettings.animationEnabled = true;
        this.adaptiveSettings.highQualityRendering = true;
        this.adaptiveSettings.rendering3dEnabled = true;
        this.adaptiveSettings.backgroundTasksLimit = Math.min(12, this.adaptiveSettings.backgroundTasksLimit + 1);
        this.adaptiveSettings.maxConcurrentRequests = Math.min(12, this.adaptiveSettings.maxConcurrentRequests + 1);
        this.adaptiveSettings.preloadAssets = true;
        
        // 提高缓存大小
        this.adaptiveSettings.memoryCacheLimit = Math.min(200 * 1024 * 1024, this.adaptiveSettings.memoryCacheLimit * 1.1);
        this.adaptiveSettings.imageCacheLimit = Math.min(100 * 1024 * 1024, this.adaptiveSettings.imageCacheLimit * 1.1);
      }
    } else if (avgMemory > this.adaptiveSettings.memoryCacheLimit * 0.9) {
      // 内存使用过高，优先优化内存
      console.log('内存使用过高，优化内存设置');
      this.adaptiveSettings.preloadAssets = false;
      this.adaptiveSettings.batchUpdates = true;
      
      // 显著降低缓存大小
      this.adaptiveSettings.memoryCacheLimit = Math.max(30 * 1024 * 1024, this.adaptiveSettings.memoryCacheLimit * 0.7);
      this.adaptiveSettings.imageCacheLimit = Math.max(15 * 1024 * 1024, this.adaptiveSettings.imageCacheLimit * 0.7);
    }
    
    // 应用调整后的设置
    this.applyAdaptiveSettings();
    
    // 记录日志
    store.dispatch(addLog({
      level: 'info',
      message: '性能设置已动态调整',
      source: 'PerformanceMonitor',
      details: {
        avgFps,
        avgMemory,
        fpsVariance,
        devicePerformanceLevel: this.devicePerformanceLevel,
        newSettings: this.adaptiveSettings,
      },
    }));
  }

  // 停止性能监控
  stopMonitoring() {
    if (!this.isMonitoring) {
      return;
    }
    
    this.isMonitoring = false;
    
    // 停止帧率监控
    if (this.fpsCheckInterval) {
      clearInterval(this.fpsCheckInterval);
      this.fpsCheckInterval = null;
    }
    
    // 停止内存监控
    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval);
      this.memoryCheckInterval = null;
    }
    
    console.log('性能监控已停止');
  }

  // 开始帧率监控
  startFPSMonitoring() {
    // 重置帧率计数器
    this.frameCount = 0;
    this.lastFrameTime = Date.now();
    
    // 每1秒计算一次帧率
    this.fpsCheckInterval = setInterval(() => {
      const currentTime = Date.now();
      const elapsedTime = (currentTime - this.lastFrameTime) / 1000;
      
      this.fps = Math.round(this.frameCount / elapsedTime);
      
      // 检查帧率是否低于阈值
      if (this.fps < FPS_THRESHOLD) {
        console.warn(`帧率过低: ${this.fps} FPS`);
        
        // 记录低帧率警告
        store.dispatch(addLog({
          level: 'warn',
          message: `帧率过低: ${this.fps} FPS`,
          source: 'PerformanceMonitor',
        }));
        
        // 触发性能优化
        this.optimizePerformance();
      }
      
      // 重置计数器
      this.frameCount = 0;
      this.lastFrameTime = currentTime;
      
      // 记录性能数据
      this.recordPerformanceData();
    }, 1000);
  }

  // 开始内存监控
  startMemoryMonitoring() {
    // 每5秒检查一次内存使用情况
    this.memoryCheckInterval = setInterval(async () => {
      try {
        // 尝试获取真实的内存使用情况
        let memoryUsage = 0;
        
        // 检查是否有原生模块可用
        if (global.performance && global.performance.memory) {
          // Web平台的内存获取
          memoryUsage = global.performance.memory.usedJSHeapSize;
        } else if (global.nativeMemoryInfo) {
          // 自定义原生模块获取内存信息
          try {
            const memoryInfo = await global.nativeMemoryInfo.getMemoryInfo();
            if (memoryInfo && memoryInfo.usedMemory) {
              memoryUsage = memoryInfo.usedMemory;
            }
          } catch (err) {
            console.warn('获取原生内存信息失败:', err);
          }
        } else {
          // 回退到模拟值，但添加更合理的范围
          // 根据设备性能等级设置不同的基准值
          const baseMemory = {
            'low': 100,
            'medium': 150,
            'high': 200
          }[this.devicePerformanceLevel] || 150;
          
          // 添加一些随机波动
          const fluctuation = Math.random() * 50 - 25; // -25到+25MB
          memoryUsage = (baseMemory + fluctuation) * 1024 * 1024;
        }
        
        this.memoryUsage = memoryUsage;
        
        // 检查内存使用是否超过阈值
        if (this.memoryUsage > MEMORY_THRESHOLD) {
          console.warn(`内存使用过高: ${Math.round(this.memoryUsage / (1024 * 1024))} MB`);
          
          // 记录内存警告
          store.dispatch(addLog({
            level: 'warn',
            message: `内存使用过高: ${Math.round(this.memoryUsage / (1024 * 1024))} MB`,
            source: 'PerformanceMonitor',
          }));
          
          // 触发内存优化
          this.optimizeMemory();
        }
      } catch (error) {
        console.error('检查内存使用情况失败:', error);
      }
    }, 5000);
  }

  // 记录性能数据
  recordPerformanceData() {
    const data = {
      timestamp: new Date().toISOString(),
      fps: this.fps,
      memoryUsage: this.memoryUsage,
    };
    
    this.performanceData.push(data);
    this.performanceHistory.push(data);
    
    // 限制性能数据的长度
    if (this.performanceData.length > 100) {
      this.performanceData = this.performanceData.slice(-100);
    }
    
    // 限制性能历史数据的长度
    if (this.performanceHistory.length > 100) {
      this.performanceHistory = this.performanceHistory.slice(-100);
    }
    
    // 每10条数据动态调整一次性能设置
    if (this.performanceHistory.length % 10 === 0) {
      this.adjustPerformanceSettings();
    }
    
    // 保存性能数据
    this.savePerformanceData();
  }

  // 加载性能数据
  async loadPerformanceData() {
    try {
      const data = await AsyncStorage.getItem(PERFORMANCE_STORAGE_KEY);
      if (data) {
        this.performanceData = JSON.parse(data);
      }
    } catch (error) {
      console.error('加载性能数据失败:', error);
    }
  }

  // 保存性能数据
  async savePerformanceData() {
    try {
      await AsyncStorage.setItem(PERFORMANCE_STORAGE_KEY, JSON.stringify(this.performanceData));
    } catch (error) {
      console.error('保存性能数据失败:', error);
    }
  }

  // 优化性能
  optimizePerformance() {
    console.log('开始性能优化...');
    
    // 具体的性能优化策略
    // 1. 减少不必要的渲染
    this.reduceUnnecessaryRenders();
    
    // 2. 优化网络请求
    this.optimizeNetworkRequests();
    
    // 3. 减少UI复杂度
    this.reduceUIComplexity();
    
    // 4. 优化动画性能
    this.optimizeAnimations();
    
    // 5. 暂停后台任务
    this.pauseBackgroundTasks();
    
    // 记录优化操作
    store.dispatch(addLog({
      level: 'info',
      message: '触发性能优化',
      source: 'PerformanceMonitor',
      details: {
        currentFps: this.fps,
        currentMemory: this.memoryUsage,
        optimizationSteps: ['减少渲染', '优化网络请求', '减少UI复杂度', '优化动画', '暂停后台任务'],
      },
    }));
  }

  // 减少不必要的渲染
  reduceUnnecessaryRenders() {
    console.log('减少不必要的渲染...');
    // 在实际应用中，这里可以通过Redux或其他状态管理库来优化渲染
    // 例如：使用shouldComponentUpdate、React.memo等
  }

  // 优化网络请求
  optimizeNetworkRequests() {
    console.log('优化网络请求...');
    // 在实际应用中，这里可以：
    // 1. 合并多个网络请求
    // 2. 延迟非关键的网络请求
    // 3. 减少请求频率
  }

  // 减少UI复杂度
  reduceUIComplexity() {
    console.log('减少UI复杂度...');
    // 在实际应用中，这里可以：
    // 1. 简化当前屏幕的UI
    // 2. 减少同时显示的元素数量
    // 3. 降低视觉效果复杂度
  }

  // 优化动画性能
  optimizeAnimations() {
    console.log('优化动画性能...');
    // 在实际应用中，这里可以：
    // 1. 暂停非关键动画
    // 2. 降低动画帧率
    // 3. 使用更高效的动画实现
  }

  // 暂停后台任务
  pauseBackgroundTasks() {
    console.log('暂停后台任务...');
    // 在实际应用中，这里可以：
    // 1. 暂停非关键的后台任务
    // 2. 减少后台任务的执行频率
  }

  // 优化内存
  optimizeMemory() {
    console.log('开始内存优化...');
    
    // 具体的内存优化策略
    // 1. 清理缓存
    this.clearCache();
    
    // 2. 释放未使用的资源
    this.releaseUnusedResources();
    
    // 3. 优化图片加载
    this.optimizeImageLoading();
    
    // 4. 减少内存泄漏
    this.reduceMemoryLeaks();
    
    // 5. 强制垃圾回收（如果支持）
    this.forceGarbageCollection();
    
    // 记录优化操作
    store.dispatch(addLog({
      level: 'info',
      message: '触发内存优化',
      source: 'PerformanceMonitor',
      details: {
        currentMemory: this.memoryUsage,
        memoryThreshold: MEMORY_THRESHOLD,
        optimizationSteps: ['清理缓存', '释放资源', '优化图片加载', '减少内存泄漏', '强制垃圾回收'],
      },
    }));
  }

  // 清理缓存
  clearCache() {
    console.log('清理缓存...');
    // 在实际应用中，这里可以：
    // 1. 清理图片缓存
    // 2. 清理网络缓存
    // 3. 清理其他临时数据
  }

  // 释放未使用的资源
  releaseUnusedResources() {
    console.log('释放未使用的资源...');
    // 在实际应用中，这里可以：
    // 1. 释放未使用的图片资源
    // 2. 释放未使用的音频资源
    // 3. 释放未使用的视频资源
  }

  // 优化图片加载
  optimizeImageLoading() {
    console.log('优化图片加载...');
    // 在实际应用中，这里可以：
    // 1. 使用适当尺寸的图片
    // 2. 使用渐进式图片加载
    // 3. 减少同时加载的图片数量
  }

  // 减少内存泄漏
  reduceMemoryLeaks() {
    console.log('减少内存泄漏...');
    // 在实际应用中，这里可以：
    // 1. 清理事件监听器
    // 2. 清理定时器
    // 3. 清理其他可能导致内存泄漏的引用
  }

  // 强制垃圾回收（如果支持）
  forceGarbageCollection() {
    console.log('尝试强制垃圾回收...');
    // 在实际应用中，这里可以：
    // 1. 触发垃圾回收（如果平台支持）
    // 2. 执行内存整理操作
  }

  // 获取当前性能状态
  getCurrentPerformanceStatus() {
    return {
      isMonitoring: this.isMonitoring,
      fps: this.fps,
      memoryUsage: this.memoryUsage,
      memoryThreshold: MEMORY_THRESHOLD,
      fpsThreshold: FPS_THRESHOLD,
      devicePerformanceLevel: this.devicePerformanceLevel,
      adaptiveSettings: this.adaptiveSettings,
    };
  }

  // 获取性能历史数据
  getPerformanceHistory() {
    return this.performanceData;
  }

  // 清理性能数据
  async clearPerformanceData() {
    try {
      this.performanceData = [];
      await AsyncStorage.removeItem(PERFORMANCE_STORAGE_KEY);
      console.log('性能数据已清理');
    } catch (error) {
      console.error('清理性能数据失败:', error);
    }
  }

  // 清理资源
  async cleanup() {
    try {
      this.stopMonitoring();
      console.log('性能监控资源已清理');
    } catch (error) {
      console.error('清理性能监控资源失败:', error);
    }
  }
}

// 导出单例
export const performanceMonitor = new PerformanceMonitor();

import { Platform, Dimensions, Animated, PanResponder } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { loversMessageService } from './index';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export class FloatingBallService {
  constructor() {
    this.isInitialized = false;
    this.isEnabled = false;
    this.isVisible = false;
    this.position = { x: screenWidth - 60, y: screenHeight / 2 - 30 };
    this.animatedValue = {
      x: new Animated.Value(this.position.x),
      y: new Animated.Value(this.position.y),
    };
    this.panResponder = null;
    this.bubbles = [];
    this.settings = {
      enabled: false,
      visible: true,
      size: 60,
      opacity: 0.9,
      zIndex: 9999,
      dragEnabled: true,
      autoHide: false,
      hideTimeout: 5000,
      bubbleEnabled: true,
      bubbleDuration: 3000,
      bubbleMaxCount: 5,
      voiceEnabled: true,
      animationEnabled: true,
      // 新增视觉效果设置
      shadowEnabled: true,
      glowEnabled: true,
      pulseEnabled: true,
      pulseDuration: 2000,
      // 气泡容器设置
      bubbleContainerEnabled: false,
      bubbleContainerSize: 200,
      bubbleContainerOpacity: 0.95,
    };
    this.performanceStats = {
      drags: 0,
      taps: 0,
      bubblesCreated: 0,
      errors: 0,
    };
    this.hideTimer = null;
    this.pulseAnimation = null;
    // 气泡容器相关
    this.bubbleContainer = null;
    this.modelPath = null;
    this.modelSize = 0.5;
  }

  async initialize() {
    try {
      console.log('初始化悬浮球服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 初始化位置
      this.animatedValue.x.setValue(this.position.x);
      this.animatedValue.y.setValue(this.position.y);
      
      // 初始化手势响应器
      this.initializePanResponder();
      
      // 启动脉冲动画
      if (this.settings.pulseEnabled) {
        this.startPulseAnimation();
      }
      
      this.isInitialized = true;
      console.log('悬浮球服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '悬浮球服务初始化完成',
        source: 'FloatingBallService',
      }));
      
      return true;
    } catch (error) {
      console.error('悬浮球服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `悬浮球服务初始化失败: ${error.message}`,
        source: 'FloatingBallService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('floatingBallSettings');
      
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      
      const positionJson = await AsyncStorage.getItem('floatingBallPosition');
      
      if (positionJson) {
        this.position = { ...this.position, ...JSON.parse(positionJson) };
      }
      
      this.isEnabled = this.settings.enabled;
      this.isVisible = this.settings.visible;
      
      return this.settings;
    } catch (error) {
      console.error('加载悬浮球设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings() {
    try {
      await AsyncStorage.setItem('floatingBallSettings', JSON.stringify(this.settings));
      await AsyncStorage.setItem('floatingBallPosition', JSON.stringify(this.position));
      
      console.log('悬浮球设置保存成功');
    } catch (error) {
      console.error('保存悬浮球设置失败:', error);
    }
  }

  initializePanResponder() {
    this.panResponder = PanResponder.create({
      onStartShouldSetPanResponder: () => this.settings.dragEnabled,
      onMoveShouldSetPanResponder: () => this.settings.dragEnabled,
      onPanResponderGrant: () => {
        // 暂停脉冲动画
        if (this.pulseAnimation) {
          this.pulseAnimation.stop();
        }
      },
      onPanResponderMove: (e, gestureState) => {
        // 直接更新位置，不使用Animated.event以提高性能
        const newX = this.position.x + gestureState.dx;
        const newY = this.position.y + gestureState.dy;
        
        // 更新动画值
        this.animatedValue.x.setValue(newX);
        this.animatedValue.y.setValue(newY);
      },
      onPanResponderRelease: (e, gestureState) => {
        // 计算新位置，确保悬浮球不会超出屏幕
        const newX = Math.max(0, Math.min(screenWidth - this.settings.size, this.position.x + gestureState.dx));
        const newY = Math.max(0, Math.min(screenHeight - this.settings.size, this.position.y + gestureState.dy));
        
        // 动画到新位置
        Animated.parallel([
          Animated.spring(this.animatedValue.x, {
            toValue: newX,
            useNativeDriver: true,
            friction: 8,
            tension: 40,
          }),
          Animated.spring(this.animatedValue.y, {
            toValue: newY,
            useNativeDriver: true,
            friction: 8,
            tension: 40,
          }),
        ]).start();
        
        // 更新位置
        this.position = { x: newX, y: newY };
        this.saveSettings();
        
        // 更新性能统计
        this.performanceStats.drags++;
        
        // 重新启动脉冲动画
        if (this.settings.pulseEnabled) {
          this.startPulseAnimation();
        }
        
        console.log('悬浮球拖动到:', this.position);
      },
    });
  }

  // 启动脉冲动画
  startPulseAnimation() {
    if (!this.settings.pulseEnabled) return;
    
    // 创建脉冲动画值
    const pulseValue = new Animated.Value(1);
    
    this.pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1.1,
          duration: this.settings.pulseDuration / 2,
          useNativeDriver: true,
        }),
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: this.settings.pulseDuration / 2,
          useNativeDriver: true,
        }),
      ])
    );
    
    this.pulseAnimation.start();
    return pulseValue;
  }

  // 启用悬浮球
  async enable() {
    try {
      this.isEnabled = true;
      this.isVisible = true;
      this.settings.enabled = true;
      this.settings.visible = true;
      
      await this.saveSettings();
      
      console.log('悬浮球已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '悬浮球已启用',
        source: 'FloatingBallService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用悬浮球失败:', error);
      return false;
    }
  }

  // 禁用悬浮球
  async disable() {
    try {
      this.isEnabled = false;
      this.isVisible = false;
      this.settings.enabled = false;
      this.settings.visible = false;
      
      // 清除所有气泡
      this.clearBubbles();
      
      // 清除隐藏定时器
      if (this.hideTimer) {
        clearTimeout(this.hideTimer);
        this.hideTimer = null;
      }
      
      await this.saveSettings();
      
      console.log('悬浮球已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '悬浮球已禁用',
        source: 'FloatingBallService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用悬浮球失败:', error);
      return false;
    }
  }

  // 显示悬浮球
  async show() {
    try {
      this.isVisible = true;
      this.settings.visible = true;
      
      await this.saveSettings();
      
      console.log('悬浮球已显示');
      
      return true;
    } catch (error) {
      console.error('显示悬浮球失败:', error);
      return false;
    }
  }

  // 隐藏悬浮球
  async hide() {
    try {
      this.isVisible = false;
      this.settings.visible = false;
      
      // 清除所有气泡
      this.clearBubbles();
      
      await this.saveSettings();
      
      console.log('悬浮球已隐藏');
      
      return true;
    } catch (error) {
      console.error('隐藏悬浮球失败:', error);
      return false;
    }
  }

  // 创建消息气泡
  async createBubble(message, options = {}) {
    try {
      if (!this.settings.bubbleEnabled || !this.isVisible) {
        return null;
      }
      
      // 限制气泡数量
      if (this.bubbles.length >= this.settings.bubbleMaxCount) {
        this.bubbles.shift();
      }
      
      const bubble = {
        id: Date.now().toString(),
        text: message,
        timestamp: new Date().toISOString(),
        position: { ...this.position },
        animatedValue: new Animated.ValueXY({
          x: this.position.x + this.settings.size / 2,
          y: this.position.y - 30,
        }),
        opacity: new Animated.Value(0),
        duration: options.duration || this.settings.bubbleDuration,
        ...options,
      };
      
      this.bubbles.push(bubble);
      
      // 动画显示气泡
      this.animateBubble(bubble);
      
      // 更新性能统计
      this.performanceStats.bubblesCreated++;
      
      console.log('创建消息气泡:', message);
      
      return bubble;
    } catch (error) {
      console.error('创建消息气泡失败:', error);
      return null;
    }
  }

  // 动画显示气泡
  animateBubble(bubble) {
    // 淡入动画
    Animated.sequence([
      Animated.timing(bubble.opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // 上移动画
      Animated.timing(bubble.animatedValue, {
        toValue: {
          x: bubble.position.x + this.settings.size / 2,
          y: bubble.position.y - 100,
        },
        duration: bubble.duration - 600,
        useNativeDriver: false,
      }),
      // 淡出动画
      Animated.timing(bubble.opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 动画结束后移除气泡
      this.removeBubble(bubble.id);
    });
  }

  // 移除气泡
  removeBubble(bubbleId) {
    this.bubbles = this.bubbles.filter(bubble => bubble.id !== bubbleId);
  }

  // 清除所有气泡
  clearBubbles() {
    this.bubbles.forEach(bubble => {
      if (bubble.animatedValue) {
        bubble.animatedValue.stopAnimation();
      }
      if (bubble.opacity) {
        bubble.opacity.stopAnimation();
      }
    });
    this.bubbles = [];
  }

  // 处理模拟恋人消息
  async handleLoversMessage(message) {
    try {
      if (!this.isEnabled || !this.settings.bubbleEnabled) {
        return;
      }
      
      // 创建消息气泡
      await this.createBubble(message);
      
      console.log('处理模拟恋人消息:', message);
    } catch (error) {
      console.error('处理模拟恋人消息失败:', error);
    }
  }

  // 处理卸载应用动画
  async handleUninstallAnimation(appName) {
    try {
      console.log('处理卸载应用动画:', appName);
      
      // 生成随机文字
      const randomTexts = [
        '好饱呀，我还要吃，我还饿～',
        '嗯，这个味道不错，再来一个！',
        ' yummy yummy，真好吃～',
        '我还能吃更多，再来点！',
        '这个应用的味道真特别～',
      ];
      
      const randomText = randomTexts[Math.floor(Math.random() * randomTexts.length)];
      
      // 创建气泡
      await this.createBubble(randomText, {
        duration: 5000,
        type: 'uninstall',
      });
      
      // 如果启用了语音，播放文字
      if (this.settings.voiceEnabled) {
        // 这里应该使用语音合成服务播放文字
        console.log('播放语音:', randomText);
      }
      
      console.log('卸载应用动画处理完成');
      
      return randomText;
    } catch (error) {
      console.error('处理卸载应用动画失败:', error);
      return null;
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      this.settings = { ...this.settings, ...newSettings };
      
      // 更新状态
      if ('enabled' in newSettings) {
        this.isEnabled = newSettings.enabled;
      }
      if ('visible' in newSettings) {
        this.isVisible = newSettings.visible;
      }
      
      await this.saveSettings();
      
      console.log('悬浮球设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '悬浮球设置已更新',
        source: 'FloatingBallService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新悬浮球设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 获取悬浮球位置
  getPosition() {
    return this.position;
  }

  // 设置悬浮球位置
  async setPosition(position) {
    try {
      const newPosition = {
        x: Math.max(0, Math.min(screenWidth - this.settings.size, position.x)),
        y: Math.max(0, Math.min(screenHeight - this.settings.size, position.y)),
      };
      
      // 动画到新位置
      Animated.parallel([
        Animated.spring(this.animatedValue.x, {
          toValue: newPosition.x,
          useNativeDriver: true,
          friction: 8,
          tension: 40,
        }),
        Animated.spring(this.animatedValue.y, {
          toValue: newPosition.y,
          useNativeDriver: true,
          friction: 8,
          tension: 40,
        }),
      ]).start();
      
      this.position = newPosition;
      await this.saveSettings();
      
      console.log('悬浮球位置已设置:', this.position);
      
      return true;
    } catch (error) {
      console.error('设置悬浮球位置失败:', error);
      return false;
    }
  }

  // 获取手势响应器
  getPanResponder() {
    return this.panResponder;
  }

  // 获取动画值
  getAnimatedValue() {
    return this.animatedValue;
  }

  // 获取脉冲动画值
  getPulseAnimationValue() {
    return this.startPulseAnimation();
  }

  // 获取气泡列表
  getBubbles() {
    return this.bubbles;
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isEnabled: this.isEnabled,
        isVisible: this.isVisible,
        position: this.position,
        bubblesCount: this.bubbles.length,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isEnabled: false,
        isVisible: false,
        position: this.position,
        bubblesCount: 0,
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
      drags: 0,
      taps: 0,
      bubblesCreated: 0,
      errors: 0,
    };
  }

  // 启用气泡容器
  async enableBubbleContainer() {
    try {
      this.settings.bubbleContainerEnabled = true;
      await this.saveSettings();
      
      console.log('气泡容器已启用');
      return true;
    } catch (error) {
      console.error('启用气泡容器失败:', error);
      return false;
    }
  }

  // 禁用气泡容器
  async disableBubbleContainer() {
    try {
      this.settings.bubbleContainerEnabled = false;
      await this.saveSettings();
      
      console.log('气泡容器已禁用');
      return true;
    } catch (error) {
      console.error('禁用气泡容器失败:', error);
      return false;
    }
  }

  // 设置气泡容器大小
  async setBubbleContainerSize(size) {
    try {
      this.settings.bubbleContainerSize = Math.max(100, Math.min(400, size));
      await this.saveSettings();
      
      console.log('气泡容器大小已设置:', this.settings.bubbleContainerSize);
      return true;
    } catch (error) {
      console.error('设置气泡容器大小失败:', error);
      return false;
    }
  }

  // 设置模型路径
  async setModelPath(path) {
    try {
      this.modelPath = path;
      await this.saveSettings();
      
      console.log('模型路径已设置:', this.modelPath);
      return true;
    } catch (error) {
      console.error('设置模型路径失败:', error);
      return false;
    }
  }

  // 设置模型大小
  async setModelSize(size) {
    try {
      this.modelSize = Math.max(0.1, Math.min(2, size));
      await this.saveSettings();
      
      console.log('模型大小已设置:', this.modelSize);
      return true;
    } catch (error) {
      console.error('设置模型大小失败:', error);
      return false;
    }
  }

  // 获取气泡容器设置
  getBubbleContainerSettings() {
    return {
      enabled: this.settings.bubbleContainerEnabled,
      size: this.settings.bubbleContainerSize,
      opacity: this.settings.bubbleContainerOpacity,
      modelPath: this.modelPath,
      modelSize: this.modelSize,
    };
  }

  // 清理资源
  async cleanup() {
    try {
      // 禁用悬浮球
      await this.disable();
      
      // 清除气泡
      this.clearBubbles();
      
      // 清除隐藏定时器
      if (this.hideTimer) {
        clearTimeout(this.hideTimer);
        this.hideTimer = null;
      }
      
      // 停止动画
      if (this.animatedValue) {
        this.animatedValue.x.stopAnimation();
        this.animatedValue.y.stopAnimation();
      }
      
      // 停止脉冲动画
      if (this.pulseAnimation) {
        this.pulseAnimation.stop();
        this.pulseAnimation = null;
      }
      
      console.log('悬浮球服务资源已清理');
    } catch (error) {
      console.error('清理悬浮球服务资源失败:', error);
    }
  }
}

// 导出单例
export const floatingBallService = new FloatingBallService();
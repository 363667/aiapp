// 服务初始化和管理
import { DatabaseService } from './DatabaseService';
import { PermissionService } from './PermissionService';
import { NetworkService } from './NetworkService';
import { PerformanceMonitor } from './PerformanceMonitor';
import { ModelService } from './ModelService';
import { FileService } from './FileService';
import { ScreenReaderService } from './ScreenReaderService';
import { SmartAssistantService } from './SmartAssistantService';
import { PluginService } from './PluginService';
import { OfflineService } from './OfflineService';
import { HumanizedAssistantService } from './HumanizedAssistantService';
import DoudouService from './DoudouService';
import LoversMessageService from './LoversMessageService';
import { EnhancedAccessibilityService } from './EnhancedAccessibilityService';
import { DevInputService } from './DevInputService';
import { TestService } from './TestService';
import { LocalLogicService } from './LocalLogicService';
import { VoiceWakeService } from './VoiceWakeService';
import { FloatingBallService } from './FloatingBallService';
import { LearningModeService } from './LearningModeService';
import { FileManagerService } from './FileManagerService';
import { AppManagerService } from './AppManagerService';
import { MusicPlayerService } from './MusicPlayerService';
import { SuperHumanLearningService } from './SuperHumanLearningService';
import { GGUFModelService } from './GGUFModelService';
import { DollAnimationService } from './DollAnimationService';

// 事件总线类
class EventBus {
  constructor() {
    this.events = {};
  }

  // 订阅事件
  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  // 发布事件
  emit(event, data) {
    if (this.events[event]) {
      this.events[event].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`事件处理失败 [${event}]:`, error);
        }
      });
    }
  }

  // 取消订阅
  off(event, callback) {
    if (this.events[event]) {
      this.events[event] = this.events[event].filter(cb => cb !== callback);
    }
  }

  // 清空事件
  clear(event) {
    if (event) {
      delete this.events[event];
    } else {
      this.events = {};
    }
  }
}

// 服务注册表类
class ServiceRegistry {
  constructor() {
    this.services = {};
  }

  // 注册服务
  register(name, service) {
    this.services[name] = service;
  }

  // 获取服务
  get(name) {
    return this.services[name];
  }

  // 检查服务是否存在
  has(name) {
    return !!this.services[name];
  }

  // 获取所有服务
  getAll() {
    return this.services;
  }

  // 注销服务
  unregister(name) {
    delete this.services[name];
  }

  // 清空注册表
  clear() {
    this.services = {};
  }
}

// 创建事件总线和服务注册表实例
export const eventBus = new EventBus();
export const serviceRegistry = new ServiceRegistry();

// 核心服务实例（应用启动时初始化）
export const databaseService = new DatabaseService();
export const permissionService = new PermissionService();
export const networkService = new NetworkService();
export const performanceMonitor = new PerformanceMonitor();
export const fileService = new FileService();
export const localLogicService = new LocalLogicService();
export const doudouService = new DoudouService();
export const loversMessageService = LoversMessageService;

// 注册核心服务
serviceRegistry.register('database', databaseService);
serviceRegistry.register('permission', permissionService);
serviceRegistry.register('network', networkService);
serviceRegistry.register('performance', performanceMonitor);
serviceRegistry.register('file', fileService);
serviceRegistry.register('localLogic', localLogicService);
serviceRegistry.register('doudou', doudouService);
serviceRegistry.register('loversMessage', loversMessageService);
serviceRegistry.register('eventBus', eventBus);

// 懒加载服务工厂
const createLazyService = (serviceName, serviceFactory) => {
  let instance = null;
  let ServiceClass = null;
  return new Proxy({}, {
    get: function(target, property) {
      if (!ServiceClass) {
        ServiceClass = serviceFactory();
      }
      if (!instance) {
        instance = new ServiceClass();
        // 注册服务到服务注册表
        serviceRegistry.register(serviceName, instance);
        // 首次访问时初始化服务
        if (!instance.isInitialized) {
          instance.initialize().catch(err => {
            console.error(`服务初始化失败 [${serviceName}]:`, err);
          });
        }
      }
      return instance[property];
    }
  });
};

// 懒加载服务
export const voiceService = createLazyService('voice', () => {
  const { VoiceService } = require('./VoiceService');
  return VoiceService;
});

export const deviceService = createLazyService('device', () => {
  const { DeviceService } = require('./DeviceService');
  return DeviceService;
});

export const personalizationService = createLazyService('personalization', () => {
  const { PersonalizationService } = require('./PersonalizationService');
  return PersonalizationService;
});

export const gameService = createLazyService('game', () => {
  const { GameService } = require('./GameService');
  return GameService;
});

export const humanLearningService = createLazyService('humanLearning', () => {
  const { HumanLearningService } = require('./HumanLearningService');
  return HumanLearningService;
});

export const syncService = createLazyService('sync', () => {
  const { SyncService } = require('./SyncService');
  return SyncService;
});

export const devService = createLazyService('dev', () => {
  const { DevService } = require('./DevService');
  return DevService;
});

export const translationService = createLazyService('translation', () => {
  const { TranslationService } = require('./TranslationService');
  return TranslationService;
});

export const accessibilityService = createLazyService('accessibility', () => {
  const { AccessibilityService } = require('./AccessibilityService');
  return AccessibilityService;
});

export const dollAnimationService = createLazyService('dollAnimation', () => {
  const { DollAnimationService } = require('./DollAnimationService');
  return DollAnimationService;
});

export const modelService = createLazyService('model', () => {
  const { ModelService } = require('./ModelService');
  return ModelService;
});

export const screenReaderService = createLazyService('screenReader', () => {
  const { ScreenReaderService } = require('./ScreenReaderService');
  return ScreenReaderService;
});

export const smartAssistantService = createLazyService('smartAssistant', () => {
  const { SmartAssistantService } = require('./SmartAssistantService');
  return SmartAssistantService;
});

export const pluginService = createLazyService('plugin', () => {
  const { PluginService } = require('./PluginService');
  return PluginService;
});

export const offlineService = createLazyService('offline', () => {
  const { OfflineService } = require('./OfflineService');
  return OfflineService;
});

export const humanizedAssistantService = createLazyService('humanizedAssistant', () => {
  const { HumanizedAssistantService } = require('./HumanizedAssistantService');
  return HumanizedAssistantService;
});

export const enhancedAccessibilityService = createLazyService('enhancedAccessibility', () => {
  const { EnhancedAccessibilityService } = require('./EnhancedAccessibilityService');
  return EnhancedAccessibilityService;
});

export const devInputService = createLazyService('devInput', () => {
  const { DevInputService } = require('./DevInputService');
  return DevInputService;
});

export const testService = createLazyService('test', () => {
  const { TestService } = require('./TestService');
  return TestService;
});

export const voiceWakeService = createLazyService('voiceWake', () => {
  const { VoiceWakeService } = require('./VoiceWakeService');
  return VoiceWakeService;
});

export const floatingBallService = createLazyService('floatingBall', () => {
  const { FloatingBallService } = require('./FloatingBallService');
  return FloatingBallService;
});

export const learningModeService = createLazyService('learningMode', () => {
  const { LearningModeService } = require('./LearningModeService');
  return LearningModeService;
});

export const fileManagerService = createLazyService('fileManager', () => {
  const { FileManagerService } = require('./FileManagerService');
  return FileManagerService;
});

export const appManagerService = createLazyService('appManager', () => {
  const { AppManagerService } = require('./AppManagerService');
  return AppManagerService;
});

export const musicPlayerService = createLazyService('musicPlayer', () => {
  const { MusicPlayerService } = require('./MusicPlayerService');
  return MusicPlayerService;
});

export const superHumanLearningService = createLazyService('superHumanLearning', () => {
  const { SuperHumanLearningService } = require('./SuperHumanLearningService');
  return SuperHumanLearningService;
});

export const ggufModelService = createLazyService('ggufModel', () => {
  const { GGUFModelService } = require('./GGUFModelService');
  return GGUFModelService;
});

// 初始化核心服务（应用启动时必须初始化的服务）
export async function initializeCoreServices() {
  try {
    console.log('开始初始化核心服务...');
    
    // 初始化数据库服务
    await databaseService.initialize();
    console.log('数据库服务初始化完成');
    
    // 初始化权限服务
    await permissionService.initialize();
    console.log('权限服务初始化完成');
    
    // 初始化网络服务
    await networkService.initialize();
    console.log('网络服务初始化完成');
    
    // 初始化性能监控服务
    await performanceMonitor.initialize();
    console.log('性能监控服务初始化完成');
    
    // 初始化文件服务
    await fileService.initialize();
    console.log('文件服务初始化完成');
    
    // 初始化本地逻辑服务
    await localLogicService.initialize();
    console.log('本地逻辑服务初始化完成');
    
    // 初始化豆包服务
    await doudouService.initialize();
    console.log('豆包服务初始化完成');
    
    // 初始化模拟恋人消息服务
    await loversMessageService.initialize();
    console.log('模拟恋人消息服务初始化完成');
    
    // 注册核心服务初始化完成事件
    eventBus.emit('coreServicesInitialized', {
      services: Object.keys(serviceRegistry.getAll()),
      timestamp: new Date().toISOString()
    });

    console.log('核心服务初始化完成');
    return true;
  } catch (error) {
    console.error('核心服务初始化失败:', error);
    eventBus.emit('coreServicesInitializationFailed', {
      error: error.message,
      timestamp: new Date().toISOString()
    });
    return false;
  }
}

// 初始化所有服务（可选，用于需要提前初始化所有服务的场景）
export async function initializeServices() {
  try {
    console.log('开始初始化所有服务...');
    
    // 首先初始化核心服务
    await initializeCoreServices();
    
    // 初始化其他服务
    const { VoiceService } = require('./VoiceService');
    const { DeviceService } = require('./DeviceService');
    const { PersonalizationService } = require('./PersonalizationService');
    const { GameService } = require('./GameService');
    const { HumanLearningService } = require('./HumanLearningService');
    const { SyncService } = require('./SyncService');
    const { DevService } = require('./DevService');
    
    // 初始化新服务
    const { educationAssistantService } = require('./EducationAssistantService');
    const { workAssistantService } = require('./WorkAssistantService');
    const { advancedVoiceService } = require('./AdvancedVoiceService');
    const { smartQAService } = require('./SmartQAService');
    const { emotionalSupportService } = require('./EmotionalSupportService');
    const { privacyProtectionService } = require('./PrivacyProtectionService');
    
    const voiceServiceInstance = new VoiceService();
    const deviceServiceInstance = new DeviceService();
    const personalizationServiceInstance = new PersonalizationService();
    const gameServiceInstance = new GameService();
    const humanLearningServiceInstance = new HumanLearningService();
    const syncServiceInstance = new SyncService();
    const devServiceInstance = new DevService();
    
    await Promise.all([
      voiceServiceInstance.initialize(),
      deviceServiceInstance.initialize(),
      personalizationServiceInstance.initialize(),
      gameServiceInstance.initialize(),
      humanLearningServiceInstance.initialize(),
      syncServiceInstance.initialize(),
      devServiceInstance.initialize(),
      educationAssistantService.initialize(),
      workAssistantService.initialize(),
      advancedVoiceService.initialize(),
      smartQAService.initialize(),
      emotionalSupportService.initialize(),
      privacyProtectionService.initialize()
    ]);
    
    console.log('所有服务初始化完成');
    return true;
  } catch (error) {
    console.error('服务初始化失败:', error);
    return false;
  }
}

// 获取服务状态
export function getServicesStatus() {
  return {
    voice: voiceService.isInitialized || false,
    device: deviceService.isInitialized || false,
    personalization: personalizationService.isInitialized || false,
    game: gameService.isInitialized || false,
    humanLearning: humanLearningService.isInitialized || false,
    sync: syncService.isInitialized || false,
    dev: devService.isInitialized || false,
    permission: permissionService.isInitialized,
    database: databaseService.isInitialized,
    network: networkService.isInitialized,
    performance: performanceMonitor.isInitialized,
    model: modelService.isInitialized,
    file: fileService.isInitialized,
    screenReader: screenReaderService.isInitialized,
    smartAssistant: smartAssistantService.isInitialized || false,
    // 新服务状态
    educationAssistant: require('./EducationAssistantService').educationAssistantService.isInitialized || false,
    workAssistant: require('./WorkAssistantService').workAssistantService.isInitialized || false,
    advancedVoice: require('./AdvancedVoiceService').advancedVoiceService.isInitialized || false,
    smartQA: require('./SmartQAService').smartQAService.isInitialized || false,
    emotionalSupport: require('./EmotionalSupportService').emotionalSupportService.isInitialized || false,
    privacyProtection: require('./PrivacyProtectionService').privacyProtectionService.isInitialized || false,
    plugin: pluginService.isInitialized || false,
    offline: offlineService.isInitialized || false,
    humanizedAssistant: humanizedAssistantService.isInitialized || false,
  };
}
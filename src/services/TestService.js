import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { loversMessageService, enhancedAccessibilityService, devInputService, doudouService } from './index';

export class TestService {
  constructor() {
    this.isInitialized = false;
    this.isTesting = false;
    this.currentTest = null;
    this.testResults = [];
    this.settings = {
      autoTestEnabled: true,
      testInterval: 60 * 1000, // 默认60秒
      maxTestDuration: 300 * 1000, // 默认5分钟
      testLoversMessage: true,
      testAccessibility: true,
      testDevInput: true,
      testDoudouService: true,
      autoFixErrors: true,
      saveTestResults: true,
    };
    this.performanceStats = {
      testsRun: 0,
      testsPassed: 0,
      testsFailed: 0,
      testDuration: 0,
      errorCount: 0,
    };
    this.testTimer = null;
  }

  async initialize() {
    try {
      console.log('初始化测试服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载测试结果
      await this.loadTestResults();
      
      this.isInitialized = true;
      console.log('测试服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '测试服务初始化完成',
        source: 'TestService',
      }));
      
      return true;
    } catch (error) {
      console.error('测试服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `测试服务初始化失败: ${error.message}`,
        source: 'TestService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('testSettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载测试设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('testSettings', JSON.stringify(this.settings));
      
      console.log('测试设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存测试设置失败:', error);
      return false;
    }
  }

  async loadTestResults() {
    try {
      const resultsJson = await AsyncStorage.getItem('testResults');
      
      if (resultsJson) {
        this.testResults = JSON.parse(resultsJson);
      }
      
      console.log(`加载了 ${this.testResults.length} 条测试结果`);
    } catch (error) {
      console.error('加载测试结果失败:', error);
      this.testResults = [];
    }
  }

  async saveTestResults() {
    try {
      // 限制测试结果的数量
      if (this.testResults.length > 100) {
        this.testResults = this.testResults.slice(-100);
      }
      
      await AsyncStorage.setItem('testResults', JSON.stringify(this.testResults));
      
      console.log(`保存了 ${this.testResults.length} 条测试结果`);
    } catch (error) {
      console.error('保存测试结果失败:', error);
    }
  }

  // 开始自动测试
  async startAutoTest() {
    try {
      if (!this.settings.autoTestEnabled) {
        Alert.alert('错误', '自动测试功能未启用');
        return false;
      }
      
      if (this.isTesting) {
        console.warn('已经在测试中');
        return false;
      }
      
      this.isTesting = true;
      this.currentTest = {
        id: Date.now().toString(),
        startTime: new Date().toISOString(),
        tests: [],
        status: 'running',
      };
      
      console.log('开始自动测试');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '开始自动测试',
        source: 'TestService',
      }));
      
      // 执行测试
      await this.runAllTests();
      
      // 结束测试
      this.currentTest.endTime = new Date().toISOString();
      this.currentTest.status = 'completed';
      
      // 计算测试结果
      const passedTests = this.currentTest.tests.filter(test => test.passed).length;
      const failedTests = this.currentTest.tests.filter(test => !test.passed).length;
      
      this.currentTest.summary = {
        passed: passedTests,
        failed: failedTests,
        total: this.currentTest.tests.length,
        successRate: this.currentTest.tests.length > 0 ? (passedTests / this.currentTest.tests.length * 100).toFixed(2) : 0,
      };
      
      // 保存测试结果
      this.testResults.push(this.currentTest);
      await this.saveTestResults();
      
      // 更新性能统计
      this.performanceStats.testsRun++;
      this.performanceStats.testsPassed += passedTests;
      this.performanceStats.testsFailed += failedTests;
      this.performanceStats.testDuration += (new Date(this.currentTest.endTime) - new Date(this.currentTest.startTime));
      
      console.log('自动测试完成', this.currentTest.summary);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `自动测试完成，通过: ${passedTests}, 失败: ${failedTests}, 成功率: ${this.currentTest.summary.successRate}%`,
        source: 'TestService',
      }));
      
      // 显示测试结果
      Alert.alert(
        '测试完成',
        `测试结果: \n通过: ${passedTests} \n失败: ${failedTests} \n成功率: ${this.currentTest.summary.successRate}%`,
        [{ text: '确定' }]
      );
      
      this.isTesting = false;
      this.currentTest = null;
      
      return this.currentTest;
    } catch (error) {
      console.error('自动测试失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `自动测试失败: ${error.message}`,
        source: 'TestService',
      }));
      
      this.isTesting = false;
      this.currentTest = null;
      
      return null;
    }
  }

  // 运行所有测试
  async runAllTests() {
    try {
      const tests = [];
      
      // 测试模拟恋人消息服务
      if (this.settings.testLoversMessage) {
        const loversMessageTest = await this.testLoversMessageService();
        tests.push(loversMessageTest);
      }
      
      // 测试增强无障碍服务
      if (this.settings.testAccessibility) {
        const accessibilityTest = await this.testEnhancedAccessibilityService();
        tests.push(accessibilityTest);
      }
      
      // 测试开发者输入服务
      if (this.settings.testDevInput) {
        const devInputTest = await this.testDevInputService();
        tests.push(devInputTest);
      }
      
      // 测试豆包服务
      if (this.settings.testDoudouService) {
        const doudouTest = await this.testDoudouService();
        tests.push(doudouTest);
      }
      
      this.currentTest.tests = tests;
      
      return tests;
    } catch (error) {
      console.error('运行所有测试失败:', error);
      return [];
    }
  }

  // 测试模拟恋人消息服务
  async testLoversMessageService() {
    try {
      console.log('开始测试模拟恋人消息服务');
      
      const testStartTime = Date.now();
      
      // 测试初始化
      const initResult = await loversMessageService.initialize();
      if (!initResult) {
        throw new Error('初始化失败');
      }
      
      // 测试随机消息生成
      const message = loversMessageService.generateRandomMessage();
      if (!message || message.trim() === '') {
        throw new Error('随机消息生成失败');
      }
      
      // 测试消息发送
      const sendResult = await loversMessageService.sendManualMessage('测试消息');
      if (!sendResult) {
        throw new Error('消息发送失败');
      }
      
      // 测试服务状态
      const status = loversMessageService.getStatus();
      if (!status) {
        throw new Error('获取服务状态失败');
      }
      
      const testDuration = Date.now() - testStartTime;
      
      console.log('模拟恋人消息服务测试通过，耗时:', testDuration, 'ms');
      
      return {
        id: Date.now().toString(),
        name: '模拟恋人消息服务测试',
        passed: true,
        duration: testDuration,
        details: {
          messageGenerated: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
          messageSent: sendResult.text,
          serviceStatus: status,
        },
      };
    } catch (error) {
      console.error('模拟恋人消息服务测试失败:', error);
      
      // 自动修复错误
      if (this.settings.autoFixErrors) {
        await this.autoFixLoversMessageServiceError(error);
      }
      
      return {
        id: Date.now().toString(),
        name: '模拟恋人消息服务测试',
        passed: false,
        error: error.message,
        details: {
          error: error.message,
          stack: error.stack,
        },
      };
    }
  }

  // 测试增强无障碍服务
  async testEnhancedAccessibilityService() {
    try {
      console.log('开始测试增强无障碍服务');
      
      const testStartTime = Date.now();
      
      // 测试初始化
      const initResult = await enhancedAccessibilityService.initialize();
      if (!initResult) {
        throw new Error('初始化失败');
      }
      
      // 测试设置更新
      const updateResult = await enhancedAccessibilityService.updateSettings({ voiceControl: true });
      if (!updateResult) {
        throw new Error('设置更新失败');
      }
      
      // 测试服务状态
      const status = await enhancedAccessibilityService.checkServiceStatus();
      if (!status) {
        throw new Error('获取服务状态失败');
      }
      
      const testDuration = Date.now() - testStartTime;
      
      console.log('增强无障碍服务测试通过，耗时:', testDuration, 'ms');
      
      return {
        id: Date.now().toString(),
        name: '增强无障碍服务测试',
        passed: true,
        duration: testDuration,
        details: {
          serviceStatus: status,
        },
      };
    } catch (error) {
      console.error('增强无障碍服务测试失败:', error);
      
      // 自动修复错误
      if (this.settings.autoFixErrors) {
        await this.autoFixAccessibilityServiceError(error);
      }
      
      return {
        id: Date.now().toString(),
        name: '增强无障碍服务测试',
        passed: false,
        error: error.message,
        details: {
          error: error.message,
          stack: error.stack,
        },
      };
    }
  }

  // 测试开发者输入服务
  async testDevInputService() {
    try {
      console.log('开始测试开发者输入服务');
      
      const testStartTime = Date.now();
      
      // 测试初始化
      const initResult = await devInputService.initialize();
      if (!initResult) {
        throw new Error('初始化失败');
      }
      
      // 测试文字输入处理
      const textInputResult = await devInputService.processTextInput('测试文字输入');
      if (!textInputResult || !textInputResult.success) {
        throw new Error('文字输入处理失败');
      }
      
      // 测试想法编译
      const compileResult = await devInputService.compileIdea('实现一个React Native组件');
      if (!compileResult || !compileResult.success) {
        throw new Error('想法编译失败');
      }
      
      // 测试服务状态
      const status = await devInputService.checkServiceStatus();
      if (!status) {
        throw new Error('获取服务状态失败');
      }
      
      const testDuration = Date.now() - testStartTime;
      
      console.log('开发者输入服务测试通过，耗时:', testDuration, 'ms');
      
      return {
        id: Date.now().toString(),
        name: '开发者输入服务测试',
        passed: true,
        duration: testDuration,
        details: {
          textInput: textInputResult.text,
          compileResult: compileResult.compiledText.substring(0, 50) + (compileResult.compiledText.length > 50 ? '...' : ''),
          serviceStatus: status,
        },
      };
    } catch (error) {
      console.error('开发者输入服务测试失败:', error);
      
      // 自动修复错误
      if (this.settings.autoFixErrors) {
        await this.autoFixDevInputServiceError(error);
      }
      
      return {
        id: Date.now().toString(),
        name: '开发者输入服务测试',
        passed: false,
        error: error.message,
        details: {
          error: error.message,
          stack: error.stack,
        },
      };
    }
  }

  // 测试豆包服务
  async testDoudouService() {
    try {
      console.log('开始测试豆包服务');
      
      const testStartTime = Date.now();
      
      // 测试初始化
      const initResult = await doudouService.initialize();
      if (!initResult) {
        throw new Error('初始化失败');
      }
      
      // 测试对话处理
      const chatResult = await doudouService.processMessage('你好');
      if (!chatResult || chatResult.trim() === '') {
        throw new Error('对话处理失败');
      }
      
      // 测试工具调用
      const toolResult = await doudouService.callTool('calculator', { expression: '1+1' });
      if (!toolResult) {
        throw new Error('工具调用失败');
      }
      
      const testDuration = Date.now() - testStartTime;
      
      console.log('豆包服务测试通过，耗时:', testDuration, 'ms');
      
      return {
        id: Date.now().toString(),
        name: '豆包服务测试',
        passed: true,
        duration: testDuration,
        details: {
          chatResponse: chatResult.substring(0, 50) + (chatResult.length > 50 ? '...' : ''),
          toolResponse: toolResult,
        },
      };
    } catch (error) {
      console.error('豆包服务测试失败:', error);
      
      // 自动修复错误
      if (this.settings.autoFixErrors) {
        await this.autoFixDoudouServiceError(error);
      }
      
      return {
        id: Date.now().toString(),
        name: '豆包服务测试',
        passed: false,
        error: error.message,
        details: {
          error: error.message,
          stack: error.stack,
        },
      };
    }
  }

  // 自动修复模拟恋人消息服务错误
  async autoFixLoversMessageServiceError(error) {
    try {
      console.log('自动修复模拟恋人消息服务错误:', error.message);
      
      // 尝试重新初始化
      await loversMessageService.initialize();
      
      // 清理历史记录
      await loversMessageService.clearMessageHistory();
      
      console.log('模拟恋人消息服务错误修复完成');
      
      return true;
    } catch (fixError) {
      console.error('自动修复模拟恋人消息服务错误失败:', fixError);
      return false;
    }
  }

  // 自动修复增强无障碍服务错误
  async autoFixAccessibilityServiceError(error) {
    try {
      console.log('自动修复增强无障碍服务错误:', error.message);
      
      // 尝试重新初始化
      await enhancedAccessibilityService.initialize();
      
      // 重置设置
      await enhancedAccessibilityService.updateSettings({
        enhancedMode: false,
        voiceControl: false,
        screenReader: false,
        loversMessage: false,
      });
      
      console.log('增强无障碍服务错误修复完成');
      
      return true;
    } catch (fixError) {
      console.error('自动修复增强无障碍服务错误失败:', fixError);
      return false;
    }
  }

  // 自动修复开发者输入服务错误
  async autoFixDevInputServiceError(error) {
    try {
      console.log('自动修复开发者输入服务错误:', error.message);
      
      // 尝试重新初始化
      await devInputService.initialize();
      
      // 清理历史记录
      await devInputService.clearHistory();
      
      console.log('开发者输入服务错误修复完成');
      
      return true;
    } catch (fixError) {
      console.error('自动修复开发者输入服务错误失败:', fixError);
      return false;
    }
  }

  // 自动修复豆包服务错误
  async autoFixDoudouServiceError(error) {
    try {
      console.log('自动修复豆包服务错误:', error.message);
      
      // 尝试重新初始化
      await doudouService.initialize();
      
      console.log('豆包服务错误修复完成');
      
      return true;
    } catch (fixError) {
      console.error('自动修复豆包服务错误失败:', fixError);
      return false;
    }
  }

  // 手动运行测试
  async runManualTest(testName) {
    try {
      console.log('开始手动测试:', testName);
      
      let testResult;
      
      switch (testName) {
        case 'loversMessage':
          testResult = await this.testLoversMessageService();
          break;
        case 'accessibility':
          testResult = await this.testEnhancedAccessibilityService();
          break;
        case 'devInput':
          testResult = await this.testDevInputService();
          break;
        case 'doudou':
          testResult = await this.testDoudouService();
          break;
        default:
          throw new Error('未知的测试名称');
      }
      
      // 保存测试结果
      this.testResults.push({
        id: Date.now().toString(),
        startTime: new Date().toISOString(),
        endTime: new Date().toISOString(),
        status: 'completed',
        tests: [testResult],
        summary: {
          passed: testResult.passed ? 1 : 0,
          failed: testResult.passed ? 0 : 1,
          total: 1,
          successRate: testResult.passed ? 100 : 0,
        },
      });
      
      await this.saveTestResults();
      
      // 更新性能统计
      this.performanceStats.testsRun++;
      if (testResult.passed) {
        this.performanceStats.testsPassed++;
      } else {
        this.performanceStats.testsFailed++;
      }
      
      console.log('手动测试完成:', testName, testResult.passed ? '通过' : '失败');
      
      return testResult;
    } catch (error) {
      console.error('手动测试失败:', error);
      
      return {
        id: Date.now().toString(),
        name: `${testName}测试`,
        passed: false,
        error: error.message,
      };
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      console.log('测试设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '测试设置已更新',
        source: 'TestService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新测试设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 获取测试结果
  getTestResults() {
    return this.testResults;
  }

  // 获取性能统计
  getPerformanceStats() {
    return this.performanceStats;
  }

  // 清空测试结果
  async clearTestResults() {
    try {
      this.testResults = [];
      await this.saveTestResults();
      
      console.log('测试结果已清空');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '测试结果已清空',
        source: 'TestService',
      }));
      
      return true;
    } catch (error) {
      console.error('清空测试结果失败:', error);
      return false;
    }
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isTesting: this.isTesting,
        currentTest: this.currentTest,
        testResultsCount: this.testResults.length,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isTesting: false,
        currentTest: null,
        testResultsCount: 0,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止测试
      if (this.isTesting) {
        this.isTesting = false;
        this.currentTest = null;
      }
      
      // 清除计时器
      if (this.testTimer) {
        clearInterval(this.testTimer);
        this.testTimer = null;
      }
      
      console.log('测试服务资源已清理');
    } catch (error) {
      console.error('清理测试服务资源失败:', error);
    }
  }
}

// 导出单例
export const testService = new TestService();
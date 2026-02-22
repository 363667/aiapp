import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  Modal,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';

import { devService, databaseService, ggufModelService } from '../services';
import {
  setIsEnabled,
  setIsAuthenticated,
  setPlugins,
  addPlugin,
  updatePlugin,
  removePlugin,
  setActivePlugins,
  activatePlugin,
  deactivatePlugin,
  setCodeModels,
  setCurrentCodeModel,
  setTestResults,
  updatePerformanceStats,
  addLog,
  clearLogs,
} from '../store/slices/devSlice';
import { updateIntimacyLevel } from '../store/slices/settingsSlice';

export default function DevModeScreen() {
  const dispatch = useDispatch();
  const [password, setPassword] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [codePrompt, setCodePrompt] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [pluginUrl, setPluginUrl] = useState('');
  const [isInstallingPlugin, setIsInstallingPlugin] = useState(false);
  const [selectedTab, setSelectedTab] = useState('dashboard');
  const [logs, setLogs] = useState([]);
  const [logLevel, setLogLevel] = useState('all');
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  
  // 新增状态变量
  const [isVoiceInputting, setIsVoiceInputting] = useState(false);
  const [dependencyAnalysis, setDependencyAnalysis] = useState(null);
  const [isAnalyzingDependencies, setIsAnalyzingDependencies] = useState(false);
  const [codeRunResult, setCodeRunResult] = useState(null);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [codeApplyResult, setCodeApplyResult] = useState(null);
  const [isApplyingCode, setIsApplyingCode] = useState(false);
  const [targetModule, setTargetModule] = useState('services/LocalLogicService');
  const [useLocalDependencies, setUseLocalDependencies] = useState(false);
  
  // 模型相关状态变量
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [isDownloadingModel, setIsDownloadingModel] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [modelPerformanceMetrics, setModelPerformanceMetrics] = useState(null);
  const [modelOptimizationSuggestions, setModelOptimizationSuggestions] = useState([]);
  const [modelParams, setModelParams] = useState({
    nThreads: 4,
    nCtx: 2048,
    nGpuLayers: 0,
    quantization: 'int8',
  });
  const [isUpdatingParams, setIsUpdatingParams] = useState(false);

  const dev = useSelector((state) => state.dev);
  const settings = useSelector((state) => state.settings);

  useEffect(() => {
    if (!dev.isEnabled || !dev.isAuthenticated) {
      setShowPasswordModal(true);
    } else {
      loadLogs();
    }
  }, [dev.isEnabled, dev.isAuthenticated]);

  const handleAuthenticate = async () => {
    try {
      const success = await devService.authenticate(password);
      if (success) {
        setShowPasswordModal(false);
        setPassword('');
        loadLogs();
        
        // 增加亲密度
        dispatch(updateIntimacyLevel(0.1));
        
        Alert.alert('成功', '开发者模式已启用。', [{ text: '确定' }]);
      } else {
        Alert.alert('错误', '密码错误，请重试。', [{ text: '确定' }]);
      }
    } catch (error) {
      console.error('认证失败:', error);
      Alert.alert('错误', '认证失败，请重试。', [{ text: '确定' }]);
    }
  };

  const handleDeauthenticate = () => {
    Alert.alert(
      '禁用开发者模式',
      '确定要禁用开发者模式吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              await devService.deauthenticate();
              Alert.alert('成功', '开发者模式已禁用。', [{ text: '确定' }]);
            } catch (error) {
              console.error('禁用开发者模式失败:', error);
              Alert.alert('错误', '禁用开发者模式失败，请重试。', [{ text: '确定' }]);
            }
          },
        },
      ]
    );
  };

  const handleGenerateCode = async () => {
    try {
      if (!codePrompt.trim()) {
        Alert.alert('错误', '请输入代码生成提示');
        return;
      }

      setIsGeneratingCode(true);
      
      let code;
      if (useLocalDependencies) {
        // 使用基于本地依赖的代码生成
        const result = await devService.generateCodeWithLocalDependencies(codePrompt);
        code = result.code;
      } else {
        // 使用普通代码生成
        code = await devService.generateCode(codePrompt);
      }
      
      setGeneratedCode(code);
      setIsGeneratingCode(false);
    } catch (error) {
      console.error('生成代码失败:', error);
      setIsGeneratingCode(false);
      Alert.alert('错误', '生成代码失败，请重试。', [{ text: '确定' }]);
    }
  };

  // 处理语音输入
  const handleVoiceInput = async () => {
    try {
      setIsVoiceInputting(true);
      const recognizedText = await devService.startVoiceInput();
      setCodePrompt(recognizedText);
      setIsVoiceInputting(false);
      Alert.alert('成功', '语音输入已转换为文本');
    } catch (error) {
      console.error('语音输入失败:', error);
      setIsVoiceInputting(false);
      Alert.alert('错误', '语音输入失败，请重试。', [{ text: '确定' }]);
    }
  };

  // 处理本地依赖分析
  const handleAnalyzeDependencies = async () => {
    try {
      setIsAnalyzingDependencies(true);
      const analysis = await devService.analyzeLocalDependencies();
      setDependencyAnalysis(analysis);
      setIsAnalyzingDependencies(false);
      Alert.alert('成功', '本地依赖分析完成');
    } catch (error) {
      console.error('依赖分析失败:', error);
      setIsAnalyzingDependencies(false);
      Alert.alert('错误', '依赖分析失败，请重试。', [{ text: '确定' }]);
    }
  };

  // 处理代码运行
  const handleRunCode = async () => {
    try {
      if (!generatedCode.trim()) {
        Alert.alert('错误', '请先生成代码');
        return;
      }

      setIsRunningCode(true);
      const result = await devService.runCodeInSimulator(generatedCode);
      setCodeRunResult(result);
      setIsRunningCode(false);
      Alert.alert('成功', '代码运行完成');
    } catch (error) {
      console.error('代码运行失败:', error);
      setIsRunningCode(false);
      Alert.alert('错误', '代码运行失败，请重试。', [{ text: '确定' }]);
    }
  };

  // 处理代码应用
  const handleApplyCode = async () => {
    try {
      if (!generatedCode.trim()) {
        Alert.alert('错误', '请先生成代码');
        return;
      }

      if (!targetModule.trim()) {
        Alert.alert('错误', '请指定目标模块');
        return;
      }

      setIsApplyingCode(true);
      const result = await devService.applyCodeToLocalLogic(generatedCode, targetModule);
      setCodeApplyResult(result);
      setIsApplyingCode(false);
      Alert.alert('成功', '代码已成功应用到本地逻辑');
    } catch (error) {
      console.error('代码应用失败:', error);
      setIsApplyingCode(false);
      Alert.alert('错误', '代码应用失败，请重试。', [{ text: '确定' }]);
    }
  };

  const handleInstallPlugin = async () => {
    try {
      if (!pluginUrl.trim()) {
        Alert.alert('错误', '请输入插件URL');
        return;
      }

      setIsInstallingPlugin(true);
      const pluginId = await devService.installPlugin(pluginUrl);
      setIsInstallingPlugin(false);
      
      if (pluginId) {
        setPluginUrl('');
        Alert.alert('成功', `插件 ${pluginId} 安装成功。`, [{ text: '确定' }]);
      }
    } catch (error) {
      console.error('安装插件失败:', error);
      setIsInstallingPlugin(false);
      Alert.alert('错误', '安装插件失败，请重试。', [{ text: '确定' }]);
    }
  };

  const handleUninstallPlugin = async (pluginId) => {
    Alert.alert(
      '卸载插件',
      '确定要卸载这个插件吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '卸载',
          style: 'destructive',
          onPress: async () => {
            try {
              await devService.uninstallPlugin(pluginId);
              Alert.alert('成功', '插件已卸载。', [{ text: '确定' }]);
            } catch (error) {
              console.error('卸载插件失败:', error);
              Alert.alert('错误', '卸载插件失败，请重试。', [{ text: '确定' }]);
            }
          },
        },
      ]
    );
  };

  const handleActivatePlugin = async (pluginId) => {
    try {
      await devService.activatePluginById(pluginId);
    } catch (error) {
      console.error('激活插件失败:', error);
      Alert.alert('错误', '激活插件失败，请重试。', [{ text: '确定' }]);
    }
  };

  const handleDeactivatePlugin = async (pluginId) => {
    try {
      await devService.deactivatePluginById(pluginId);
    } catch (error) {
      console.error('停用插件失败:', error);
      Alert.alert('错误', '停用插件失败，请重试。', [{ text: '确定' }]);
    }
  };

  const handleRunTests = async () => {
    try {
      const results = await devService.runAutomatedTests();
      Alert.alert(
        '测试完成',
        `${results.passed} 通过, ${results.failed} 失败, ${results.skipped} 跳过`,
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('运行测试失败:', error);
      Alert.alert('错误', '运行测试失败，请重试。', [{ text: '确定' }]);
    }
  };

  const loadLogs = async () => {
    try {
      setIsLoadingLogs(true);
      const logs = await databaseService.getSystemLogs(logLevel !== 'all' ? logLevel : null, 100);
      setLogs(logs);
      setIsLoadingLogs(false);
    } catch (error) {
      console.error('加载日志失败:', error);
      setIsLoadingLogs(false);
    }
  };

  // 加载模型列表
  const loadModels = async () => {
    try {
      setIsLoadingModels(true);
      // 模拟模型列表
      const modelList = [
        { id: 'llama2-7b', name: 'Llama 2 7B', size: '3.8GB', description: '基础7B参数模型，适合一般任务' },
        { id: 'llama2-13b', name: 'Llama 2 13B', size: '7.2GB', description: '13B参数模型，性能更好' },
        { id: 'mistral-7b', name: 'Mistral 7B', size: '4.1GB', description: '高效7B参数模型' },
        { id: 'gemma-7b', name: 'Gemma 7B', size: '3.9GB', description: 'Google的7B参数模型' },
      ];
      setModels(modelList);
      setIsLoadingModels(false);
    } catch (error) {
      console.error('加载模型列表失败:', error);
      setIsLoadingModels(false);
    }
  };

  // 下载模型
  const downloadModel = async (modelInfo) => {
    try {
      setIsDownloadingModel(true);
      setDownloadProgress(0);
      
      // 模拟下载进度更新
      const progressInterval = setInterval(() => {
        setDownloadProgress((prev) => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 500);
      
      // 调用GGUF模型服务下载模型
      const result = await ggufModelService.downloadModel({
        name: modelInfo.id,
        version: '1.0.0',
      });
      
      clearInterval(progressInterval);
      setIsDownloadingModel(false);
      setDownloadProgress(100);
      
      Alert.alert('成功', `模型 ${modelInfo.name} 下载完成`);
      // 重新加载模型列表
      await loadModels();
    } catch (error) {
      console.error('下载模型失败:', error);
      setIsDownloadingModel(false);
      Alert.alert('错误', `下载模型失败: ${error.message}`);
    }
  };

  // 选择模型
  const selectModel = async (modelInfo) => {
    try {
      setSelectedModel(modelInfo);
      Alert.alert('成功', `已选择模型: ${modelInfo.name}`);
      
      // 加载模型性能指标
      await loadModelPerformanceMetrics();
    } catch (error) {
      console.error('选择模型失败:', error);
      Alert.alert('错误', `选择模型失败: ${error.message}`);
    }
  };

  // 加载模型性能指标
  const loadModelPerformanceMetrics = async () => {
    try {
      const metrics = await ggufModelService.getPerformanceMetrics();
      setModelPerformanceMetrics(metrics);
      
      const suggestions = await ggufModelService.getPerformanceOptimizationSuggestions();
      setModelOptimizationSuggestions(suggestions);
    } catch (error) {
      console.error('加载性能指标失败:', error);
    }
  };

  // 更新模型参数
  const updateModelParams = async () => {
    try {
      setIsUpdatingParams(true);
      // 这里可以调用ggufModelService来更新模型参数
      await new Promise(resolve => setTimeout(resolve, 1000));
      setIsUpdatingParams(false);
      Alert.alert('成功', '模型参数已更新');
    } catch (error) {
      console.error('更新模型参数失败:', error);
      setIsUpdatingParams(false);
      Alert.alert('错误', `更新模型参数失败: ${error.message}`);
    }
  };

  const handleClearLogs = () => {
    Alert.alert(
      '清除日志',
      '确定要清除所有系统日志吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清除',
          style: 'destructive',
          onPress: async () => {
            try {
              await databaseService.clearSystemLogs();
              setLogs([]);
              dispatch(clearLogs());
              Alert.alert('成功', '日志已清除。', [{ text: '确定' }]);
            } catch (error) {
              console.error('清除日志失败:', error);
              Alert.alert('错误', '清除日志失败，请重试。', [{ text: '确定' }]);
            }
          },
        },
      ]
    );
  };

  const getLogLevelColor = (level) => {
    switch (level) {
      case 'error':
        return '#F44336';
      case 'warn':
        return '#FF9800';
      case 'info':
        return '#2196F3';
      case 'debug':
        return '#9C27B0';
      default:
        return '#9E9E9E';
    }
  };

  const renderLogItem = ({ item }) => (
    <View style={styles.logItem}>
      <View style={[styles.logLevelBadge, { backgroundColor: getLogLevelColor(item.level) }]}>
        <Text style={styles.logLevelText}>{item.level.toUpperCase()}</Text>
      </View>
      <View style={styles.logContent}>
        <Text style={styles.logMessage}>{item.message}</Text>
        <Text style={styles.logSource}>{item.source} - {new Date(item.timestamp).toLocaleString()}</Text>
      </View>
    </View>
  );

  if (!dev.isEnabled || !dev.isAuthenticated) {
    return (
      <Modal
        visible={showPasswordModal}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>开发者模式</Text>
            <Text style={styles.modalDescription}>
              请输入开发者密码以启用开发者模式。
            </Text>
            <TextInput
              style={styles.passwordInput}
              placeholder="输入密码"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              onSubmitEditing={handleAuthenticate}
            />
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleAuthenticate}
            >
              <Text style={styles.primaryButtonText}>确定</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowPasswordModal(false)}
            >
              <Text style={styles.cancelButtonText}>取消</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* 开发者模式状态 */}
        <View style={styles.section}>
          <View style={styles.statusHeader}>
            <Text style={styles.sectionTitle}>开发者模式</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>已启用</Text>
            </View>
          </View>
          
          <TouchableOpacity
            style={[styles.button, styles.dangerButton]}
            onPress={handleDeauthenticate}
          >
            <Text style={styles.dangerButtonText}>禁用开发者模式</Text>
          </TouchableOpacity>
        </View>
        
        {/* 标签页导航 */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'dashboard' && styles.activeTab]}
            onPress={() => setSelectedTab('dashboard')}
          >
            <Text style={[styles.tabText, selectedTab === 'dashboard' && styles.activeTabText]}>
              仪表盘
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'code' && styles.activeTab]}
            onPress={() => setSelectedTab('code')}
          >
            <Text style={[styles.tabText, selectedTab === 'code' && styles.activeTabText]}>
              代码生成
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'plugins' && styles.activeTab]}
            onPress={() => setSelectedTab('plugins')}
          >
            <Text style={[styles.tabText, selectedTab === 'plugins' && styles.activeTabText]}>
              插件
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'logs' && styles.activeTab]}
            onPress={() => setSelectedTab('logs')}
          >
            <Text style={[styles.tabText, selectedTab === 'logs' && styles.activeTabText]}>
              日志
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'models' && styles.activeTab]}
            onPress={() => {
              setSelectedTab('models');
              loadModels();
            }}
          >
            <Text style={[styles.tabText, selectedTab === 'models' && styles.activeTabText]}>
              模型
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'computer' && styles.activeTab]}
            onPress={() => setSelectedTab('computer')}
          >
            <Text style={[styles.tabText, selectedTab === 'computer' && styles.activeTabText]}>
              电脑编译
            </Text>
          </TouchableOpacity>
        </View>
        
        {/* 仪表盘 */}
        {selectedTab === 'dashboard' && (
          <>
            {/* 性能监控 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>性能监控</Text>
              
              <View style={styles.performanceGrid}>
                <View style={styles.performanceCard}>
                  <Text style={styles.performanceLabel}>内存使用</Text>
                  <Text style={styles.performanceValue}>
                    {dev.performanceStats.memoryUsage.toFixed(1)} MB
                  </Text>
                </View>
                
                <View style={styles.performanceCard}>
                  <Text style={styles.performanceLabel}>CPU使用率</Text>
                  <Text style={styles.performanceValue}>
                    {dev.performanceStats.cpuUsage.toFixed(1)}%
                  </Text>
                </View>
                
                <View style={styles.performanceCard}>
                  <Text style={styles.performanceLabel}>电池电量</Text>
                  <Text style={styles.performanceValue}>
                    {dev.performanceStats.batteryLevel.toFixed(1)}%
                  </Text>
                </View>
                
                <View style={styles.performanceCard}>
                  <Text style={styles.performanceLabel}>电池温度</Text>
                  <Text style={styles.performanceValue}>
                    {dev.performanceStats.batteryTemperature.toFixed(1)}°C
                  </Text>
                </View>
              </View>
            </View>
            
            {/* 自动化测试 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>自动化测试</Text>
              
              <TouchableOpacity
                style={[styles.button, styles.testButton]}
                onPress={handleRunTests}
              >
                <Ionicons name="code-slash" size={20} color="#fff" />
                <Text style={styles.testButtonText}>运行自动化测试</Text>
              </TouchableOpacity>
              
              {dev.testResults && (
                <View style={styles.testResults}>
                  <View style={styles.testSummary}>
                    <Text style={styles.testSummaryText}>
                      {dev.testResults.passed} 通过, {dev.testResults.failed} 失败, {dev.testResults.skipped} 跳过
                    </Text>
                    <Text style={styles.testCoverageText}>
                      覆盖率: {dev.testResults.coverage.toFixed(1)}%
                    </Text>
                  </View>
                  
                  <FlatList
                    data={dev.testResults.tests}
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={({ item }) => (
                      <View style={styles.testItem}>
                        <Text style={styles.testName}>{item.name}</Text>
                        <View style={styles.testStatus}>
                          <Text
                            style={[
                              styles.testStatusText,
                              { color: item.status === 'passed' ? '#4CAF50' : '#F44336' },
                            ]}
                          >
                            {item.status.toUpperCase()}
                          </Text>
                          <Text style={styles.testDuration}>{item.duration}s</Text>
                        </View>
                      </View>
                    )}
                  />
                </View>
              )}
            </View>
          </>
        )}
        
        {/* 代码生成 */}
        {selectedTab === 'code' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>代码生成</Text>
              
              <View style={styles.codeForm}>
                <View style={styles.codePromptContainer}>
                  <TextInput
                    style={[styles.codePromptInput, { flex: 1 }]}
                    placeholder="输入代码生成提示..."
                    value={codePrompt}
                    onChangeText={setCodePrompt}
                    multiline
                    numberOfLines={4}
                  />
                  <TouchableOpacity
                    style={styles.voiceInputButton}
                    onPress={handleVoiceInput}
                    disabled={isVoiceInputting}
                  >
                    {isVoiceInputting ? (
                      <ActivityIndicator size="small" color="#007AFF" />
                    ) : (
                      <Ionicons name="mic-outline" size={24} color="#007AFF" />
                    )}
                  </TouchableOpacity>
                </View>
                
                <View style={styles.codeModelSelector}>
                  <Text style={styles.codeModelLabel}>选择模型:</Text>
                  <View style={styles.codeModelOptions}>
                    {dev.codeModels.map((model) => (
                      <TouchableOpacity
                        key={model.id}
                        style={[
                          styles.codeModelOption,
                          dev.currentCodeModel === model.id && styles.codeModelOptionActive,
                        ]}
                        onPress={() => dispatch(setCurrentCodeModel(model.id))}
                      >
                        <Text
                          style={[
                            styles.codeModelOptionText,
                            dev.currentCodeModel === model.id && styles.codeModelOptionTextActive,
                          ]}
                        >
                          {model.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                
                <View style={styles.codeGenerationOptions}>
                  <TouchableOpacity
                    style={styles.checkboxContainer}
                    onPress={() => setUseLocalDependencies(!useLocalDependencies)}
                  >
                    <View style={[styles.checkbox, useLocalDependencies && styles.checkboxChecked]}>
                      {useLocalDependencies && (
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      )}
                    </View>
                    <Text style={styles.checkboxLabel}>基于本地依赖生成代码</Text>
                  </TouchableOpacity>
                </View>
                
                <TouchableOpacity
                  style={[styles.button, styles.generateButton]}
                  onPress={handleGenerateCode}
                  disabled={isGeneratingCode || !codePrompt.trim()}
                >
                  {isGeneratingCode ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="code-slash" size={20} color="#fff" />
                  )}
                  <Text style={styles.generateButtonText}>
                    {isGeneratingCode ? '生成中...' : '生成代码'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {/* 本地依赖分析 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>本地依赖分析</Text>
              <Text style={styles.sectionDescription}>
                分析项目的本地依赖和可用功能，为代码生成提供建议。
              </Text>
              
              <TouchableOpacity
                style={[styles.button, styles.analyzeButton]}
                onPress={handleAnalyzeDependencies}
                disabled={isAnalyzingDependencies}
              >
                {isAnalyzingDependencies ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="search-outline" size={20} color="#fff" />
                )}
                <Text style={styles.analyzeButtonText}>
                  {isAnalyzingDependencies ? '分析中...' : '分析本地依赖'}
                </Text>
              </TouchableOpacity>
              
              {dependencyAnalysis && (
                <View style={styles.dependencyAnalysis}>
                  <Text style={styles.analysisTitle}>依赖分析结果:</Text>
                  <ScrollView style={styles.analysisScroll}>
                    <Text style={styles.analysisSectionTitle}>核心依赖:</Text>
                    {Object.entries(dependencyAnalysis.dependencies).map(([name, version]) => (
                      <Text key={name} style={styles.dependencyItem}>
                        {name}: {version}
                      </Text>
                    ))}
                    
                    <Text style={[styles.analysisSectionTitle, { marginTop: 15 }]}>可用功能:</Text>
                    {Object.entries(dependencyAnalysis.availableFeatures).map(([category, features]) => (
                      <View key={category} style={styles.featureCategory}>
                        <Text style={styles.featureCategoryTitle}>{category}:</Text>
                        {features.map((feature, index) => (
                          <Text key={index} style={styles.featureItem}>- {feature}</Text>
                        ))}
                      </View>
                    ))}
                    
                    <Text style={[styles.analysisSectionTitle, { marginTop: 15 }]}>建议:</Text>
                    {dependencyAnalysis.suggestions.map((suggestion, index) => (
                      <Text key={index} style={styles.suggestionItem}>- {suggestion}</Text>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
            
            {generatedCode && (
              <>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>生成的代码</Text>
                  <View style={styles.codeOutput}>
                    <Text style={styles.codeOutputTitle}>代码内容:</Text>
                    <ScrollView style={styles.codeOutputScroll}>
                      <Text style={styles.codeOutputText}>{generatedCode}</Text>
                    </ScrollView>
                  </View>
                </View>
                
                {/* 代码运行和应用 */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>代码运行与应用</Text>
                  
                  <View style={styles.codeActions}>
                    <TouchableOpacity
                      style={[styles.button, styles.runButton]}
                      onPress={handleRunCode}
                      disabled={isRunningCode || !generatedCode.trim()}
                    >
                      {isRunningCode ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="play-outline" size={20} color="#fff" />
                      )}
                      <Text style={styles.runButtonText}>
                        {isRunningCode ? '运行中...' : '在模拟器中运行'}
                      </Text>
                    </TouchableOpacity>
                    
                    <View style={styles.targetModuleContainer}>
                      <Text style={styles.targetModuleLabel}>目标模块:</Text>
                      <TextInput
                        style={styles.targetModuleInput}
                        value={targetModule}
                        onChangeText={setTargetModule}
                        placeholder="例如: services/LocalLogicService"
                      />
                    </View>
                    
                    <TouchableOpacity
                      style={[styles.button, styles.applyButton]}
                      onPress={handleApplyCode}
                      disabled={isApplyingCode || !generatedCode.trim() || !targetModule.trim()}
                    >
                      {isApplyingCode ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Ionicons name="download-outline" size={20} color="#fff" />
                      )}
                      <Text style={styles.applyButtonText}>
                        {isApplyingCode ? '应用中...' : '应用到本地逻辑'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  
                  {codeRunResult && (
                    <View style={styles.runResult}>
                      <Text style={styles.runResultTitle}>运行结果:</Text>
                      <Text style={styles.runResultOutput}>{codeRunResult.output}</Text>
                      {codeRunResult.errors.length > 0 && (
                        <>
                          <Text style={styles.runResultErrorsTitle}>错误:</Text>
                          {codeRunResult.errors.map((error, index) => (
                            <Text key={index} style={styles.runResultErrorItem}>{error}</Text>
                          ))}
                        </>
                      )}
                      <Text style={styles.runResultTime}>
                        执行时间: {codeRunResult.executionTime}秒
                      </Text>
                    </View>
                  )}
                  
                  {codeApplyResult && (
                    <View style={styles.applyResult}>
                      <Text style={styles.applyResultTitle}>应用结果:</Text>
                      <Text style={styles.applyResultMessage}>{codeApplyResult.message}</Text>
                      <Text style={styles.applyResultPath}>目标路径: {codeApplyResult.targetPath}</Text>
                      {codeApplyResult.backupPath && (
                        <Text style={styles.applyResultBackup}>备份路径: {codeApplyResult.backupPath}</Text>
                      )}
                    </View>
                  )}
                </View>
              </>
            )}
          </>
        )}
        
        {/* 插件 */}
        {selectedTab === 'plugins' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>插件管理</Text>
              
              <View style={styles.pluginForm}>
                <TextInput
                  style={styles.pluginUrlInput}
                  placeholder="输入插件URL..."
                  value={pluginUrl}
                  onChangeText={setPluginUrl}
                />
                
                <TouchableOpacity
                  style={[styles.button, styles.installButton]}
                  onPress={handleInstallPlugin}
                  disabled={isInstallingPlugin || !pluginUrl.trim()}
                >
                  {isInstallingPlugin ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Ionicons name="download" size={20} color="#fff" />
                  )}
                  <Text style={styles.installButtonText}>
                    {isInstallingPlugin ? '安装中...' : '安装插件'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>已安装的插件</Text>
              
              {dev.plugins.length > 0 ? (
                <FlatList
                  data={dev.plugins}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <View style={styles.pluginCard}>
                      <View style={styles.pluginHeader}>
                        <View style={styles.pluginInfo}>
                          <Text style={styles.pluginName}>{item.name}</Text>
                          <Text style={styles.pluginVersion}>v{item.version}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.uninstallButton}
                          onPress={() => handleUninstallPlugin(item.id)}
                        >
                          <Ionicons name="trash-outline" size={20} color="#F44336" />
                        </TouchableOpacity>
                      </View>
                      
                      <Text style={styles.pluginDescription}>{item.description}</Text>
                      
                      <View style={styles.pluginActions}>
                        <TouchableOpacity
                          style={[
                            styles.pluginActionButton,
                            item.isActive ? styles.deactivateButton : styles.activateButton,
                          ]}
                          onPress={() =>
                            item.isActive
                              ? handleDeactivatePlugin(item.id)
                              : handleActivatePlugin(item.id)
                          }
                        >
                          <Text
                            style={[
                              styles.pluginActionButtonText,
                              { color: '#fff' },
                            ]}
                          >
                            {item.isActive ? '停用' : '激活'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                />
              ) : (
                <Text style={styles.emptyText}>暂无安装的插件</Text>
              )}
            </View>
          </>
        )}
        
        {/* 日志 */}
        {selectedTab === 'logs' && (
          <>
            <View style={styles.section}>
              <View style={styles.logHeader}>
                <Text style={styles.sectionTitle}>系统日志</Text>
                <TouchableOpacity onPress={handleClearLogs}>
                  <Text style={styles.clearLogsButton}>清除</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.logLevelFilter}>
                <Text style={styles.logLevelFilterLabel}>日志级别:</Text>
                <View style={styles.logLevelOptions}>
                  {['all', 'error', 'warn', 'info', 'debug'].map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.logLevelOption,
                        logLevel === level && styles.logLevelOptionActive,
                      ]}
                      onPress={() => {
                        setLogLevel(level);
                        loadLogs();
                      }}
                    >
                      <Text
                        style={[
                          styles.logLevelOptionText,
                          logLevel === level && styles.logLevelOptionTextActive,
                        ]}
                      >
                        {level.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              {isLoadingLogs ? (
                <ActivityIndicator size="large" color="#007AFF" style={styles.loadingIndicator} />
              ) : logs.length > 0 ? (
                <FlatList
                  data={logs}
                  keyExtractor={(item) => item.id.toString()}
                  renderItem={renderLogItem}
                  refreshing={false}
                  onRefresh={loadLogs}
                />
              ) : (
                <Text style={styles.emptyText}>暂无日志</Text>
              )}
            </View>
          </>
        )}
        
        {/* 模型 */}
        {selectedTab === 'models' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>模型管理</Text>
              <Text style={styles.sectionDescription}>
                下载、管理和配置GGUF格式的本地模型。
              </Text>
            </View>
            
            {/* 模型列表 */}
            <View style={styles.section}>
              <Text style={styles.sectionSubtitle}>可用模型</Text>
              
              {isLoadingModels ? (
                <ActivityIndicator size="large" color="#007AFF" />
              ) : models.length > 0 ? (
                <FlatList
                  data={models}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <View style={styles.modelCard}>
                      <View style={styles.modelHeader}>
                        <View style={styles.modelInfo}>
                          <Text style={styles.modelName}>{item.name}</Text>
                          <Text style={styles.modelSize}>{item.size}</Text>
                        </View>
                        <TouchableOpacity
                          style={[styles.button, styles.downloadButton]}
                          onPress={() => downloadModel(item)}
                          disabled={isDownloadingModel}
                        >
                          {isDownloadingModel && selectedModel?.id === item.id ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <>
                              <Ionicons name="download-outline" size={20} color="#fff" />
                              <Text style={styles.downloadButtonText}>下载</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.modelDescription}>{item.description}</Text>
                      <TouchableOpacity
                        style={[styles.button, styles.selectButton]}
                        onPress={() => selectModel(item)}
                      >
                        <Text style={styles.selectButtonText}>选择</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                />
              ) : (
                <Text style={styles.emptyText}>暂无可用模型</Text>
              )}
              
              {isDownloadingModel && (
                <View style={styles.downloadProgressContainer}>
                  <Text style={styles.downloadProgressText}>下载进度: {downloadProgress}%</Text>
                  <View style={styles.downloadProgressBar}>
                    <View style={[styles.downloadProgressFill, { width: `${downloadProgress}%` }]} />
                  </View>
                </View>
              )}
            </View>
            
            {/* 性能监控 */}
            <View style={styles.section}>
              <Text style={styles.sectionSubtitle}>性能监控</Text>
              
              {modelPerformanceMetrics ? (
                <View style={styles.performanceContainer}>
                  <View style={styles.performanceGrid}>
                    <View style={styles.performanceCard}>
                      <Text style={styles.performanceLabel}>内存使用</Text>
                      <Text style={styles.performanceValue}>
                        {modelPerformanceMetrics.memoryUsage.toFixed(1)} MB
                      </Text>
                    </View>
                    <View style={styles.performanceCard}>
                      <Text style={styles.performanceLabel}>模型数量</Text>
                      <Text style={styles.performanceValue}>
                        {modelPerformanceMetrics.modelsLoaded}
                      </Text>
                    </View>
                    <View style={styles.performanceCard}>
                      <Text style={styles.performanceLabel}>GPU可用</Text>
                      <Text style={styles.performanceValue}>
                        {modelPerformanceMetrics.gpuAvailable ? '是' : '否'}
                      </Text>
                    </View>
                    <View style={styles.performanceCard}>
                      <Text style={styles.performanceLabel}>GPU内存</Text>
                      <Text style={styles.performanceValue}>
                        {modelPerformanceMetrics.gpuMemory} MB
                      </Text>
                    </View>
                  </View>
                  
                  {/* 优化建议 */}
                  <View style={styles.optimizationSection}>
                    <Text style={styles.optimizationTitle}>优化建议</Text>
                    {modelOptimizationSuggestions.map((suggestion, index) => (
                      <Text key={index} style={styles.optimizationSuggestion}>- {suggestion}</Text>
                    ))}
                  </View>
                </View>
              ) : (
                <Text style={styles.emptyText}>暂无性能数据</Text>
              )}
            </View>
            
            {/* 模型参数调整 */}
            <View style={styles.section}>
              <Text style={styles.sectionSubtitle}>模型参数调整</Text>
              
              <View style={styles.modelParamsForm}>
                <View style={styles.modelParamRow}>
                  <Text style={styles.modelParamLabel}>线程数:</Text>
                  <TextInput
                    style={styles.modelParamInput}
                    value={modelParams.nThreads.toString()}
                    onChangeText={(text) => setModelParams({ ...modelParams, nThreads: parseInt(text) || 1 })}
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.modelParamRow}>
                  <Text style={styles.modelParamLabel}>上下文长度:</Text>
                  <TextInput
                    style={styles.modelParamInput}
                    value={modelParams.nCtx.toString()}
                    onChangeText={(text) => setModelParams({ ...modelParams, nCtx: parseInt(text) || 2048 })}
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.modelParamRow}>
                  <Text style={styles.modelParamLabel}>GPU层数:</Text>
                  <TextInput
                    style={styles.modelParamInput}
                    value={modelParams.nGpuLayers.toString()}
                    onChangeText={(text) => setModelParams({ ...modelParams, nGpuLayers: parseInt(text) || 0 })}
                    keyboardType="numeric"
                  />
                </View>
                
                <View style={styles.modelParamRow}>
                  <Text style={styles.modelParamLabel}>量化级别:</Text>
                  <View style={styles.quantizationOptions}>
                    {['none', 'int8', 'int4'].map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.quantizationOption,
                          modelParams.quantization === level && styles.quantizationOptionActive,
                        ]}
                        onPress={() => setModelParams({ ...modelParams, quantization: level })}
                      >
                        <Text
                          style={[
                            styles.quantizationOptionText,
                            modelParams.quantization === level && styles.quantizationOptionTextActive,
                          ]}
                        >
                          {level}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                
                <TouchableOpacity
                  style={[styles.button, styles.updateParamsButton]}
                  onPress={updateModelParams}
                  disabled={isUpdatingParams}
                >
                  {isUpdatingParams ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="save-outline" size={20} color="#fff" />
                      <Text style={styles.updateParamsButtonText}>更新参数</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
        
        {/* 电脑编译 */}
        {selectedTab === 'computer' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>电脑编译</Text>
              <Text style={styles.sectionDescription}>
                连接到电脑后，可以直接在电脑上编译应用底层逻辑，提高开发效率。
              </Text>
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionSubtitle}>连接状态</Text>
              <ComputerConnectionStatus />
            </View>
            
            <View style={styles.section}>
              <Text style={styles.sectionSubtitle}>编译控制</Text>
              <ComputerCompileControl />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// 电脑连接状态组件
function ComputerConnectionStatus() {
  const [isConnected, setIsConnected] = useState(false);
  const [computerIp, setComputerIp] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('未检查');
  
  const checkConnection = async () => {
    try {
      setIsChecking(true);
      setConnectionStatus('检查中...');
      
      const result = await devService.checkComputerConnection();
      
      if (result.connected) {
        setConnectionStatus(`已连接到WiFi，本地IP前缀: ${result.ipPrefix}`);
        setIsConnected(true);
      } else {
        setConnectionStatus('未连接到WiFi，请确保手机和电脑在同一局域网');
        setIsConnected(false);
      }
    } catch (error) {
      console.error('检查连接失败:', error);
      setConnectionStatus('检查连接失败');
      setIsConnected(false);
    } finally {
      setIsChecking(false);
    }
  };
  
  const connectToComputer = async () => {
    try {
      if (!computerIp.trim()) {
        Alert.alert('错误', '请输入电脑IP地址');
        return;
      }
      
      setIsChecking(true);
      setConnectionStatus('连接中...');
      
      const result = await devService.connectToComputer(computerIp);
      
      if (result.success) {
        setConnectionStatus(`已连接到电脑: ${computerIp}`);
        setIsConnected(true);
        Alert.alert('成功', result.message);
      } else {
        setConnectionStatus(result.message);
        setIsConnected(false);
        Alert.alert('错误', result.message);
      }
    } catch (error) {
      console.error('连接电脑失败:', error);
      setConnectionStatus('连接失败');
      setIsConnected(false);
      Alert.alert('错误', '连接电脑失败');
    } finally {
      setIsChecking(false);
    }
  };
  
  const disconnectFromComputer = async () => {
    try {
      setIsChecking(true);
      setConnectionStatus('断开连接中...');
      
      const result = await devService.disconnectFromComputer();
      
      if (result.success) {
        setConnectionStatus('未连接到电脑');
        setIsConnected(false);
        Alert.alert('成功', result.message);
      } else {
        setConnectionStatus(result.message);
        Alert.alert('错误', result.message);
      }
    } catch (error) {
      console.error('断开连接失败:', error);
      setConnectionStatus('断开连接失败');
      Alert.alert('错误', '断开连接失败');
    } finally {
      setIsChecking(false);
    }
  };
  
  return (
    <View style={styles.connectionContainer}>
      <View style={styles.connectionStatus}>
        <Ionicons 
          name={isConnected ? "wifi" : "wifi-off"} 
          size={24} 
          color={isConnected ? "#4CAF50" : "#F44336"} 
        />
        <Text style={styles.connectionStatusText}>{connectionStatus}</Text>
      </View>
      
      <View style={styles.connectionControls}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={checkConnection}
          disabled={isChecking}
        >
          {isChecking ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="refresh-outline" size={20} color="#fff" />
              <Text style={styles.primaryButtonText}>检查连接</Text>
            </>
          )}
        </TouchableOpacity>
        
        {!isConnected && (
          <View style={styles.ipInputContainer}>
            <TextInput
              style={styles.ipInput}
              placeholder="输入电脑IP地址"
              value={computerIp}
              onChangeText={setComputerIp}
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={connectToComputer}
              disabled={isChecking || !computerIp.trim()}
            >
              <Ionicons name="connect-outline" size={20} color="#007AFF" />
              <Text style={styles.secondaryButtonText}>连接电脑</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {isConnected && (
          <TouchableOpacity
            style={[styles.button, styles.dangerButton]}
            onPress={disconnectFromComputer}
            disabled={isChecking}
          >
            <Ionicons name="disconnect-outline" size={20} color="#fff" />
            <Text style={styles.dangerButtonText}>断开连接</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// 电脑编译控制组件
function ComputerCompileControl() {
  const [compileStatus, setCompileStatus] = useState('idle');
  const [compileProgress, setCompileProgress] = useState(0);
  const [compileResult, setCompileResult] = useState(null);
  const [isCompiling, setIsCompiling] = useState(false);
  
  useEffect(() => {
    // 定期检查编译状态
    const checkStatusInterval = setInterval(async () => {
      if (compileStatus === 'compiling') {
        const status = devService.getCompileStatus();
        setCompileStatus(status.status);
        setCompileProgress(status.progress);
        setCompileResult(status.result);
      }
    }, 1000);
    
    return () => clearInterval(checkStatusInterval);
  }, [compileStatus]);
  
  const startCompilation = async () => {
    try {
      setIsCompiling(true);
      
      const result = await devService.startCompilation();
      
      if (result.success) {
        setCompileStatus('compiling');
        setCompileProgress(0);
        setCompileResult(null);
        Alert.alert('成功', result.message);
      } else {
        Alert.alert('错误', result.message);
      }
    } catch (error) {
      console.error('开始编译失败:', error);
      Alert.alert('错误', '开始编译失败');
    } finally {
      setIsCompiling(false);
    }
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'idle':
        return '#9E9E9E';
      case 'compiling':
        return '#2196F3';
      case 'completed':
        return '#4CAF50';
      case 'error':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };
  
  const getStatusText = (status) => {
    switch (status) {
      case 'idle':
        return '就绪';
      case 'compiling':
        return '编译中';
      case 'completed':
        return '编译完成';
      case 'error':
        return '编译错误';
      default:
        return '未知状态';
    }
  };
  
  return (
    <View style={styles.compileContainer}>
      <View style={styles.compileStatus}>
        <Text style={styles.compileStatusLabel}>编译状态:</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(compileStatus) }]}>
          <Text style={styles.statusBadgeText}>{getStatusText(compileStatus)}</Text>
        </View>
      </View>
      
      {compileStatus === 'compiling' && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[styles.progressFill, { width: `${compileProgress}%` }]} 
            />
          </View>
          <Text style={styles.progressText}>{compileProgress}%</Text>
        </View>
      )}
      
      {compileResult && (
        <View style={styles.compileResultContainer}>
          <Text style={styles.compileResultTitle}>编译结果:</Text>
          <Text style={styles.compileResultText}>{compileResult.message}</Text>
          {compileResult.outputPath && (
            <Text style={styles.compileResultPath}>输出路径: {compileResult.outputPath}</Text>
          )}
          {compileResult.buildTime && (
            <Text style={styles.compileResultTime}>编译时间: {compileResult.buildTime}</Text>
          )}
        </View>
      )}
      
      <TouchableOpacity
        style={[
          styles.button, 
          styles.compileButton,
          (isCompiling || compileStatus === 'compiling') && styles.buttonDisabled
        ]}
        onPress={startCompilation}
        disabled={isCompiling || compileStatus === 'compiling'}
      >
        {isCompiling ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            <Ionicons name="build-outline" size={20} color="#fff" />
            <Text style={styles.compileButtonText}>开始编译</Text>
          </>
        )}
      </TouchableOpacity>
      
      <Text style={styles.compileHint}>
        注意: 编译过程中请保持手机与电脑的连接稳定。
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#4CAF50',
    borderRadius: 12,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  dangerButton: {
    backgroundColor: '#F44336',
  },
  dangerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  cancelButton: {
    marginTop: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '500',
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  performanceCard: {
    width: '48%',
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  performanceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  performanceValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  testButton: {
    backgroundColor: '#9C27B0',
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  testResults: {
    marginTop: 15,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  testSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  testSummaryText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  testCoverageText: {
    fontSize: 14,
    color: '#666',
  },
  testItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  testName: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  testStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  testStatusText: {
    fontSize: 12,
    fontWeight: '500',
    marginRight: 10,
  },
  testDuration: {
    fontSize: 12,
    color: '#666',
  },
  codeForm: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  codePromptInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  codeModelSelector: {
    marginBottom: 15,
  },
  codeModelLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  codeModelOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  codeModelOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginRight: 8,
    marginBottom: 8,
  },
  codeModelOptionActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  codeModelOptionText: {
    fontSize: 12,
    color: '#333',
  },
  codeModelOptionTextActive: {
    color: '#fff',
  },
  generateButton: {
    backgroundColor: '#007AFF',
  },
  generateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  codeOutput: {
    marginTop: 15,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  codeOutputTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 10,
  },
  codeOutputScroll: {
    maxHeight: 300,
  },
  codeOutputText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'monospace',
  },
  pluginForm: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  pluginUrlInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
  },
  installButton: {
    backgroundColor: '#007AFF',
  },
  installButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  pluginCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  pluginHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  pluginInfo: {
    flex: 1,
  },
  pluginName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  pluginVersion: {
    fontSize: 12,
    color: '#666',
  },
  uninstallButton: {
    padding: 8,
  },
  pluginDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  pluginActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  pluginActionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
  },
  activateButton: {
    backgroundColor: '#4CAF50',
  },
  deactivateButton: {
    backgroundColor: '#F44336',
  },
  pluginActionButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  clearLogsButton: {
    fontSize: 14,
    color: '#F44336',
  },
  logLevelFilter: {
    marginBottom: 15,
  },
  logLevelFilterLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  logLevelOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  logLevelOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginRight: 8,
    marginBottom: 8,
  },
  logLevelOptionActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  logLevelOptionText: {
    fontSize: 12,
    color: '#333',
  },
  logLevelOptionTextActive: {
    color: '#fff',
  },
  loadingIndicator: {
    marginVertical: 20,
  },
  logItem: {
    flexDirection: 'row',
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  logLevelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
  },
  logLevelText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  logContent: {
    flex: 1,
  },
  logMessage: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  logSource: {
    fontSize: 12,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 20,
  },
  // 电脑编译相关样式
  connectionContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
    marginVertical: 10,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  connectionStatusText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 10,
    flex: 1,
  },
  connectionControls: {
    gap: 10,
  },
  ipInputContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  ipInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  compileContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
    marginVertical: 10,
  },
  compileStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  compileStatusLabel: {
    fontSize: 14,
    color: '#333',
    marginRight: 10,
  },
  progressContainer: {
    marginVertical: 15,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 5,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2196F3',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
  },
  compileResultContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 12,
    marginTop: 15,
  },
  compileResultTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 5,
  },
  compileResultText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  compileResultPath: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  compileResultTime: {
    fontSize: 12,
    color: '#666',
  },
  compileButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 15,
  },
  compileButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  compileHint: {
    fontSize: 12,
    color: '#9E9E9E',
    marginTop: 10,
    fontStyle: 'italic',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    marginBottom: 10,
  },
  sectionSubtitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  
  // 新增样式
  codePromptContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  voiceInputButton: {
    marginLeft: 10,
    padding: 10,
    justifyContent: 'center',
  },
  codeGenerationOptions: {
    marginBottom: 15,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderRadius: 4,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#333',
  },
  analyzeButton: {
    backgroundColor: '#4CAF50',
  },
  analyzeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  dependencyAnalysis: {
    marginTop: 15,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  analysisTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 10,
  },
  analysisScroll: {
    maxHeight: 300,
  },
  analysisSectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 5,
  },
  dependencyItem: {
    fontSize: 13,
    color: '#333',
    marginBottom: 2,
  },
  featureCategory: {
    marginBottom: 8,
  },
  featureCategoryTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
    marginBottom: 3,
  },
  featureItem: {
    fontSize: 12,
    color: '#333',
    marginLeft: 15,
    marginBottom: 2,
  },
  suggestionItem: {
    fontSize: 12,
    color: '#333',
    marginLeft: 15,
    marginBottom: 2,
  },
  codeActions: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  runButton: {
    backgroundColor: '#2196F3',
    marginBottom: 15,
  },
  runButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  targetModuleContainer: {
    marginBottom: 15,
  },
  targetModuleLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  targetModuleInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
  },
  applyButton: {
    backgroundColor: '#FF9800',
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  runResult: {
    marginTop: 15,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  runResultTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 10,
  },
  runResultOutput: {
    fontSize: 14,
    color: '#333',
    marginBottom: 10,
    fontFamily: 'monospace',
  },
  runResultErrorsTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F44336',
    marginBottom: 5,
  },
  runResultErrorItem: {
    fontSize: 13,
    color: '#F44336',
    marginLeft: 15,
    marginBottom: 2,
  },
  runResultTime: {
    fontSize: 13,
    color: '#666',
    marginTop: 8,
  },
  applyResult: {
    marginTop: 15,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  applyResultTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 10,
  },
  applyResultMessage: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  applyResultPath: {
    fontSize: 13,
    color: '#666',
    marginBottom: 4,
  },
  applyResultBackup: {
    fontSize: 13,
    color: '#666',
  },
});
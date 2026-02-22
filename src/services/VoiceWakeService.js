import { Platform, Alert } from 'react-native';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { fileManagerService } from './FileManagerService';
import { appManagerService } from './AppManagerService';
import { musicPlayerService } from './MusicPlayerService';
import { enhancedAccessibilityService } from './EnhancedAccessibilityService';
import { ggufModelService } from './GGUFModelService';
import { deviceService } from './DeviceService';
import { floatingBallService } from './FloatingBallService';

export class VoiceWakeService {
  constructor() {
    this.isInitialized = false;
    this.isWakeEnabled = false;
    this.isListening = false;
    this.currentRecording = null;
    this.settings = {
      wakeEnabled: false,
      wakeWord: '晓晓',
      aiName: '晓晓',
      userNickname: '主人',
      sensitivity: 0.8,
      timeout: 5000,
      autoReply: true,
      replyDelay: 1000,
      voiceEnabled: true,
      language: 'zh', // 默认中文，支持 'zh' 或 'en'
    };
    this.customCommands = [];
    this.performanceStats = {
      wakeCommandsDetected: 0,
      falsePositives: 0,
      wakeSuccessRate: 0,
      errorCount: 0,
      customCommandsExecuted: 0,
    };
  }

  async initialize() {
    try {
      console.log('初始化语音唤醒服务...');
      
      // 加载设置
      await this.loadSettings();
      
      // 加载自定义指令
      await this.loadCustomCommands();
      
      // 初始化音频设置
      await this.initializeAudioSettings();
      
      this.isInitialized = true;
      console.log('语音唤醒服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音唤醒服务初始化完成',
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('语音唤醒服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `语音唤醒服务初始化失败: ${error.message}`,
        source: 'VoiceWakeService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('voiceWakeSettings');
      
      if (settingsJson) {
        this.settings = JSON.parse(settingsJson);
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载语音唤醒设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('voiceWakeSettings', JSON.stringify(this.settings));
      
      console.log('语音唤醒设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存语音唤醒设置失败:', error);
      return false;
    }
  }

  async initializeAudioSettings() {
    try {
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要音频权限', '请在系统设置中启用音频权限，以使用语音唤醒功能。');
        return false;
      }
      
      // 设置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      
      return true;
    } catch (error) {
      console.error('初始化音频设置失败:', error);
      return false;
    }
  }

  // 启用语音唤醒
  async enableVoiceWake() {
    try {
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('需要音频权限', '请在系统设置中启用音频权限，以使用语音唤醒功能。');
        return false;
      }
      
      // 启用语音唤醒
      await this.saveSettings({ wakeEnabled: true });
      this.isWakeEnabled = true;
      
      // 开始监听
      await this.startListening();
      
      console.log('语音唤醒已启用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音唤醒已启用',
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('启用语音唤醒失败:', error);
      return false;
    }
  }

  // 禁用语音唤醒
  async disableVoiceWake() {
    try {
      // 停止监听
      await this.stopListening();
      
      // 禁用语音唤醒
      await this.saveSettings({ wakeEnabled: false });
      this.isWakeEnabled = false;
      
      console.log('语音唤醒已禁用');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音唤醒已禁用',
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('禁用语音唤醒失败:', error);
      return false;
    }
  }

  // 开始监听
  async startListening() {
    try {
      if (!this.isWakeEnabled || this.isListening) {
        return false;
      }
      
      console.log('开始监听语音唤醒...');
      
      // 准备录音
      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };
      
      const { recording } = await Audio.Recording.createAsync(recordingOptions);
      this.currentRecording = recording;
      this.isListening = true;
      
      // 模拟语音识别（实际应用中应使用真实的语音识别API）
      setTimeout(async () => {
        await this.simulateVoiceRecognition();
      }, 1000);
      
      return true;
    } catch (error) {
      console.error('开始监听失败:', error);
      this.isListening = false;
      this.currentRecording = null;
      return false;
    }
  }

  // 停止监听
  async stopListening() {
    try {
      if (!this.isListening || !this.currentRecording) {
        return false;
      }
      
      console.log('停止监听语音唤醒');
      
      this.isListening = false;
      await this.currentRecording.stopAndUnloadAsync();
      this.currentRecording = null;
      
      return true;
    } catch (error) {
      console.error('停止监听失败:', error);
      this.isListening = false;
      this.currentRecording = null;
      return false;
    }
  }

  // 模拟语音识别
  async simulateVoiceRecognition() {
    try {
      if (!this.isListening) return;
      
      // 模拟识别结果（实际应用中应使用真实的语音识别API）
      const recognizedText = this.simulateWakeWordDetection();
      
      if (recognizedText.includes(this.settings.wakeWord)) {
        // 检测到唤醒词
        await this.handleWakeCommand(recognizedText);
      }
      
      // 继续监听
      if (this.isWakeEnabled && this.isListening) {
        setTimeout(async () => {
          await this.simulateVoiceRecognition();
        }, 1000);
      }
    } catch (error) {
      console.error('模拟语音识别失败:', error);
    }
  }

  // 模拟唤醒词检测
  simulateWakeWordDetection() {
    // 模拟可能的语音输入
    const possibleInputs = [
      `${this.settings.wakeWord}，你在吗？`,
      `嘿，${this.settings.wakeWord}`,
      `${this.settings.wakeWord}，帮我个忙`,
      `今天天气真好`,
      `我想喝杯水`,
      `你好`,
      `${this.settings.wakeWord}`,
    ];
    
    // 随机选择一个输入
    const randomIndex = Math.floor(Math.random() * possibleInputs.length);
    return possibleInputs[randomIndex];
  }

  // 处理唤醒命令
  async handleWakeCommand(command) {
    try {
      console.log('检测到唤醒命令:', command);
      
      this.performanceStats.wakeCommandsDetected++;
      
      // 处理不同类型的命令
      let reply = '';
      
      // 自定义指令（优先处理）
      if (this.isCustomCommand(command)) {
        reply = await this.handleCustomCommand(command);
      }
      // 语言切换命令
      else if (this.isLanguageCommand(command)) {
        reply = await this.handleLanguageCommand(command);
      }
      // 文件管理命令
      else if (this.isFileCommand(command)) {
        reply = await this.handleFileCommand(command);
      }
      // 应用管理命令
      else if (this.isAppCommand(command)) {
        reply = await this.handleAppCommand(command);
      }
      // 音乐播放命令
      else if (this.isMusicCommand(command)) {
        reply = await this.handleMusicCommand(command);
      }
      // 无障碍服务命令
      else if (this.isAccessibilityCommand(command)) {
        reply = await this.handleAccessibilityCommand(command);
      }
      // 模型管理命令
      else if (this.isModelCommand(command)) {
        reply = await this.handleModelCommand(command);
      }
      // 设备控制命令
      else if (this.isDeviceCommand(command)) {
        reply = await this.handleDeviceCommand(command);
      }
      // 悬浮球命令
      else if (this.isFloatingBallCommand(command)) {
        reply = await this.handleFloatingBallCommand(command);
      }
      // 普通命令
      else {
        reply = await this.generateReply(command);
      }
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `检测到唤醒命令: ${command}`,
        source: 'VoiceWakeService',
      }));
      
      return {
        success: true,
        command: command,
        reply: reply,
      };
    } catch (error) {
      console.error('处理唤醒命令失败:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // 检查是否为文件命令
  isFileCommand(command) {
    const fileKeywords = ['文件', '删除', '清理', '查找'];
    return fileKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为应用命令
  isAppCommand(command) {
    const appKeywords = ['应用', '打开', '卸载', '启动'];
    return appKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为音乐命令
  isMusicCommand(command) {
    const musicKeywords = ['音乐', '播放', '唱歌', '音源'];
    return musicKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为语言命令
  isLanguageCommand(command) {
    const languageKeywords = ['语言', '切换', '中文', '英文'];
    return languageKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为无障碍服务命令
  isAccessibilityCommand(command) {
    const accessibilityKeywords = ['无障碍', '自动操作', '学习模式', '屏幕朗读'];
    return accessibilityKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为模型管理命令
  isModelCommand(command) {
    const modelKeywords = ['模型', '加载', '运行', '卸载'];
    return modelKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为设备控制命令
  isDeviceCommand(command) {
    const deviceKeywords = ['WiFi', 'wifi', '蓝牙', '移动数据', '流量', '音量', '亮度'];
    return deviceKeywords.some(keyword => command.includes(keyword));
  }

  // 检查是否为悬浮球命令
  isFloatingBallCommand(command) {
    const floatingBallKeywords = ['悬浮球', '小球', '助手球'];
    return floatingBallKeywords.some(keyword => command.includes(keyword));
  }

  // 处理文件命令
  async handleFileCommand(command) {
    try {
      // 初始化文件管理服务
      if (!fileManagerService.isInitialized) {
        await fileManagerService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('删除')) {
        // 提取文件名
        const fileName = this.extractFileName(command);
        if (fileName) {
          // 搜索文件
          const files = await fileManagerService.searchFiles(fileName);
          if (files.length > 0) {
            // 删除第一个匹配的文件
            const success = await fileManagerService.deleteFile(files[0].uri);
            if (success) {
              reply = `已删除文件: ${fileName}`;
            } else {
              reply = `删除文件失败: ${fileName}`;
            }
          } else {
            reply = `未找到文件: ${fileName}`;
          }
        } else {
          reply = '请告诉我要删除的文件名';
        }
      } else if (command.includes('查找') || command.includes('文件')) {
        // 提取文件名
        const fileName = this.extractFileName(command);
        if (fileName) {
          // 搜索文件
          const files = await fileManagerService.searchFiles(fileName);
          if (files.length > 0) {
            reply = `找到 ${files.length} 个文件，第一个是: ${files[0].filename}`;
          } else {
            reply = `未找到文件: ${fileName}`;
          }
        } else {
          // 扫描所有文件
          const files = await fileManagerService.getFiles();
          reply = `共有 ${files.length} 个文件`;
        }
      } else if (command.includes('清理')) {
        // 清理缓存
        const success = await fileManagerService.cleanupCache();
        if (success) {
          reply = '缓存清理成功';
        } else {
          reply = '缓存清理失败';
        }
      } else {
        reply = '请告诉我具体的文件操作';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理文件命令失败:', error);
      return '处理文件命令时出错';
    }
  }

  // 处理应用命令
  async handleAppCommand(command) {
    try {
      // 初始化应用管理服务
      if (!appManagerService.isInitialized) {
        await appManagerService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('打开')) {
        // 提取应用名
        const appName = this.extractAppName(command);
        if (appName) {
          // 搜索应用
          const apps = await appManagerService.searchApps(appName);
          if (apps.length > 0) {
            // 打开第一个匹配的应用
            const success = await appManagerService.openApp(apps[0].packageName);
            if (success) {
              reply = `已打开应用: ${apps[0].name}`;
            } else {
              reply = `打开应用失败: ${appName}`;
            }
          } else {
            reply = `未找到应用: ${appName}`;
          }
        } else {
          reply = '请告诉我要打开的应用名';
        }
      } else if (command.includes('卸载')) {
        // 提取应用名
        const appName = this.extractAppName(command);
        if (appName) {
          // 搜索应用
          const apps = await appManagerService.searchApps(appName);
          if (apps.length > 0) {
            // 卸载第一个匹配的应用
            const success = await appManagerService.uninstallApp(apps[0].packageName);
            if (success) {
              reply = `已卸载应用: ${apps[0].name}`;
            } else {
              reply = `卸载应用失败: ${appName}`;
            }
          } else {
            reply = `未找到应用: ${appName}`;
          }
        } else {
          reply = '请告诉我要卸载的应用名';
        }
      } else if (command.includes('应用')) {
        // 扫描所有应用
        const apps = await appManagerService.getApps();
        reply = `共有 ${apps.length} 个应用`;
      } else {
        reply = '请告诉我具体的应用操作';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理应用命令失败:', error);
      return '处理应用命令时出错';
    }
  }

  // 处理音乐命令
  async handleMusicCommand(command) {
    try {
      // 初始化音乐播放服务
      if (!musicPlayerService.isInitialized) {
        await musicPlayerService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('播放')) {
        // 提取歌曲名
        const songName = this.extractSongName(command);
        if (songName) {
          // 搜索音乐
          const songs = await musicPlayerService.getLocalMusic();
          const song = songs.find(s => s.title.toLowerCase().includes(songName.toLowerCase()));
          if (song) {
            // 播放音乐
            const success = await musicPlayerService.playMusic(song);
            if (success) {
              reply = `正在播放: ${song.title}`;
            } else {
              reply = `播放音乐失败: ${songName}`;
            }
          } else {
            reply = `未找到音乐: ${songName}`;
          }
        } else {
          reply = '请告诉我要播放的歌曲名';
        }
      } else if (command.includes('唱歌')) {
        // 提取歌曲名
        const songName = this.extractSongName(command);
        if (songName) {
          // AI唱歌
          const success = await musicPlayerService.aiSing(songName, '这是歌词');
          if (success) {
            reply = `AI正在演唱: ${songName}`;
          } else {
            reply = `AI唱歌失败: ${songName}`;
          }
        } else {
          reply = '请告诉我要唱的歌曲名';
        }
      } else if (command.includes('音源')) {
        // 切换音源
        if (command.includes('本地')) {
          const success = await musicPlayerService.switchSource('local');
          if (success) {
            reply = '音源已切换为本地音乐';
          } else {
            reply = '切换音源失败';
          }
        } else if (command.includes('在线')) {
          const success = await musicPlayerService.switchSource('online');
          if (success) {
            reply = '音源已切换为在线音乐';
          } else {
            reply = '切换音源失败';
          }
        } else if (command.includes('AI')) {
          const success = await musicPlayerService.switchSource('ai');
          if (success) {
            reply = '音源已切换为AI音乐';
          } else {
            reply = '切换音源失败';
          }
        } else {
          reply = '请告诉我要切换的音源类型: 本地、在线或AI';
        }
      } else {
        reply = '请告诉我具体的音乐操作';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理音乐命令失败:', error);
      return '处理音乐命令时出错';
    }
  }

  // 处理语言命令
  async handleLanguageCommand(command) {
    try {
      let reply = '';
      
      if (command.includes('中文')) {
        // 切换到中文
        const success = await this.setLanguage('zh');
        if (success) {
          reply = '语言已切换为中文';
        } else {
          reply = '切换语言失败';
        }
      } else if (command.includes('英文')) {
        // 切换到英文
        const success = await this.setLanguage('en');
        if (success) {
          reply = 'Language switched to English';
        } else {
          reply = 'Failed to switch language';
        }
      } else {
        reply = '请告诉我要切换的语言: 中文或英文';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理语言命令失败:', error);
      return '处理语言命令时出错';
    }
  }

  // 处理无障碍服务命令
  async handleAccessibilityCommand(command) {
    try {
      // 初始化无障碍服务
      if (!enhancedAccessibilityService.isInitialized) {
        await enhancedAccessibilityService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('自动操作')) {
        if (command.includes('启用')) {
          // 启用自动操作
          const result = await enhancedAccessibilityService.enableAutoOperation();
          if (result.success) {
            reply = '自动操作模式已启用';
          } else {
            reply = `启用失败: ${result.message}`;
          }
        } else if (command.includes('禁用')) {
          // 禁用自动操作
          const success = await enhancedAccessibilityService.disableAutoOperation();
          if (success) {
            reply = '自动操作模式已禁用';
          } else {
            reply = '禁用失败';
          }
        } else {
          // 执行自动操作
          const success = await enhancedAccessibilityService.executeAutoOperation();
          if (success) {
            reply = '自动操作执行成功';
          } else {
            reply = '自动操作执行失败';
          }
        }
      } else if (command.includes('学习模式')) {
        if (command.includes('启用')) {
          // 启用学习模式
          const success = await enhancedAccessibilityService.enableLearningMode();
          if (success) {
            reply = '学习模式已启用';
          } else {
            reply = '启用失败';
          }
        } else if (command.includes('禁用')) {
          // 禁用学习模式
          const success = await enhancedAccessibilityService.disableLearningMode();
          if (success) {
            reply = '学习模式已禁用';
          } else {
            reply = '禁用失败';
          }
        } else {
          reply = '请告诉我要对学习模式执行的操作: 启用或禁用';
        }
      } else if (command.includes('屏幕朗读')) {
        if (command.includes('启用')) {
          // 启用屏幕朗读
          const success = await enhancedAccessibilityService.enableScreenReader();
          if (success) {
            reply = '屏幕朗读已启用';
          } else {
            reply = '启用失败';
          }
        } else if (command.includes('禁用')) {
          // 禁用屏幕朗读
          const success = await enhancedAccessibilityService.disableScreenReader();
          if (success) {
            reply = '屏幕朗读已禁用';
          } else {
            reply = '禁用失败';
          }
        } else {
          reply = '请告诉我要对屏幕朗读执行的操作: 启用或禁用';
        }
      } else {
        reply = '请告诉我具体的无障碍服务操作';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理无障碍服务命令失败:', error);
      return '处理无障碍服务命令时出错';
    }
  }

  // 处理模型管理命令
  async handleModelCommand(command) {
    try {
      // 初始化模型服务
      if (!ggufModelService.isInitialized) {
        await ggufModelService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('加载')) {
        // 提取模型路径
        const modelPath = this.extractModelPath(command);
        if (modelPath) {
          try {
            // 加载模型
            const model = await ggufModelService.loadModel(modelPath);
            reply = `模型加载成功: ${model.name}`;
          } catch (error) {
            reply = `加载模型失败: ${error.message}`;
          }
        } else {
          reply = '请告诉我要加载的模型路径';
        }
      } else if (command.includes('运行')) {
        // 提取模型路径和提示词
        const { modelPath, prompt } = this.extractModelInfo(command);
        if (modelPath && prompt) {
          try {
            // 运行模型
            const result = await ggufModelService.runModel(modelPath, prompt);
            reply = `模型运行成功，生成了 ${result.tokensGenerated} 个 token`;
          } catch (error) {
            reply = `运行模型失败: ${error.message}`;
          }
        } else {
          reply = '请告诉我要运行的模型路径和提示词';
        }
      } else if (command.includes('卸载')) {
        // 提取模型路径
        const modelPath = this.extractModelPath(command);
        if (modelPath) {
          try {
            // 卸载模型
            const success = await ggufModelService.unloadModel(modelPath);
            if (success) {
              reply = '模型卸载成功';
            } else {
              reply = '卸载模型失败';
            }
          } catch (error) {
            reply = `卸载模型失败: ${error.message}`;
          }
        } else {
          reply = '请告诉我要卸载的模型路径';
        }
      } else {
        reply = '请告诉我具体的模型操作: 加载、运行或卸载';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理模型管理命令失败:', error);
      return '处理模型管理命令时出错';
    }
  }

  // 处理设备控制命令
  async handleDeviceCommand(command) {
    try {
      // 初始化设备服务
      if (!deviceService.isInitialized) {
        await deviceService.initialize();
      }
      
      // 标准化命令
      const normalizedCommand = command.toLowerCase().trim();
      let reply = '';
      
      // WiFi控制 - 支持更自然的表达方式
      if (normalizedCommand.includes('wifi') || normalizedCommand.includes('无线网') || normalizedCommand.includes('网络')) {
        if (normalizedCommand.includes('开') || normalizedCommand.includes('打开') || normalizedCommand.includes('开启') || normalizedCommand.includes('启动')) {
          // 开启WiFi
          const success = await deviceService.controlWiFi(true);
          if (success) {
            reply = 'WiFi已开启';
          } else {
            reply = '开启WiFi失败';
          }
        } else if (normalizedCommand.includes('关') || normalizedCommand.includes('关闭') || normalizedCommand.includes('关掉') || normalizedCommand.includes('禁用')) {
          // 关闭WiFi
          const success = await deviceService.controlWiFi(false);
          if (success) {
            reply = 'WiFi已关闭';
          } else {
            reply = '关闭WiFi失败';
          }
        } else {
          reply = '请告诉我要对WiFi执行的操作: 开启或关闭';
        }
      }
      // 蓝牙控制 - 支持更自然的表达方式
      else if (normalizedCommand.includes('蓝牙')) {
        if (normalizedCommand.includes('开') || normalizedCommand.includes('打开') || normalizedCommand.includes('开启') || normalizedCommand.includes('启动')) {
          // 开启蓝牙
          const success = await deviceService.controlBluetooth(true);
          if (success) {
            reply = '蓝牙已开启';
          } else {
            reply = '开启蓝牙失败';
          }
        } else if (normalizedCommand.includes('关') || normalizedCommand.includes('关闭') || normalizedCommand.includes('关掉') || normalizedCommand.includes('禁用')) {
          // 关闭蓝牙
          const success = await deviceService.controlBluetooth(false);
          if (success) {
            reply = '蓝牙已关闭';
          } else {
            reply = '关闭蓝牙失败';
          }
        } else {
          reply = '请告诉我要对蓝牙执行的操作: 开启或关闭';
        }
      }
      // 移动数据控制 - 支持更自然的表达方式
      else if (normalizedCommand.includes('移动数据') || normalizedCommand.includes('流量')) {
        if (normalizedCommand.includes('开') || normalizedCommand.includes('打开') || normalizedCommand.includes('开启') || normalizedCommand.includes('启动')) {
          // 开启移动数据
          const success = await deviceService.controlMobileData(true);
          if (success) {
            reply = '移动数据已开启';
          } else {
            reply = '开启移动数据失败';
          }
        } else if (normalizedCommand.includes('关') || normalizedCommand.includes('关闭') || normalizedCommand.includes('关掉') || normalizedCommand.includes('禁用')) {
          // 关闭移动数据
          const success = await deviceService.controlMobileData(false);
          if (success) {
            reply = '移动数据已关闭';
          } else {
            reply = '关闭移动数据失败';
          }
        } else {
          reply = '请告诉我要对移动数据执行的操作: 开启或关闭';
        }
      }
      // GPS控制 - 支持更自然的表达方式
      else if (normalizedCommand.includes('gps') || normalizedCommand.includes('定位')) {
        if (normalizedCommand.includes('开') || normalizedCommand.includes('打开') || normalizedCommand.includes('开启') || normalizedCommand.includes('启动')) {
          // 开启GPS
          const success = await deviceService.controlGPS(true);
          if (success) {
            reply = 'GPS已开启';
          } else {
            reply = '开启GPS失败';
          }
        } else if (normalizedCommand.includes('关') || normalizedCommand.includes('关闭') || normalizedCommand.includes('关掉') || normalizedCommand.includes('禁用')) {
          // 关闭GPS
          const success = await deviceService.controlGPS(false);
          if (success) {
            reply = 'GPS已关闭';
          } else {
            reply = '关闭GPS失败';
          }
        } else {
          reply = '请告诉我要对GPS执行的操作: 开启或关闭';
        }
      }
      // 飞行模式控制 - 支持更自然的表达方式
      else if (normalizedCommand.includes('飞行') || normalizedCommand.includes('飞机')) {
        if (normalizedCommand.includes('开') || normalizedCommand.includes('打开') || normalizedCommand.includes('开启') || normalizedCommand.includes('启动')) {
          // 开启飞行模式
          const success = await deviceService.controlAirplaneMode(true);
          if (success) {
            reply = '飞行模式已开启';
          } else {
            reply = '开启飞行模式失败';
          }
        } else if (normalizedCommand.includes('关') || normalizedCommand.includes('关闭') || normalizedCommand.includes('关掉') || normalizedCommand.includes('禁用')) {
          // 关闭飞行模式
          const success = await deviceService.controlAirplaneMode(false);
          if (success) {
            reply = '飞行模式已关闭';
          } else {
            reply = '关闭飞行模式失败';
          }
        } else {
          reply = '请告诉我要对飞行模式执行的操作: 开启或关闭';
        }
      }
      // 系统音量调节 - 支持更自然的表达方式
      else if (normalizedCommand.includes('音量') || normalizedCommand.includes('声音')) {
        let volume = 0.5; // 默认音量
        if (normalizedCommand.includes('调高') || normalizedCommand.includes('增大') || normalizedCommand.includes('大声')) {
          volume = 0.8;
        } else if (normalizedCommand.includes('调低') || normalizedCommand.includes('减小') || normalizedCommand.includes('小声')) {
          volume = 0.3;
        } else if (normalizedCommand.includes('静音') || normalizedCommand.includes('无声')) {
          volume = 0;
        } else if (normalizedCommand.includes('中等') || normalizedCommand.includes('适中')) {
          volume = 0.5;
        }
        const success = await deviceService.setSystemVolume(volume);
        if (success) {
          if (volume === 0) {
            reply = '已静音';
          } else {
            reply = `音量已设置为${Math.round(volume * 100)}%`;
          }
        } else {
          reply = '调节音量失败';
        }
      }
      // 屏幕亮度调节 - 支持更自然的表达方式
      else if (normalizedCommand.includes('亮度')) {
        let brightness = 0.5; // 默认亮度
        if (normalizedCommand.includes('调亮') || normalizedCommand.includes('增大') || normalizedCommand.includes('亮')) {
          brightness = 0.8;
        } else if (normalizedCommand.includes('调暗') || normalizedCommand.includes('减小') || normalizedCommand.includes('暗')) {
          brightness = 0.3;
        } else if (normalizedCommand.includes('最亮')) {
          brightness = 1;
        } else if (normalizedCommand.includes('最暗')) {
          brightness = 0.1;
        }
        const success = await deviceService.setScreenBrightness(brightness);
        if (success) {
          reply = `亮度已设置为${Math.round(brightness * 100)}%`;
        } else {
          reply = '调节亮度失败';
        }
      }
      else {
        reply = '请告诉我具体的设备控制操作';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理设备控制命令失败:', error);
      return '处理设备控制命令时出错';
    }
  }

  // 处理悬浮球命令
  async handleFloatingBallCommand(command) {
    try {
      // 初始化悬浮球服务
      if (!floatingBallService.isInitialized) {
        await floatingBallService.initialize();
      }
      
      let reply = '';
      
      if (command.includes('开启') || command.includes('打开')) {
        // 开启悬浮球
        const success = await floatingBallService.enable();
        if (success) {
          reply = '悬浮球已开启';
        } else {
          reply = '开启悬浮球失败';
        }
      } else if (command.includes('关闭') || command.includes('禁用')) {
        // 关闭悬浮球
        const success = await floatingBallService.disable();
        if (success) {
          reply = '悬浮球已关闭';
        } else {
          reply = '关闭悬浮球失败';
        }
      } else if (command.includes('显示')) {
        // 显示悬浮球
        const success = await floatingBallService.show();
        if (success) {
          reply = '悬浮球已显示';
        } else {
          reply = '显示悬浮球失败';
        }
      } else if (command.includes('隐藏')) {
        // 隐藏悬浮球
        const success = await floatingBallService.hide();
        if (success) {
          reply = '悬浮球已隐藏';
        } else {
          reply = '隐藏悬浮球失败';
        }
      } else {
        reply = '请告诉我要对悬浮球执行的操作: 开启、关闭、显示或隐藏';
      }
      
      // 播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('处理悬浮球命令失败:', error);
      return '处理悬浮球命令时出错';
    }
  }

  // 加载自定义指令
  async loadCustomCommands() {
    try {
      const commandsJson = await AsyncStorage.getItem('customVoiceCommands');
      
      if (commandsJson) {
        this.customCommands = JSON.parse(commandsJson);
        console.log('自定义指令加载成功，共', this.customCommands.length, '条');
      } else {
        // 初始化默认自定义指令
        this.customCommands = [
          {
            id: '1',
            keywords: ['你好', '嗨', '哈喽'],
            action: 'greeting',
            parameters: {},
            description: '打招呼',
            response: '你好，主人！有什么我可以帮你的吗？'
          },
          {
            id: '2',
            keywords: ['再见', '拜拜'],
            action: 'farewell',
            parameters: {},
            description: '告别',
            response: '再见，主人！随时为你服务。'
          }
        ];
        await this.saveCustomCommands();
        console.log('初始化默认自定义指令');
      }
      
      return this.customCommands;
    } catch (error) {
      console.error('加载自定义指令失败:', error);
      this.customCommands = [];
      return this.customCommands;
    }
  }

  // 保存自定义指令
  async saveCustomCommands() {
    try {
      await AsyncStorage.setItem('customVoiceCommands', JSON.stringify(this.customCommands));
      console.log('自定义指令保存成功');
      return true;
    } catch (error) {
      console.error('保存自定义指令失败:', error);
      return false;
    }
  }

  // 添加自定义指令
  async addCustomCommand(command) {
    try {
      // 生成唯一ID
      const id = Date.now().toString();
      const newCommand = {
        id,
        ...command
      };
      
      this.customCommands.push(newCommand);
      await this.saveCustomCommands();
      
      console.log('添加自定义指令成功:', newCommand);
      return newCommand;
    } catch (error) {
      console.error('添加自定义指令失败:', error);
      return null;
    }
  }

  // 删除自定义指令
  async removeCustomCommand(id) {
    try {
      this.customCommands = this.customCommands.filter(cmd => cmd.id !== id);
      await this.saveCustomCommands();
      
      console.log('删除自定义指令成功:', id);
      return true;
    } catch (error) {
      console.error('删除自定义指令失败:', error);
      return false;
    }
  }

  // 更新自定义指令
  async updateCustomCommand(id, updates) {
    try {
      const index = this.customCommands.findIndex(cmd => cmd.id === id);
      if (index !== -1) {
        this.customCommands[index] = {
          ...this.customCommands[index],
          ...updates
        };
        await this.saveCustomCommands();
        
        console.log('更新自定义指令成功:', id);
        return this.customCommands[index];
      }
      return null;
    } catch (error) {
      console.error('更新自定义指令失败:', error);
      return null;
    }
  }

  // 检查是否为自定义指令
  isCustomCommand(command) {
    return this.customCommands.some(cmd => 
      cmd.keywords.some(keyword => command.includes(keyword))
    );
  }

  // 处理自定义指令
  async handleCustomCommand(command) {
    try {
      // 查找匹配的自定义指令
      const matchedCommand = this.customCommands.find(cmd => 
        cmd.keywords.some(keyword => command.includes(keyword))
      );
      
      if (matchedCommand) {
        this.performanceStats.customCommandsExecuted++;
        
        let reply = matchedCommand.response || '指令执行成功';
        
        // 执行指令动作
        switch (matchedCommand.action) {
          case 'greeting':
            reply = matchedCommand.response || '你好！有什么我可以帮你的吗？';
            break;
          case 'farewell':
            reply = matchedCommand.response || '再见！随时为你服务。';
            break;
          case 'custom':
            // 自定义动作，可通过parameters扩展
            reply = matchedCommand.response || '自定义指令执行成功';
            break;
          default:
            reply = matchedCommand.response || '指令执行成功';
        }
        
        // 播放回复
        if (this.settings.voiceEnabled) {
          await this.speak(reply);
        }
        
        // 记录日志
        store.dispatch(addLog({
          level: 'info',
          message: `执行自定义指令: ${matchedCommand.description}`,
          source: 'VoiceWakeService',
        }));
        
        return reply;
      }
      
      return '未找到匹配的自定义指令';
    } catch (error) {
      console.error('处理自定义指令失败:', error);
      return '处理自定义指令时出错';
    }
  }

  // 提取文件名
  extractFileName(command) {
    // 简单的文件名提取逻辑
    // 实际应用中可能需要更复杂的NLP处理
    const parts = command.split(' ');
    const fileIndex = parts.findIndex(part => part.includes('文件') || part.includes('删除') || part.includes('查找'));
    if (fileIndex !== -1 && fileIndex < parts.length - 1) {
      return parts.slice(fileIndex + 1).join(' ');
    }
    return '';
  }

  // 提取应用名
  extractAppName(command) {
    // 简单的应用名提取逻辑
    const parts = command.split(' ');
    const appIndex = parts.findIndex(part => part.includes('应用') || part.includes('打开') || part.includes('卸载'));
    if (appIndex !== -1 && appIndex < parts.length - 1) {
      return parts.slice(appIndex + 1).join(' ');
    }
    return '';
  }

  // 提取歌曲名
  extractSongName(command) {
    // 简单的歌曲名提取逻辑
    const parts = command.split(' ');
    const songIndex = parts.findIndex(part => part.includes('音乐') || part.includes('播放') || part.includes('唱歌'));
    if (songIndex !== -1 && songIndex < parts.length - 1) {
      return parts.slice(songIndex + 1).join(' ');
    }
    return '';
  }

  // 提取模型路径
  extractModelPath(command) {
    // 简单的模型路径提取逻辑
    const parts = command.split(' ');
    const modelIndex = parts.findIndex(part => part.includes('模型') || part.includes('加载') || part.includes('运行') || part.includes('卸载'));
    if (modelIndex !== -1 && modelIndex < parts.length - 1) {
      return parts.slice(modelIndex + 1).join(' ');
    }
    return '';
  }

  // 提取模型信息（路径和提示词）
  extractModelInfo(command) {
    // 简单的模型信息提取逻辑
    const parts = command.split(' ');
    const modelIndex = parts.findIndex(part => part.includes('模型') || part.includes('运行'));
    const promptIndex = parts.findIndex(part => part.includes('提示词') || part.includes('内容'));
    
    let modelPath = '';
    let prompt = '';
    
    if (modelIndex !== -1 && modelIndex < parts.length - 1) {
      if (promptIndex !== -1 && promptIndex > modelIndex) {
        modelPath = parts.slice(modelIndex + 1, promptIndex).join(' ');
        prompt = parts.slice(promptIndex + 1).join(' ');
      } else {
        modelPath = parts.slice(modelIndex + 1).join(' ');
      }
    }
    
    return { modelPath, prompt };
  }

  // 解析指令参数
  parseCommandParameters(command, expectedParams) {
    try {
      const params = {};
      const parts = command.split(' ');
      
      expectedParams.forEach(param => {
        const paramIndex = parts.findIndex(part => part.includes(`${param}=`) || part.includes(`${param}:`));
        if (paramIndex !== -1) {
          const paramPart = parts[paramIndex];
          const paramValue = paramPart.split(/[=:]/)[1];
          params[param] = paramValue;
        }
      });
      
      return params;
    } catch (error) {
      console.error('解析指令参数失败:', error);
      return {};
    }
  }

  // 执行通用指令
  async executeGenericCommand(action, parameters) {
    try {
      console.log('执行通用指令:', action, parameters);
      
      // 根据动作类型执行不同的操作
      switch (action) {
        case 'open_app':
          // 打开应用
          if (parameters.packageName) {
            return await appManagerService.openApp(parameters.packageName);
          }
          break;
        case 'play_music':
          // 播放音乐
          if (parameters.song) {
            return await musicPlayerService.playSong(parameters.song);
          }
          break;
        case 'set_wifi':
          // 设置WiFi
          return await deviceService.controlWiFi(parameters.enabled === 'true');
        case 'set_bluetooth':
          // 设置蓝牙
          return await deviceService.controlBluetooth(parameters.enabled === 'true');
        case 'set_volume':
          // 设置音量
          return await deviceService.setSystemVolume(parseFloat(parameters.level) || 0.5);
        case 'set_brightness':
          // 设置亮度
          return await deviceService.setScreenBrightness(parseFloat(parameters.level) || 0.5);
        default:
          console.warn('未知的通用指令动作:', action);
          return false;
      }
      
      return false;
    } catch (error) {
      console.error('执行通用指令失败:', error);
      return false;
    }
  }

  // 扩展指令处理
  async handleExtendedCommand(command) {
    try {
      // 检查是否为扩展指令格式
      if (command.includes('执行') || command.includes('运行')) {
        // 提取动作和参数
        const actionMatch = command.match(/执行\s*(\w+)/);
        if (actionMatch) {
          const action = actionMatch[1];
          const parameters = this.parseCommandParameters(command, ['参数', '值']);
          
          const success = await this.executeGenericCommand(action, parameters);
          return success ? '指令执行成功' : '指令执行失败';
        }
      }
      
      return null;
    } catch (error) {
      console.error('处理扩展指令失败:', error);
      return '处理扩展指令时出错';
    }
  }

  // 生成回复
  async generateReply(command) {
    try {
      // 基于命令生成回复
      let reply = '';
      
      if (command.includes('你在吗')) {
        reply = `在呢，${this.settings.userNickname}，有什么可以帮你的吗？`;
      } else if (command.includes('帮我')) {
        reply = `好的，${this.settings.userNickname}，我来帮你。`;
      } else if (command.includes('你好')) {
        reply = `你好呀，${this.settings.userNickname}！`;
      } else {
        reply = `我在呢，${this.settings.userNickname}，你说什么？`;
      }
      
      // 如果启用了语音，播放回复
      if (this.settings.voiceEnabled) {
        await this.speak(reply);
      }
      
      return reply;
    } catch (error) {
      console.error('生成回复失败:', error);
      return '抱歉，我刚才没听清，你能再说一遍吗？';
    }
  }

  // 语音合成
  async speak(text) {
    try {
      // 实际应用中应使用expo-speech或其他TTS服务
      console.log('播放语音:', text);
      
      // 模拟语音播放
      return true;
    } catch (error) {
      console.error('语音播放失败:', error);
      return false;
    }
  }

  // 设置唤醒词
  async setWakeWord(wakeWord) {
    try {
      if (!wakeWord || wakeWord.trim() === '') {
        throw new Error('唤醒词不能为空');
      }
      
      await this.saveSettings({ wakeWord: wakeWord.trim() });
      
      console.log('唤醒词已设置为:', wakeWord);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `唤醒词已设置为: ${wakeWord}`,
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('设置唤醒词失败:', error);
      return false;
    }
  }

  // 设置AI名字
  async setAiName(aiName) {
    try {
      if (!aiName || aiName.trim() === '') {
        throw new Error('AI名字不能为空');
      }
      
      await this.saveSettings({ aiName: aiName.trim() });
      
      console.log('AI名字已设置为:', aiName);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `AI名字已设置为: ${aiName}`,
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('设置AI名字失败:', error);
      return false;
    }
  }

  // 设置用户昵称
  async setUserNickname(userNickname) {
    try {
      if (!userNickname || userNickname.trim() === '') {
        throw new Error('用户昵称不能为空');
      }
      
      await this.saveSettings({ userNickname: userNickname.trim() });
      
      console.log('用户昵称已设置为:', userNickname);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `用户昵称已设置为: ${userNickname}`,
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('设置用户昵称失败:', error);
      return false;
    }
  }

  // 设置语言
  async setLanguage(language) {
    try {
      // 验证语言参数
      if (!['zh', 'en'].includes(language)) {
        throw new Error('不支持的语言，仅支持 zh (中文) 或 en (英文)');
      }
      
      await this.saveSettings({ language });
      
      console.log('语言已设置为:', language === 'zh' ? '中文' : '英文');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `语言已设置为: ${language === 'zh' ? '中文' : '英文'}`,
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('设置语言失败:', error);
      return false;
    }
  }

  // 更新设置
  async updateSettings(newSettings) {
    try {
      await this.saveSettings(newSettings);
      
      console.log('语音唤醒设置已更新:', newSettings);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音唤醒设置已更新',
        source: 'VoiceWakeService',
      }));
      
      return true;
    } catch (error) {
      console.error('更新语音唤醒设置失败:', error);
      return false;
    }
  }

  // 获取当前设置
  getSettings() {
    return this.settings;
  }

  // 检查服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isWakeEnabled: this.isWakeEnabled,
        isListening: this.isListening,
        settings: this.settings,
        performanceStats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isWakeEnabled: false,
        isListening: false,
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
      wakeCommandsDetected: 0,
      falsePositives: 0,
      wakeSuccessRate: 0,
      errorCount: 0,
    };
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止监听
      if (this.isListening && this.currentRecording) {
        await this.currentRecording.stopAndUnloadAsync();
        this.isListening = false;
        this.currentRecording = null;
      }
      
      console.log('语音唤醒服务资源已清理');
    } catch (error) {
      console.error('清理语音唤醒服务资源失败:', error);
    }
  }
}

// 导出单例
export const voiceWakeService = new VoiceWakeService();
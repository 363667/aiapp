import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import { store } from '../store';
import {
  setIsListening,
  setIsProcessing,
  setWakeWordDetected,
  setLastCommand,
  setIsSpeaking,
} from '../store/slices/voiceSlice';
import { addLog } from '../store/slices/devSlice';

export class VoiceService {
  constructor() {
    this.isInitialized = false;
    this.recording = null;
    this.sound = null;
    this.isRecording = false;
    this.isProcessing = false;
    this.wakeWordModel = null;
    this.commandModel = null;
    this.wakeWordDetectionInterval = null;
    this.lastAudioData = null;
  }

  async initialize() {
    try {
      console.log('初始化语音服务...');
      
      // 请求音频权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.error('音频权限被拒绝');
        throw new Error('音频权限被拒绝');
      }
      
      // 设置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
      
      // 创建模型目录
      const modelDir = `${FileSystem.documentDirectory}models/`;
      const dirInfo = await FileSystem.getInfoAsync(modelDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(modelDir, { intermediates: true });
      }
      
      // 模拟加载唤醒词模型
      this.wakeWordModel = {
        detect: this.simulateWakeWordDetection.bind(this),
      };
      
      // 模拟加载命令识别模型
      this.commandModel = {
        recognize: this.simulateCommandRecognition.bind(this),
      };
      
      this.isInitialized = true;
      console.log('语音服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '语音服务初始化完成',
        source: 'VoiceService',
      }));
      
      return true;
    } catch (error) {
      console.error('语音服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `语音服务初始化失败: ${error.message}`,
        source: 'VoiceService',
      }));
      
      return false;
    }
  }

  async startWakeWordDetection() {
    if (!this.isInitialized) {
      throw new Error('语音服务未初始化');
    }
    
    try {
      console.log('开始唤醒词检测...');
      
      // 创建新的录音实例
      this.recording = new Audio.Recording();
      
      // 准备录音
      await this.recording.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      // 开始录音
      await this.recording.startAsync();
      this.isRecording = true;
      
      // 更新Redux状态
      store.dispatch(setIsListening(true));
      
      // 设置定时检测唤醒词
      this.wakeWordDetectionInterval = setInterval(
        this.detectWakeWord.bind(this),
        1000 // 每秒检测一次
      );
      
      console.log('唤醒词检测已启动');
    } catch (error) {
      console.error('启动唤醒词检测失败:', error);
      this.stopWakeWordDetection();
      throw error;
    }
  }

  async stopWakeWordDetection() {
    try {
      if (this.wakeWordDetectionInterval) {
        clearInterval(this.wakeWordDetectionInterval);
        this.wakeWordDetectionInterval = null;
      }
      
      if (this.recording && this.isRecording) {
        await this.recording.stopAndUnloadAsync();
        this.recording = null;
        this.isRecording = false;
      }
      
      // 更新Redux状态
      store.dispatch(setIsListening(false));
      
      console.log('唤醒词检测已停止');
    } catch (error) {
      console.error('停止唤醒词检测失败:', error);
    }
  }

  async detectWakeWord() {
    if (!this.recording || !this.isRecording) return;
    
    try {
      // 获取录音状态
      const status = await this.recording.getStatusAsync();
      
      if (status.isRecording) {
        // 在实际应用中，这里会获取音频数据并传递给模型
        // 这里使用模拟数据
        const audioData = this.lastAudioData || new Float32Array(16000);
        
        // 使用模型检测唤醒词
        const detected = await this.wakeWordModel.detect(audioData);
        
        if (detected) {
          console.log('检测到唤醒词！');
          
          // 更新Redux状态
          store.dispatch(setWakeWordDetected(true));
          
          // 停止唤醒词检测
          await this.stopWakeWordDetection();
          
          // 开始命令识别
          setTimeout(() => {
            this.startCommandRecognition();
          }, 500);
        }
      }
    } catch (error) {
      console.error('检测唤醒词失败:', error);
    }
  }

  async startCommandRecognition() {
    try {
      console.log('开始命令识别...');
      
      // 更新Redux状态
      store.dispatch(setIsProcessing(true));
      
      // 创建新的录音实例
      this.recording = new Audio.Recording();
      
      // 准备录音
      await this.recording.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      // 开始录音
      await this.recording.startAsync();
      this.isRecording = true;
      
      // 录音3秒后停止
      setTimeout(async () => {
        await this.processCommand();
      }, 3000);
      
      console.log('命令识别已启动，请说话...');
    } catch (error) {
      console.error('启动命令识别失败:', error);
      store.dispatch(setIsProcessing(false));
      throw error;
    }
  }

  async processCommand() {
    try {
      if (!this.recording || !this.isRecording) return;
      
      // 停止录音
      await this.recording.stopAndUnloadAsync();
      const uri = this.recording.getURI();
      this.recording = null;
      this.isRecording = false;
      
      console.log('正在处理命令...');
      
      // 在实际应用中，这里会处理录音文件并进行语音识别
      // 这里使用模拟识别
      const command = await this.commandModel.recognize(uri);
      
      // 更新Redux状态
      store.dispatch(setLastCommand(command));
      store.dispatch(setIsProcessing(false));
      store.dispatch(setWakeWordDetected(false));
      
      console.log(`识别到命令: ${command}`);
      
      // 处理识别到的命令
      await this.handleCommand(command);
      
      // 删除临时录音文件
      if (uri) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
      
      // 重新开始唤醒词检测
      setTimeout(() => {
        this.startWakeWordDetection();
      }, 1000);
    } catch (error) {
      console.error('处理命令失败:', error);
      store.dispatch(setIsProcessing(false));
      store.dispatch(setWakeWordDetected(false));
      
      // 重新开始唤醒词检测
      setTimeout(() => {
        this.startWakeWordDetection();
      }, 1000);
    }
  }

  async handleCommand(command) {
    try {
      // 简单的命令处理逻辑
      let response = '';
      
      if (command.includes('打开') && command.includes('应用')) {
        const appName = command.replace('打开', '').replace('应用', '').trim();
        response = `正在打开${appName}应用`;
        // 实际应用中会调用deviceService.openApp(appName)
      } else if (command.includes('设置') || command.includes('配置')) {
        response = '正在打开设置页面';
        // 实际应用中会导航到设置页面
      } else if (command.includes('你好') || command.includes('早上好') || command.includes('下午好') || command.includes('晚上好')) {
        response = '你好！有什么可以帮你的吗？';
      } else if (command.includes('再见') || command.includes('拜拜')) {
        response = '再见！有需要随时叫我。';
      } else {
        response = `我理解你的命令是：${command}。我会尽力帮助你。`;
      }
      
      // 语音合成响应
      await this.speak(response);
    } catch (error) {
      console.error('处理命令失败:', error);
    }
  }

  async speak(text) {
    try {
      console.log(`正在朗读: ${text}`);
      
      // 更新Redux状态
      store.dispatch(setIsSpeaking(true));
      
      // 使用expo-speech进行文本到语音转换
      await Speech.speak(text, {
        language: 'zh-CN',
        pitch: 1.0,
        rate: 0.9,
        onDone: () => {
          this.stopSpeaking();
        },
        onError: (error) => {
          console.error('语音合成失败:', error);
          this.stopSpeaking();
        },
      });
    } catch (error) {
      console.error('语音合成失败:', error);
      store.dispatch(setIsSpeaking(false));
    }
  }

  async stopSpeaking() {
    try {
      // 停止expo-speech的语音合成
      await Speech.stop();
      
      // 清理旧的sound对象（如果存在）
      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
      }
      
      // 更新Redux状态
      store.dispatch(setIsSpeaking(false));
      
      console.log('语音合成已停止');
    } catch (error) {
      console.error('停止语音合成失败:', error);
    }
  }

  // 模拟唤醒词检测（实际应用中会使用真实模型）
  async simulateWakeWordDetection(audioData) {
    // 模拟10%的概率检测到唤醒词
    const random = Math.random();
    return random < 0.1;
  }

  // 模拟命令识别（实际应用中会使用真实模型）
  async simulateCommandRecognition(audioUri) {
    // 模拟一些可能的命令
    const commands = [
      '打开微信应用',
      '打开设置',
      '你好',
      '再见',
      '帮我拍照',
      '播放音乐',
      '停止播放',
      '设置闹钟',
      '天气怎么样',
      '打开浏览器',
    ];
    
    // 随机选择一个命令
    const randomIndex = Math.floor(Math.random() * commands.length);
    return commands[randomIndex];
  }

  // 清理资源
  async cleanup() {
    try {
      await this.stopWakeWordDetection();
      await this.stopSpeaking();
      
      if (this.sound) {
        await this.sound.unloadAsync();
        this.sound = null;
      }
      
      console.log('语音服务资源已清理');
    } catch (error) {
      console.error('清理语音服务资源失败:', error);
    }
  }
}
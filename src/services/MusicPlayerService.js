import { Platform, Alert, Dimensions } from 'react-native';
import { Audio } from 'expo-av';
import * as MediaLibrary from 'expo-media-library';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import { voiceWakeService } from './VoiceWakeService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export class MusicPlayerService {
  constructor() {
    this.isInitialized = false;
    this.isPlaying = false;
    this.currentSound = null;
    this.currentTrack = null;
    this.queue = [];
    this.settings = {
      enabled: true,
      volume: 0.8,
      isMuted: false,
      repeatMode: 'none', // none, one, all
      shuffle: false,
      currentSource: 'local', // local, online, ai
      aiVoiceId: 'default',
      aiSingingStyle: 'pop',
    };
    this.performanceStats = {
      tracksPlayed: 0,
      playTime: 0,
      sourceSwitches: 0,
      aiSongsGenerated: 0,
      errorCount: 0,
    };
  }

  async initialize() {
    try {
      console.log('初始化音乐播放服务...');
      
      // 配置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        staysActiveInBackground: true,
        playThroughEarpieceAndroid: false,
      });
      
      // 加载设置
      await this.loadSettings();
      
      // 请求权限
      await this.requestPermissions();
      
      this.isInitialized = true;
      console.log('音乐播放服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '音乐播放服务初始化完成',
        source: 'MusicPlayerService',
      }));
      
      return true;
    } catch (error) {
      console.error('音乐播放服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `音乐播放服务初始化失败: ${error.message}`,
        source: 'MusicPlayerService',
      }));
      
      return false;
    }
  }

  async loadSettings() {
    try {
      const settingsJson = await AsyncStorage.getItem('musicPlayerSettings');
      
      if (settingsJson) {
        this.settings = { ...this.settings, ...JSON.parse(settingsJson) };
      }
      
      return this.settings;
    } catch (error) {
      console.error('加载音乐播放设置失败:', error);
      return this.settings;
    }
  }

  async saveSettings(settings) {
    try {
      this.settings = { ...this.settings, ...settings };
      
      await AsyncStorage.setItem('musicPlayerSettings', JSON.stringify(this.settings));
      
      console.log('音乐播放设置保存成功');
      
      return true;
    } catch (error) {
      console.error('保存音乐播放设置失败:', error);
      return false;
    }
  }

  async requestPermissions() {
    try {
      // 请求媒体库权限
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('未获得媒体库权限');
      }
      
      return true;
    } catch (error) {
      console.error('请求权限失败:', error);
      return false;
    }
  }

  // 播放音乐
  async playMusic(track) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      console.log(`播放音乐: ${track.title}`);
      
      // 停止当前播放的音乐
      if (this.currentSound) {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
      }
      
      // 创建新的音频实例
      const { sound } = await Audio.Sound.createAsync(
        { uri: track.uri },
        { shouldPlay: true, volume: this.settings.volume },
        this.onPlaybackStatusUpdate.bind(this)
      );
      
      this.currentSound = sound;
      this.currentTrack = track;
      this.isPlaying = true;
      
      this.performanceStats.tracksPlayed++;
      
      console.log('音乐播放开始');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `音乐播放开始: ${track.title}`,
        source: 'MusicPlayerService',
      }));
      
      return true;
    } catch (error) {
      console.error('播放音乐失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 暂停音乐
  async pauseMusic() {
    try {
      if (this.currentSound && this.isPlaying) {
        await this.currentSound.pauseAsync();
        this.isPlaying = false;
        console.log('音乐暂停');
        return true;
      }
      return false;
    } catch (error) {
      console.error('暂停音乐失败:', error);
      return false;
    }
  }

  // 恢复播放
  async resumeMusic() {
    try {
      if (this.currentSound && !this.isPlaying) {
        await this.currentSound.playAsync();
        this.isPlaying = true;
        console.log('音乐恢复播放');
        return true;
      }
      return false;
    } catch (error) {
      console.error('恢复播放失败:', error);
      return false;
    }
  }

  // 停止音乐
  async stopMusic() {
    try {
      if (this.currentSound) {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
        this.currentSound = null;
        this.currentTrack = null;
        this.isPlaying = false;
        console.log('音乐停止');
        return true;
      }
      return false;
    } catch (error) {
      console.error('停止音乐失败:', error);
      return false;
    }
  }

  // 设置音量
  async setVolume(volume) {
    try {
      this.settings.volume = volume;
      await this.saveSettings({ volume });
      
      if (this.currentSound) {
        await this.currentSound.setVolumeAsync(volume);
      }
      
      console.log(`音量设置为: ${volume}`);
      return true;
    } catch (error) {
      console.error('设置音量失败:', error);
      return false;
    }
  }

  // 切换音源
  async switchSource(source) {
    try {
      this.settings.currentSource = source;
      await this.saveSettings({ currentSource: source });
      
      this.performanceStats.sourceSwitches++;
      
      console.log(`音源切换为: ${source}`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `音源切换为: ${source}`,
        source: 'MusicPlayerService',
      }));
      
      return true;
    } catch (error) {
      console.error('切换音源失败:', error);
      return false;
    }
  }

  // AI唱歌
  async aiSing(song, lyrics) {
    try {
      console.log(`AI唱歌: ${song}`);
      
      // 生成AI唱歌音频
      const aiSong = await this.generateAISong(song, lyrics);
      
      // 播放生成的歌曲
      await this.playMusic(aiSong);
      
      this.performanceStats.aiSongsGenerated++;
      
      console.log('AI唱歌开始');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `AI唱歌开始: ${song}`,
        source: 'MusicPlayerService',
      }));
      
      return true;
    } catch (error) {
      console.error('AI唱歌失败:', error);
      this.performanceStats.errorCount++;
      return false;
    }
  }

  // 生成AI歌曲
  async generateAISong(song, lyrics) {
    try {
      // 这里模拟AI生成歌曲的过程
      // 实际应用中，这里应该调用AI模型生成歌曲
      
      const aiSong = {
        id: Date.now().toString(),
        title: song,
        artist: 'AI Singer',
        album: 'AI Generated',
        uri: 'https://example.com/ai_song.mp3', // 模拟URL
        duration: 180, // 3分钟
        genre: this.settings.aiSingingStyle,
        isAIGenerated: true,
        lyrics: lyrics,
      };
      
      console.log('AI歌曲生成完成');
      return aiSong;
    } catch (error) {
      console.error('生成AI歌曲失败:', error);
      throw error;
    }
  }

  // 获取本地音乐
  async getLocalMusic() {
    try {
      if (Platform.OS === 'web') {
        // Web平台不支持访问本地音乐
        return [];
      }
      
      // 获取媒体库中的音频文件
      const { assets } = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.audio,
        first: 100,
      });
      
      const musicList = assets.map(asset => ({
        id: asset.id,
        title: asset.filename,
        artist: 'Unknown',
        album: 'Local Music',
        uri: asset.uri,
        duration: asset.duration || 0,
        genre: 'Unknown',
        isLocal: true,
      }));
      
      return musicList;
    } catch (error) {
      console.error('获取本地音乐失败:', error);
      return [];
    }
  }

  // 获取在线音乐
  async getOnlineMusic(query) {
    try {
      // 这里模拟获取在线音乐的过程
      // 实际应用中，这里应该调用音乐API
      
      const onlineMusic = [
        {
          id: '1',
          title: 'Happy Day',
          artist: 'Online Artist',
          album: 'Online Album',
          uri: 'https://example.com/happy_day.mp3',
          duration: 180,
          genre: 'Pop',
          isOnline: true,
        },
        {
          id: '2',
          title: 'Sad Night',
          artist: 'Online Artist',
          album: 'Online Album',
          uri: 'https://example.com/sad_night.mp3',
          duration: 200,
          genre: 'Ballad',
          isOnline: true,
        },
        {
          id: '3',
          title: 'Energetic Morning',
          artist: 'Online Artist',
          album: 'Online Album',
          uri: 'https://example.com/energetic_morning.mp3',
          duration: 160,
          genre: 'Electronic',
          isOnline: true,
        },
      ];
      
      return onlineMusic;
    } catch (error) {
      console.error('获取在线音乐失败:', error);
      return [];
    }
  }

  // 播放状态更新回调
  onPlaybackStatusUpdate(status) {
    if (status.isLoaded) {
      if (status.didJustFinish) {
        console.log('音乐播放完成');
        this.isPlaying = false;
        
        // 根据重复模式处理
        if (this.settings.repeatMode === 'one') {
          this.playMusic(this.currentTrack);
        } else if (this.settings.repeatMode === 'all' && this.queue.length > 0) {
          this.playNext();
        }
      }
    }
  }

  // 播放下一首
  async playNext() {
    try {
      if (this.queue.length === 0) {
        console.warn('播放队列为空');
        return false;
      }
      
      let nextTrack;
      
      if (this.settings.shuffle) {
        // 随机播放
        const randomIndex = Math.floor(Math.random() * this.queue.length);
        nextTrack = this.queue[randomIndex];
      } else {
        // 顺序播放
        const currentIndex = this.queue.findIndex(track => track.id === this.currentTrack?.id);
        const nextIndex = (currentIndex + 1) % this.queue.length;
        nextTrack = this.queue[nextIndex];
      }
      
      await this.playMusic(nextTrack);
      return true;
    } catch (error) {
      console.error('播放下一首失败:', error);
      return false;
    }
  }

  // 播放上一首
  async playPrevious() {
    try {
      if (this.queue.length === 0) {
        console.warn('播放队列为空');
        return false;
      }
      
      let previousTrack;
      
      if (this.settings.shuffle) {
        // 随机播放
        const randomIndex = Math.floor(Math.random() * this.queue.length);
        previousTrack = this.queue[randomIndex];
      } else {
        // 顺序播放
        const currentIndex = this.queue.findIndex(track => track.id === this.currentTrack?.id);
        const previousIndex = (currentIndex - 1 + this.queue.length) % this.queue.length;
        previousTrack = this.queue[previousIndex];
      }
      
      await this.playMusic(previousTrack);
      return true;
    } catch (error) {
      console.error('播放上一首失败:', error);
      return false;
    }
  }

  // 添加到播放队列
  async addToQueue(track) {
    try {
      this.queue.push(track);
      console.log(`添加到播放队列: ${track.title}`);
      return true;
    } catch (error) {
      console.error('添加到播放队列失败:', error);
      return false;
    }
  }

  // 清空播放队列
  async clearQueue() {
    try {
      this.queue = [];
      console.log('播放队列已清空');
      return true;
    } catch (error) {
      console.error('清空播放队列失败:', error);
      return false;
    }
  }

  // 获取当前播放状态
  async getPlaybackStatus() {
    try {
      if (!this.currentSound) {
        return {
          isPlaying: false,
          currentTrack: null,
          duration: 0,
          position: 0,
          volume: this.settings.volume,
        };
      }
      
      const status = await this.currentSound.getStatusAsync();
      
      if (status.isLoaded) {
        return {
          isPlaying: status.isPlaying,
          currentTrack: this.currentTrack,
          duration: status.durationMillis || 0,
          position: status.positionMillis || 0,
          volume: status.volume || this.settings.volume,
        };
      } else {
        return {
          isPlaying: false,
          currentTrack: this.currentTrack,
          duration: 0,
          position: 0,
          volume: this.settings.volume,
        };
      }
    } catch (error) {
      console.error('获取播放状态失败:', error);
      return {
        isPlaying: false,
        currentTrack: null,
        duration: 0,
        position: 0,
        volume: this.settings.volume,
      };
    }
  }

  // 获取服务状态
  async checkServiceStatus() {
    try {
      return {
        isInitialized: this.isInitialized,
        isPlaying: this.isPlaying,
        currentTrack: this.currentTrack,
        queueLength: this.queue.length,
        settings: this.settings,
        stats: this.performanceStats,
      };
    } catch (error) {
      console.error('检查服务状态失败:', error);
      return {
        isInitialized: false,
        isPlaying: false,
        currentTrack: null,
        queueLength: 0,
        settings: this.settings,
        stats: this.performanceStats,
      };
    }
  }

  // 清理资源
  async cleanup() {
    try {
      if (this.currentSound) {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
        this.currentSound = null;
      }
      
      this.isPlaying = false;
      this.currentTrack = null;
      this.queue = [];
      
      console.log('音乐播放服务资源已清理');
    } catch (error) {
      console.error('清理音乐播放服务资源失败:', error);
    }
  }
}

// 导出单例
export const musicPlayerService = new MusicPlayerService();

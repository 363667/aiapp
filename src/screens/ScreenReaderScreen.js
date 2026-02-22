import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { screenReaderService } from '../services';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

export default function ScreenReaderScreen({ navigation }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceOptions, setVoiceOptions] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState('zh-CN');
  const [speechRate, setSpeechRate] = useState(0.9);
  const [pitch, setPitch] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [textToSpeak, setTextToSpeak] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadVoiceOptions();
    updateSpeakingStatus();
  }, []);

  const loadVoiceOptions = async () => {
    try {
      const status = screenReaderService.getSpeakingStatus();
      setVoiceOptions(status.voiceOptions);
      setSelectedVoice(status.voiceOptions[0]?.id || 'zh-CN');
    } catch (error) {
      console.error('加载语音选项失败:', error);
      store.dispatch(addLog({
        level: 'error',
        message: `加载语音选项失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    }
  };

  const updateSpeakingStatus = async () => {
    try {
      const status = screenReaderService.getSpeakingStatus();
      setIsSpeaking(status.speaking);
    } catch (error) {
      console.error('更新朗读状态失败:', error);
    }
  };

  const handleSpeak = async () => {
    if (!textToSpeak || textToSpeak.trim() === '') {
      Alert.alert('提示', '请输入要朗读的文本');
      return;
    }

    try {
      setIsLoading(true);
      const success = await screenReaderService.speak(textToSpeak, {
        language: selectedVoice,
        rate: speechRate,
        pitch: pitch,
        volume: volume,
      });
      if (success) {
        setIsSpeaking(true);
        store.dispatch(addLog({
          level: 'info',
          message: `开始朗读文本: ${textToSpeak.substring(0, 50)}${textToSpeak.length > 50 ? '...' : ''}`,
          source: 'ScreenReaderScreen',
        }));
      }
    } catch (error) {
      console.error('朗读文本失败:', error);
      Alert.alert('错误', `朗读文本失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `朗读文本失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStop = async () => {
    try {
      setIsLoading(true);
      const success = await screenReaderService.stop();
      if (success) {
        setIsSpeaking(false);
        store.dispatch(addLog({
          level: 'info',
          message: '停止朗读',
          source: 'ScreenReaderScreen',
        }));
      }
    } catch (error) {
      console.error('停止朗读失败:', error);
      Alert.alert('错误', `停止朗读失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `停止朗读失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePause = async () => {
    try {
      setIsLoading(true);
      const success = await screenReaderService.pause();
      if (success) {
        setIsSpeaking(false);
        store.dispatch(addLog({
          level: 'info',
          message: '暂停朗读',
          source: 'ScreenReaderScreen',
        }));
      }
    } catch (error) {
      console.error('暂停朗读失败:', error);
      Alert.alert('错误', `暂停朗读失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `暂停朗读失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResume = async () => {
    try {
      setIsLoading(true);
      const success = await screenReaderService.resume();
      if (success) {
        setIsSpeaking(true);
        store.dispatch(addLog({
          level: 'info',
          message: '继续朗读',
          source: 'ScreenReaderScreen',
        }));
      }
    } catch (error) {
      console.error('继续朗读失败:', error);
      Alert.alert('错误', `继续朗读失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `继续朗读失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReadClipboard = async () => {
    try {
      setIsLoading(true);
      const success = await screenReaderService.readClipboardContent();
      if (success) {
        setIsSpeaking(true);
        store.dispatch(addLog({
          level: 'info',
          message: '开始朗读剪贴板内容',
          source: 'ScreenReaderScreen',
        }));
      } else {
        Alert.alert('提示', '剪贴板内容为空');
      }
    } catch (error) {
      console.error('朗读剪贴板内容失败:', error);
      Alert.alert('错误', `朗读剪贴板内容失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `朗读剪贴板内容失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReadScreen = async () => {
    try {
      setIsLoading(true);
      // 这里需要获取当前屏幕的内容
      // 实际项目中，需要使用平台特定的API获取屏幕内容
      // 这里使用模拟的屏幕内容
      const screenContent = {
        title: '屏幕朗读测试',
        text: '这是一个屏幕朗读功能的测试。屏幕朗读服务可以帮助视障用户使用应用程序。',
        buttons: [
          { text: '按钮1' },
          { text: '按钮2' },
        ],
      };
      
      const success = await screenReaderService.readScreenContent(screenContent);
      if (success) {
        setIsSpeaking(true);
        store.dispatch(addLog({
          level: 'info',
          message: '开始朗读屏幕内容',
          source: 'ScreenReaderScreen',
        }));
      } else {
        Alert.alert('提示', '屏幕内容为空');
      }
    } catch (error) {
      console.error('朗读屏幕内容失败:', error);
      Alert.alert('错误', `朗读屏幕内容失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `朗读屏幕内容失败: ${error.message}`,
        source: 'ScreenReaderScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const renderVoiceOption = (voice) => {
    return (
      <TouchableOpacity
        key={voice.id}
        style={[
          styles.voiceOption,
          selectedVoice === voice.id && styles.voiceOptionSelected,
        ]}
        onPress={() => setSelectedVoice(voice.id)}
      >
        <Text
          style={[
            styles.voiceOptionText,
            selectedVoice === voice.id && styles.voiceOptionTextSelected,
          ]}
        >
          {voice.name}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>屏幕朗读</Text>

      {/* 文本输入区域 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>文本朗读</Text>
        <TextInput
          style={styles.textInput}
          value={textToSpeak}
          onChangeText={setTextToSpeak}
          placeholder="请输入要朗读的文本"
          multiline
          numberOfLines={4}
        />
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton, isLoading && styles.disabledButton]}
            onPress={handleSpeak}
            disabled={isLoading}
          >
            <Ionicons name="volume-high-outline" size={20} color="#fff" />
            <Text style={styles.primaryButtonText}>朗读</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, isLoading && styles.disabledButton]}
            onPress={handleStop}
            disabled={isLoading || !isSpeaking}
          >
            <Ionicons name="stop-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>停止</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, isLoading && styles.disabledButton]}
            onPress={isSpeaking ? handlePause : handleResume}
            disabled={isLoading}
          >
            <Ionicons name={isSpeaking ? "pause-outline" : "play-outline"} size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>{isSpeaking ? '暂停' : '继续'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 快捷操作 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>快捷操作</Text>
        <TouchableOpacity
          style={[styles.quickActionButton, isLoading && styles.disabledButton]}
          onPress={handleReadClipboard}
          disabled={isLoading}
        >
          <Ionicons name="clipboard-outline" size={24} color="#007AFF" />
          <Text style={styles.quickActionButtonText}>朗读剪贴板</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickActionButton, isLoading && styles.disabledButton]}
          onPress={handleReadScreen}
          disabled={isLoading}
        >
          <Ionicons name="phone-portrait-outline" size={24} color="#007AFF" />
          <Text style={styles.quickActionButtonText}>朗读屏幕内容</Text>
        </TouchableOpacity>
      </View>

      {/* 语音设置 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>语音设置</Text>
        
        {/* 语音选择 */}
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>语音选择</Text>
          <View style={styles.voiceOptionsContainer}>
            {voiceOptions.map(renderVoiceOption)}
          </View>
        </View>
        
        {/* 语速调节 */}
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>语速: {speechRate.toFixed(1)}x</Text>
          <View style={styles.sliderContainer}>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setSpeechRate(Math.max(0.1, speechRate - 0.1))}
            >
              <Text style={styles.sliderButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.slider}>
              <View
                style={[
                  styles.sliderFill,
                  { width: `${(speechRate / 2) * 100}%` },
                ]}
              />
            </View>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setSpeechRate(Math.min(2.0, speechRate + 0.1))}
            >
              <Text style={styles.sliderButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 音调调节 */}
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>音调: {pitch.toFixed(1)}x</Text>
          <View style={styles.sliderContainer}>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setPitch(Math.max(0.5, pitch - 0.1))}
            >
              <Text style={styles.sliderButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.slider}>
              <View
                style={[
                  styles.sliderFill,
                  { width: `${((pitch - 0.5) / 1.5) * 100}%` },
                ]}
              />
            </View>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setPitch(Math.min(2.0, pitch + 0.1))}
            >
              <Text style={styles.sliderButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 音量调节 */}
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>音量: {volume.toFixed(1)}x</Text>
          <View style={styles.sliderContainer}>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setVolume(Math.max(0, volume - 0.1))}
            >
              <Text style={styles.sliderButtonText}>-</Text>
            </TouchableOpacity>
            <View style={styles.slider}>
              <View
                style={[
                  styles.sliderFill,
                  { width: `${volume * 100}%` },
                ]}
              />
            </View>
            <TouchableOpacity
              style={styles.sliderButton}
              onPress={() => setVolume(Math.min(1, volume + 0.1))}
            >
              <Text style={styles.sliderButtonText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 状态显示 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>当前状态</Text>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>朗读状态:</Text>
          <Text style={[styles.statusValue, isSpeaking && styles.statusValueActive]}>
            {isSpeaking ? '正在朗读' : '未朗读'}
          </Text>
        </View>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>选中语音:</Text>
          <Text style={styles.statusValue}>
            {voiceOptions.find(v => v.id === selectedVoice)?.name || selectedVoice}
          </Text>
        </View>
      </View>

      {/* 加载指示器 */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>处理中...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    margin: 20,
    marginBottom: 10,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 30,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 15,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#F5F5F5',
    flex: 1,
    marginHorizontal: 5,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  actionButtonText: {
    color: '#007AFF',
    fontSize: 16,
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    marginBottom: 10,
  },
  quickActionButtonText: {
    color: '#007AFF',
    fontSize: 16,
    marginLeft: 12,
  },
  settingItem: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 10,
  },
  voiceOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  voiceOption: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    marginRight: 10,
    marginBottom: 10,
  },
  voiceOptionSelected: {
    backgroundColor: '#007AFF',
  },
  voiceOptionText: {
    fontSize: 14,
    color: '#333',
  },
  voiceOptionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slider: {
    flex: 1,
    height: 40,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 20,
  },
  sliderButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sliderButtonText: {
    fontSize: 20,
    color: '#007AFF',
    fontWeight: '600',
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statusLabel: {
    fontSize: 16,
    color: '#666',
  },
  statusValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  statusValueActive: {
    color: '#4CAF50',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
});

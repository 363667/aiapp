import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  Easing,
  FlatList,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import CommandHistoryItem from '../components/CommandHistoryItem';

import { voiceService, permissionService, databaseService } from '../services';
import {
  setIsListening,
  setIsProcessing,
  setWakeWordDetected,
  setLastCommand,
  clearCommandHistory,
} from '../store/slices/voiceSlice';
import { updateIntimacyLevel } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';



export default function VoiceScreen() {
  const dispatch = useDispatch();
  const [isListening, setLocalIsListening] = useState(false);
  const [commandHistory, setCommandHistory] = useState([]);
  const [volume, setVolume] = useState(0.8);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;

  const settings = useSelector((state) => state.settings);
  const voice = useSelector((state) => state.voice);

  useEffect(() => {
    loadCommandHistory();
    checkPermissions();
  }, []);

  useEffect(() => {
    // 同步Redux状态到本地状态
    setLocalIsListening(voice.isListening);
    
    // 根据状态更新动画
    if (voice.isListening) {
      startPulseAnimation();
      startWaveAnimation();
    } else {
      stopAnimations();
    }
  }, [voice.isListening]);

  const loadCommandHistory = async () => {
    try {
      const history = await databaseService.getCommandHistory(10);
      setCommandHistory(history);
    } catch (error) {
      console.error('加载命令历史失败:', error);
    }
  };

  const checkPermissions = async () => {
    try {
      const hasPermission = await permissionService.checkAndRequestPermission(
        'microphone',
        'record',
        'voice_control'
      );
      
      if (!hasPermission) {
        Alert.alert(
          '需要麦克风权限',
          '请在设置中允许应用访问麦克风，以使用语音控制功能。',
          [
            { text: '取消', style: 'cancel' },
            { text: '去设置', onPress: () => permissionService.openSettings('microphone') },
          ]
        );
      }
    } catch (error) {
      console.error('检查麦克风权限失败:', error);
    }
  };

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const startWaveAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopAnimations = () => {
    pulseAnim.stopAnimation();
    waveAnim.stopAnimation();
    pulseAnim.setValue(1);
    waveAnim.setValue(0);
  };

  const toggleListening = async () => {
    try {
      if (isListening) {
        await stopListening();
      } else {
        await startListening();
      }
    } catch (error) {
      console.error('切换监听状态失败:', error);
      Alert.alert('错误', '无法启动语音监听，请检查麦克风权限。');
    }
  };

  const startListening = async () => {
    try {
      // 检查权限
      const hasPermission = await permissionService.checkAndRequestPermission(
        'microphone',
        'record',
        'voice_control'
      );
      
      if (!hasPermission) {
        Alert.alert(
          '需要麦克风权限',
          '请在设置中允许应用访问麦克风，以使用语音控制功能。',
          [
            { text: '取消', style: 'cancel' },
            { text: '去设置', onPress: () => permissionService.openSettings('microphone') },
          ]
        );
        return;
      }
      
      // 开始监听
      await voiceService.startWakeWordDetection();
      
      // 记录使用统计
      await databaseService.updateUsageStats('voice_control');
      
      // 增加亲密度
      dispatch(updateIntimacyLevel(0.05));
      
      console.log('开始语音监听');
    } catch (error) {
      console.error('开始语音监听失败:', error);
      throw error;
    }
  };

  const stopListening = async () => {
    try {
      await voiceService.stopWakeWordDetection();
      console.log('停止语音监听');
    } catch (error) {
      console.error('停止语音监听失败:', error);
      throw error;
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      '清除历史记录',
      '确定要清除所有命令历史记录吗？',
      [
        { text: '取消', style: 'cancel' },
        { 
          text: '确定', 
          style: 'destructive',
          onPress: async () => {
            try {
              await databaseService.clearCommandHistory();
              setCommandHistory([]);
              dispatch(clearCommandHistory());
            } catch (error) {
              console.error('清除命令历史失败:', error);
            }
          }
        },
      ]
    );
  };

  const handleTestCommand = async () => {
    try {
      // 模拟一个测试命令
      const testCommand = '打开微信应用';
      dispatch(setLastCommand(testCommand));
      
      // 保存到命令历史
      await databaseService.saveCommand(testCommand, true);
      
      // 重新加载命令历史
      await loadCommandHistory();
      
      // 生成响应
      const response = personalizationService.generateResponse(testCommand);
      
      // 语音合成响应
      await voiceService.speak(response);
    } catch (error) {
      console.error('测试命令失败:', error);
    }
  };

  const renderWave = () => {
    const waveWidth = 4;
    const waveHeight = 30;
    const waveCount = 7;
    const waves = [];
    
    for (let i = 0; i < waveCount; i++) {
      const animatedHeight = waveAnim.interpolate({
        inputRange: [0, 0.25, 0.5, 0.75, 1],
        outputRange: [
          waveHeight * 0.3,
          waveHeight * (0.8 + Math.sin((i / waveCount) * Math.PI * 2) * 0.3),
          waveHeight * 0.3,
          waveHeight * (0.6 + Math.sin((i / waveCount) * Math.PI * 2) * 0.2),
          waveHeight * 0.3,
        ],
      });
      
      const animatedOpacity = waveAnim.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0.3, 0.8, 0.3],
      });
      
      waves.push(
        <Animated.View
          key={i}
          style={[
            styles.wave,
            {
              width: waveWidth,
              height: animatedHeight,
              marginHorizontal: 2,
              opacity: animatedOpacity,
              backgroundColor: i % 2 === 0 ? '#007AFF' : '#4DA3FF',
            },
          ]}
        />
      );
    }
    
    return waves;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* 语音控制区域 */}
        <View style={styles.controlSection}>
          <Text style={styles.sectionTitle}>语音控制</Text>
          
          <View style={styles.voiceControlContainer}>
            {/* 波形动画 */}
            {isListening && (
              <View style={styles.waveContainer}>
                {renderWave()}
              </View>
            )}
            
            {/* 中央按钮 */}
            <TouchableOpacity
              style={styles.voiceButton}
              onPress={toggleListening}
              activeOpacity={0.8}
              disabled={voice.isProcessing}
            >
              <Animated.View
                style={[
                  styles.voiceButtonInner,
                  {
                    transform: [{ scale: pulseAnim }],
                    backgroundColor: isListening ? '#F44336' : '#007AFF',
                  },
                ]}
              >
                <Ionicons
                  name={isListening ? 'stop' : 'mic'}
                  size={48}
                  color="#fff"
                />
              </Animated.View>
            </TouchableOpacity>
            
            {/* 状态文本 */}
            <Text style={styles.statusText}>
              {voice.isProcessing
                ? '正在处理...'
                : voice.wakeWordDetected
                ? '请说出您的命令'
                : isListening
                ? `正在监听"${settings.wakeWord}"...`
                : '点击开始监听'}
            </Text>
          </View>
          
          {/* 最近命令 */}
          {voice.lastCommand && (
            <View style={styles.lastCommandContainer}>
              <Text style={styles.lastCommandLabel}>最近命令:</Text>
              <Text style={styles.lastCommandText}>{voice.lastCommand}</Text>
            </View>
          )}
          
          {/* 测试按钮（仅用于演示） */}
          <TouchableOpacity
            style={styles.testButton}
            onPress={handleTestCommand}
            activeOpacity={0.7}
          >
            <Text style={styles.testButtonText}>测试命令</Text>
          </TouchableOpacity>
        </View>
        
        {/* 命令历史 */}
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>命令历史</Text>
            <TouchableOpacity onPress={handleClearHistory}>
              <Text style={styles.clearButton}>清除</Text>
            </TouchableOpacity>
          </View>
          
          {commandHistory.length > 0 ? (
            <FlatList
              data={commandHistory}
              keyExtractor={(item, index) => index.toString()}
              style={styles.historyList}
              renderItem={({ item }) => (
                <CommandHistoryItem item={item} />
              )}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <Text style={styles.emptyHistory}>暂无命令历史</Text>
          )}
        </View>
        
        {/* 语音设置 */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>语音设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>唤醒词</Text>
            <View style={styles.wakeWordContainer}>
              <Text style={styles.wakeWordText}>{settings.wakeWord}</Text>
              <TouchableOpacity style={styles.changeButton}>
                <Text style={styles.changeButtonText}>更改</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>音量</Text>
            <View style={styles.volumeContainer}>
              <Ionicons name="volume-low" size={20} color="#666" />
              <View style={styles.volumeSlider}>
                <View
                  style={[
                    styles.volumeSliderFill,
                    { width: `${volume * 100}%` },
                  ]}
                />
              </View>
              <Ionicons name="volume-high" size={20} color="#666" />
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>语音速度</Text>
            <View style={styles.speedContainer}>
              <Text style={styles.speedText}>{settings.speechRate.toFixed(1)}x</Text>
              <View style={styles.speedButtons}>
                <TouchableOpacity
                  style={styles.speedButton}
                  onPress={() => setVolume(Math.max(0.1, volume - 0.1))}
                >
                  <Text style={styles.speedButtonText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.speedButton}
                  onPress={() => setVolume(Math.min(1.0, volume + 0.1))}
                >
                  <Text style={styles.speedButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
        
        {/* 语音命令提示 */}
        <View style={styles.tipsSection}>
          <Text style={styles.sectionTitle}>常用命令</Text>
          <View style={styles.tipsList}>
            <Text style={styles.tipItem}>• 打开 [应用名称]</Text>
            <Text style={styles.tipItem}>• 设置闹钟</Text>
            <Text style={styles.tipItem}>• 播放音乐</Text>
            <Text style={styles.tipItem}>• 天气怎么样</Text>
            <Text style={styles.tipItem}>• 帮我拍照</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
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
  controlSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  voiceControlContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    marginBottom: 20,
  },
  wave: {
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  voiceButton: {
    marginBottom: 20,
  },
  voiceButtonInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  statusText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  lastCommandContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  lastCommandLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  lastCommandText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  testButton: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  historySection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  clearButton: {
    fontSize: 14,
    color: '#007AFF',
  },
  historyList: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },

  emptyHistory: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  settingsSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  settingItem: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  wakeWordContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  wakeWordText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  changeButton: {
    padding: 8,
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  changeButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  volumeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volumeSlider: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  volumeSliderFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  speedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speedText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  speedButtons: {
    flexDirection: 'row',
  },
  speedButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  speedButtonText: {
    fontSize: 18,
    color: '#333',
    fontWeight: 'bold',
  },
  tipsSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
  tipsList: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
  },
  tipItem: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
});
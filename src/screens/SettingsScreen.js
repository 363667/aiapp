import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Audio } from 'expo-av';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { personalizationService, permissionService, databaseService, voiceWakeService, loversMessageService, floatingBallService, learningModeService, enhancedAccessibilityService, fileManagerService, appManagerService, musicPlayerService, superHumanLearningService } from '../services';
import {
  updateSettings,
  setAIName,
  setAIGender,
  setRelationship,
  setVoiceId,
  setSpeechRate,
  setPitch,
  setAvatarId,
  setNotificationFrequency,
  setAutoMessageEnabled,
  updatePermissions,
  addFirewallRule,
  removeFirewallRule,
} from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';

export default function SettingsScreen({ navigation }) {
  const dispatch = useDispatch();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  
  const settings = useSelector((state) => state.settings);
  const voice = useSelector((state) => state.voice);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState(null);
  const [recordingStatus, setRecordingStatus] = useState('');
  const [recordedUri, setRecordedUri] = useState(null);

  useEffect(() => {
    // 加载设置
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await personalizationService.loadSettings();
      dispatch(updateSettings(loadedSettings));
    } catch (error) {
      console.error('加载设置失败:', error);
    }
  };

  const handleSaveSettings = async (key, value) => {
    try {
      await personalizationService.saveSettings({ [key]: value });
      dispatch(updateSettings({ [key]: value }));
    } catch (error) {
      console.error('保存设置失败:', error);
      Alert.alert('错误', '保存设置失败，请重试。');
    }
  };

  const handleExportSettings = async () => {
    try {
      setExporting(true);
      
      // 导出设置
      const settingsJson = await personalizationService.exportSettings();
      
      // 创建临时文件
      const fileUri = `${FileSystem.cacheDirectory}ai_assistant_settings.json`;
      await FileSystem.writeAsStringAsync(fileUri, settingsJson, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      // 分享文件
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('错误', '当前设备不支持分享功能。');
      }
    } catch (error) {
      console.error('导出设置失败:', error);
      Alert.alert('错误', '导出设置失败，请重试。');
    } finally {
      setExporting(false);
    }
  };

  const handleResetSettings = () => {
    Alert.alert(
      '重置设置',
      '确定要将所有设置重置为默认值吗？此操作不可撤销。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              await personalizationService.resetSettings();
              const defaultSettings = personalizationService.getDefaultSettings();
              dispatch(updateSettings(defaultSettings));
              Alert.alert('成功', '设置已重置为默认值。');
            } catch (error) {
              console.error('重置设置失败:', error);
              Alert.alert('错误', '重置设置失败，请重试。');
            }
          },
        },
      ]
    );
  };

  const handleAddFirewallRule = () => {
    // 这里应该显示一个表单来添加防火墙规则
    // 简化示例，直接添加一个默认规则
    const newRule = {
      action: 'open_app',
      target: 'com.example.sensitive_app',
      allowed: false,
      description: '阻止打开敏感应用',
    };
    
    dispatch(addFirewallRule(newRule));
    personalizationService.saveFirewallRules();
  };

  const handlePermissionToggle = async (permission, value) => {
    try {
      if (value) {
        const granted = await permissionService.requestPermission(permission);
        if (granted) {
          dispatch(updatePermissions({ [permission]: true }));
        }
      } else {
        // 对于关闭权限，我们不能直接在应用内实现
        // 只能引导用户去系统设置关闭
        Alert.alert(
          '关闭权限',
          `请在系统设置中关闭${getPermissionName(permission)}权限。`,
          [
            { text: '取消', style: 'cancel' },
            {
              text: '去设置',
              onPress: () => permissionService.openSettings(permission),
            },
          ]
        );
      }
    } catch (error) {
      console.error('切换权限状态失败:', error);
    }
  };

  const navigateToAccessibility = () => {
    navigation.navigate('Accessibility');
  };

  // 开始录制唤醒词
  const startRecording = async () => {
    try {
      // 请求麦克风权限
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限提示', '需要麦克风权限才能录制唤醒词');
        return;
      }

      // 配置音频模式
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 开始录制
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(recording);
      setIsRecording(true);
      setRecordingStatus('正在录制...');
      
      console.log('开始录制唤醒词');
    } catch (error) {
      console.error('开始录制失败:', error);
      Alert.alert('错误', '开始录制失败，请重试');
    }
  };

  // 停止录制唤醒词
  const stopRecording = async () => {
    try {
      if (!recording) return;

      setIsRecording(false);
      setRecordingStatus('正在保存...');
      
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      setRecordedUri(uri);
      setRecording(null);
      setRecordingStatus('录制完成');
      
      // 保存录制的唤醒词路径
      await personalizationService.saveSettings({ wakeWordUri: uri });
      
      Alert.alert('成功', '唤醒词录制完成');
      console.log('停止录制唤醒词，保存路径:', uri);
    } catch (error) {
      console.error('停止录制失败:', error);
      Alert.alert('错误', '停止录制失败，请重试');
      setIsRecording(false);
      setRecording(null);
      setRecordingStatus('');
    }
  };

  // 播放录制的唤醒词
  const playRecording = async () => {
    try {
      if (!recordedUri) {
        Alert.alert('提示', '请先录制唤醒词');
        return;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: recordedUri },
        { shouldPlay: true }
      );

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch (error) {
      console.error('播放录制失败:', error);
      Alert.alert('错误', '播放录制失败，请重试');
    }
  };

  const getPermissionName = (permission) => {
    const names = {
      microphone: '麦克风',
      camera: '相机',
      storage: '存储',
      accessibility: '无障碍服务',
      notification: '通知',
      location: '位置',
      contacts: '通讯录',
      phone: '通话记录',
      sms: '短信',
      calendar: '日历',
      reminders: '提醒事项',
    };
    return names[permission] || permission;
  };

  const navigateToDevMode = () => {
    navigation.navigate('DevMode');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* 个性化设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>个性化设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>AI名称</Text>
            <TextInput
              style={styles.textInput}
              value={settings.aiName}
              onChangeText={(text) => handleSaveSettings('aiName', text)}
              placeholder="输入AI名称"
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>AI自定义称呼</Text>
            <TextInput
              style={styles.textInput}
              value={settings.customName || ''}
              onChangeText={(text) => handleSaveSettings('customName', text)}
              placeholder="输入您对AI的专属称呼"
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>AI回应风格</Text>
            <View style={styles.pickerContainer}>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  Alert.alert(
                    '选择AI回应风格',
                    '请选择您喜欢的AI回应风格',
                    [
                      { text: '友好', onPress: () => handleSaveSettings('aiResponseStyle', 'friendly') },
                      { text: '专业', onPress: () => handleSaveSettings('aiResponseStyle', 'professional') },
                      { text: '幽默', onPress: () => handleSaveSettings('aiResponseStyle', 'humorous') },
                      { text: '简洁', onPress: () => handleSaveSettings('aiResponseStyle', 'concise') },
                      { text: '取消', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Text style={styles.pickerButtonText}>
                  {settings.aiResponseStyle === 'friendly' ? '友好' :
                   settings.aiResponseStyle === 'professional' ? '专业' :
                   settings.aiResponseStyle === 'humorous' ? '幽默' :
                   settings.aiResponseStyle === 'concise' ? '简洁' : '友好'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>豆包形象</Text>
            <View style={styles.pickerContainer}>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  Alert.alert(
                    '选择豆包形象',
                    '请选择您喜欢的豆包形象',
                    [
                      { text: '默认形象', onPress: () => handleSaveSettings('doubaoAvatar', 'default') },
                      { text: '可爱风格', onPress: () => handleSaveSettings('doubaoAvatar', 'cute') },
                      { text: '专业风格', onPress: () => handleSaveSettings('doubaoAvatar', 'professional') },
                      { text: '时尚风格', onPress: () => handleSaveSettings('doubaoAvatar', 'fashion') },
                      { text: '取消', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Text style={styles.pickerButtonText}>
                  {settings.doubaoAvatar === 'cute' ? '可爱风格' :
                   settings.doubaoAvatar === 'professional' ? '专业风格' :
                   settings.doubaoAvatar === 'fashion' ? '时尚风格' : '默认形象'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>个性化推荐</Text>
            <Switch
              value={settings.personalizedRecommendations !== false}
              onValueChange={(value) => handleSaveSettings('personalizedRecommendations', value)}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.personalizedRecommendations !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>内容偏好</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  (settings.contentPreference === 'all' || !settings.contentPreference) && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('contentPreference', 'all')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    (settings.contentPreference === 'all' || !settings.contentPreference) && styles.optionButtonTextActive,
                  ]}
                >
                  全部内容
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.contentPreference === 'tech' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('contentPreference', 'tech')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.contentPreference === 'tech' && styles.optionButtonTextActive,
                  ]}
                >
                  科技
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.contentPreference === 'life' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('contentPreference', 'life')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.contentPreference === 'life' && styles.optionButtonTextActive,
                  ]}
                >
                  生活
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.contentPreference === 'creative' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('contentPreference', 'creative')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.contentPreference === 'creative' && styles.optionButtonTextActive,
                  ]}
                >
                  创意
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>字体大小</Text>
            <View style={styles.pickerContainer}>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  Alert.alert(
                    '选择字体大小',
                    '请选择您喜欢的字体大小',
                    [
                      { text: '小', onPress: () => handleSaveSettings('fontSize', 'small') },
                      { text: '中', onPress: () => handleSaveSettings('fontSize', 'medium') },
                      { text: '大', onPress: () => handleSaveSettings('fontSize', 'large') },
                      { text: '取消', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Text style={styles.pickerButtonText}>
                  {settings.fontSize === 'small' ? '小' :
                   settings.fontSize === 'medium' ? '中' :
                   settings.fontSize === 'large' ? '大' : '中'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>触觉反馈</Text>
            <Switch
              value={settings.hapticFeedback !== false}
              onValueChange={(value) => handleSaveSettings('hapticFeedback', value)}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.hapticFeedback !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>动画效果</Text>
            <Switch
              value={settings.animationEnabled !== false}
              onValueChange={(value) => handleSaveSettings('animationEnabled', value)}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.animationEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>AI性别</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.aiGender === 'male' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('aiGender', 'male')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.aiGender === 'male' && styles.optionButtonTextActive,
                  ]}
                >
                  男声
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.aiGender === 'female' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('aiGender', 'female')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.aiGender === 'female' && styles.optionButtonTextActive,
                  ]}
                >
                  女声
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.aiGender === 'neutral' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('aiGender', 'neutral')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.aiGender === 'neutral' && styles.optionButtonTextActive,
                  ]}
                >
                  中性
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>关系类型</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.relationship === 'friend' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('relationship', 'friend')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.relationship === 'friend' && styles.optionButtonTextActive,
                  ]}
                >
                  朋友
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.relationship === 'sibling' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('relationship', 'sibling')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.relationship === 'sibling' && styles.optionButtonTextActive,
                  ]}
                >
                  兄妹
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.relationship === 'partner' && styles.optionButtonActive,
                ]}
                onPress={() => handleSaveSettings('relationship', 'partner')}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.relationship === 'partner' && styles.optionButtonTextActive,
                  ]}
                >
                  伴侣
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>亲密度</Text>
            <View style={styles.intimacyContainer}>
              <Text style={styles.intimacyValue}>{settings.intimacyLevel.toFixed(1)}/10</Text>
              <View style={styles.intimacyBar}>
                <View
                  style={[
                    styles.intimacyBarFill,
                    { width: `${(settings.intimacyLevel / 10) * 100}%` },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>
        
        {/* 语音设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>语音设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>语音速度</Text>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderValue}>{settings.speechRate.toFixed(1)}x</Text>
              <View style={styles.slider}>
                <View
                  style={[
                    styles.sliderFill,
                    { width: `${((settings.speechRate - 0.5) / 1.5) * 100}%` },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings(
                    'speechRate',
                    Math.max(0.5, settings.speechRate - 0.1)
                  )
                }
              >
                <Text style={styles.sliderButtonText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings(
                    'speechRate',
                    Math.min(2.0, settings.speechRate + 0.1)
                  )
                }
              >
                <Text style={styles.sliderButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>音调</Text>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderValue}>{settings.pitch.toFixed(1)}x</Text>
              <View style={styles.slider}>
                <View
                  style={[
                    styles.sliderFill,
                    { width: `${((settings.pitch - 0.5) / 1.5) * 100}%` },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings('pitch', Math.max(0.5, settings.pitch - 0.1))
                }
              >
                <Text style={styles.sliderButtonText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings('pitch', Math.min(2.0, settings.pitch + 0.1))
                }
              >
                <Text style={styles.sliderButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        {/* 唤醒词设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>唤醒词设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>自定义唤醒词</Text>
            <TextInput
              style={styles.textInput}
              value={settings.wakeWord || '你好助手'}
              onChangeText={(text) => handleSaveSettings('wakeWord', text)}
              placeholder="输入唤醒词"
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>唤醒词灵敏度</Text>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderValue}>{(settings.wakeWordSensitivity || 0.7).toFixed(1)}</Text>
              <View style={styles.slider}>
                <View
                  style={[
                    styles.sliderFill,
                    { width: `${((settings.wakeWordSensitivity || 0.7) - 0.1) / 0.8 * 100}%` },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings(
                    'wakeWordSensitivity',
                    Math.max(0.1, (settings.wakeWordSensitivity || 0.7) - 0.1)
                  )
                }
              >
                <Text style={styles.sliderButtonText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings(
                    'wakeWordSensitivity',
                    Math.min(0.9, (settings.wakeWordSensitivity || 0.7) + 0.1)
                  )
                }
              >
                <Text style={styles.sliderButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.recordingContainer}>
            {!isRecording ? (
              <TouchableOpacity
                style={styles.addButton}
                onPress={startRecording}
              >
                <Ionicons name="mic" size={20} color="#fff" />
                <Text style={styles.addButtonText}>开始录制</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.addButton, styles.stopButton]}
                onPress={stopRecording}
              >
                <Ionicons name="stop" size={20} color="#fff" />
                <Text style={styles.addButtonText}>停止录制</Text>
              </TouchableOpacity>
            )}
            {recordingStatus ? (
              <Text style={styles.recordingStatus}>{recordingStatus}</Text>
            ) : null}
            {recordedUri ? (
              <TouchableOpacity
                style={styles.playButton}
                onPress={playRecording}
              >
                <Ionicons name="play" size={20} color="#007AFF" />
                <Text style={styles.playButtonText}>播放录音</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        
        {/* 权限管理 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>权限管理</Text>
          
          {Object.entries(settings.permissions).map(([key, value]) => (
            <View key={key} style={styles.settingItem}>
              <Text style={styles.settingLabel}>{getPermissionName(key)}</Text>
              <Switch
                value={value}
                onValueChange={(newValue) => handlePermissionToggle(key, newValue)}
                trackColor={{ false: '#767577', true: '#81b0ff' }}
                thumbColor={value ? '#007AFF' : '#f4f3f4'}
              />
            </View>
          ))}
          
          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => permissionService.requestAccessibilityService()}
          >
            <Text style={styles.linkButtonText}>配置无障碍服务</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.linkButton}
            onPress={navigateToAccessibility}
          >
            <Text style={styles.linkButtonText}>高级无障碍模式</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
        </View>
        
        {/* 防火墙规则 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>防火墙规则</Text>
          
          <Text style={styles.sectionDescription}>
            管理AI助手可以执行的操作和访问的应用。
          </Text>
          
          {settings.firewallRules.length > 0 ? (
            <View style={styles.rulesList}>
              {settings.firewallRules.map((rule, index) => (
                <View key={index} style={styles.ruleItem}>
                  <View style={styles.ruleInfo}>
                    <Text style={styles.ruleDescription}>{rule.description}</Text>
                    <Text style={styles.ruleTarget}>
                      {rule.action} {rule.target}
                    </Text>
                  </View>
                  <View style={styles.ruleStatus}>
                    <Text
                      style={[
                        styles.ruleStatusText,
                        { color: rule.allowed ? '#4CAF50' : '#F44336' },
                      ]}
                    >
                      {rule.allowed ? '允许' : '禁止'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyRules}>暂无防火墙规则</Text>
          )}
          
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleAddFirewallRule}
          >
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addButtonText}>添加规则</Text>
          </TouchableOpacity>
        </View>
        
        {/* 语音唤醒设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>语音唤醒设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>语音唤醒</Text>
            <Switch
              value={settings.voiceWakeEnabled !== false}
              onValueChange={async (value) => {
                await voiceWakeService.updateSettings({ wakeEnabled: value });
                handleSaveSettings('voiceWakeEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.voiceWakeEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>唤醒词</Text>
            <TextInput
              style={styles.textInput}
              value={settings.wakeWord || '晓晓'}
              onChangeText={async (text) => {
                await voiceWakeService.setWakeWord(text);
                handleSaveSettings('wakeWord', text);
              }}
              placeholder="输入唤醒词"
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>AI名字</Text>
            <TextInput
              style={styles.textInput}
              value={settings.aiName || '晓晓'}
              onChangeText={async (text) => {
                await voiceWakeService.setAiName(text);
                handleSaveSettings('aiName', text);
              }}
              placeholder="输入AI名字"
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>用户昵称</Text>
            <TextInput
              style={styles.textInput}
              value={settings.userNickname || '主人'}
              onChangeText={async (text) => {
                await voiceWakeService.setUserNickname(text);
                handleSaveSettings('userNickname', text);
              }}
              placeholder="输入用户昵称"
            />
          </View>
        </View>
        
        {/* 3D模型设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3D模型设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>3D模型</Text>
            <Switch
              value={settings.model3DEnabled !== false}
              onValueChange={async (value) => {
                await loversMessageService.updateSettings({ is3DEnabled: value });
                handleSaveSettings('model3DEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.model3DEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>显示模式</Text>
            <View style={styles.pickerContainer}>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => {
                  Alert.alert(
                    '选择显示模式',
                    '请选择3D模型的显示模式',
                    [
                      { text: '完整显示', onPress: async () => {
                        await loversMessageService.setDisplayMode('full');
                        handleSaveSettings('modelDisplayMode', 'full');
                      }},
                      { text: '半脑显示', onPress: async () => {
                        await loversMessageService.setDisplayMode('half');
                        handleSaveSettings('modelDisplayMode', 'half');
                      }},
                      { text: '隐藏', onPress: async () => {
                        await loversMessageService.setDisplayMode('hidden');
                        handleSaveSettings('modelDisplayMode', 'hidden');
                      }},
                      { text: '取消', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Text style={styles.pickerButtonText}>
                  {settings.modelDisplayMode === 'full' ? '完整显示' :
                   settings.modelDisplayMode === 'half' ? '半脑显示' :
                   settings.modelDisplayMode === 'hidden' ? '隐藏' : '半脑显示'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>模型类型</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.modelType === 'default' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await loversMessageService.switchModelType('default');
                  handleSaveSettings('modelType', 'default');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.modelType === 'default' && styles.optionButtonTextActive,
                  ]}
                >
                  默认
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.modelType === 'cute' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await loversMessageService.switchModelType('cute');
                  handleSaveSettings('modelType', 'cute');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.modelType === 'cute' && styles.optionButtonTextActive,
                  ]}
                >
                  可爱
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.modelType === 'realistic' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await loversMessageService.switchModelType('realistic');
                  handleSaveSettings('modelType', 'realistic');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.modelType === 'realistic' && styles.optionButtonTextActive,
                  ]}
                >
                  写实
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.modelType === 'anime' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await loversMessageService.switchModelType('anime');
                  handleSaveSettings('modelType', 'anime');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.modelType === 'anime' && styles.optionButtonTextActive,
                  ]}
                >
                  动漫
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        {/* 悬浮球设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>悬浮球设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>悬浮球</Text>
            <Switch
              value={settings.floatingBallEnabled !== false}
              onValueChange={async (value) => {
                if (value) {
                  await floatingBallService.enable();
                } else {
                  await floatingBallService.disable();
                }
                handleSaveSettings('floatingBallEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.floatingBallEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>消息气泡</Text>
            <Switch
              value={settings.bubbleEnabled !== false}
              onValueChange={async (value) => {
                await floatingBallService.updateSettings({ bubbleEnabled: value });
                handleSaveSettings('bubbleEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.bubbleEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>语音播放</Text>
            <Switch
              value={settings.voiceEnabled !== false}
              onValueChange={async (value) => {
                await floatingBallService.updateSettings({ voiceEnabled: value });
                handleSaveSettings('voiceEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.voiceEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
        </View>
        
        {/* 学习模式设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>学习模式设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>学习模式</Text>
            <Switch
              value={settings.learningModeEnabled !== false}
              onValueChange={async (value) => {
                if (value) {
                  await learningModeService.startLearningMode();
                } else {
                  await learningModeService.stopLearningMode();
                }
                handleSaveSettings('learningModeEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.learningModeEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>行为类型</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.behaviorType === 'human' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await learningModeService.saveSettings({ behaviorType: 'human' });
                  handleSaveSettings('behaviorType', 'human');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.behaviorType === 'human' && styles.optionButtonTextActive,
                  ]}
                >
                  不超过人类
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.behaviorType === 'superhuman' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await learningModeService.saveSettings({ behaviorType: 'superhuman' });
                  handleSaveSettings('behaviorType', 'superhuman');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.behaviorType === 'superhuman' && styles.optionButtonTextActive,
                  ]}
                >
                  超人类
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        {/* 自动操作模式设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>自动操作模式设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>自动操作模式</Text>
            <Switch
              value={settings.autoOperationEnabled !== false}
              onValueChange={async (value) => {
                const result = await enhancedAccessibilityService.enableAutoOperation();
                if (result.success) {
                  handleSaveSettings('autoOperationEnabled', value);
                } else {
                  Alert.alert('提示', result.message);
                }
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.autoOperationEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
        </View>
        
        {/* 文件管理设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>文件管理设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>文件管理</Text>
            <Switch
              value={settings.fileManagerEnabled !== false}
              onValueChange={async (value) => {
                await fileManagerService.saveSettings({ enabled: value });
                handleSaveSettings('fileManagerEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.fileManagerEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>自动清理</Text>
            <Switch
              value={settings.autoCleanup !== false}
              onValueChange={async (value) => {
                await fileManagerService.saveSettings({ autoCleanup: value });
                handleSaveSettings('autoCleanup', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.autoCleanup !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
        </View>
        
        {/* 应用管理设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>应用管理设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>应用管理</Text>
            <Switch
              value={settings.appManagerEnabled !== false}
              onValueChange={async (value) => {
                await appManagerService.saveSettings({ enabled: value });
                handleSaveSettings('appManagerEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.appManagerEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>允许卸载</Text>
            <Switch
              value={settings.allowUninstall !== false}
              onValueChange={async (value) => {
                await appManagerService.saveSettings({ allowUninstall: value });
                handleSaveSettings('allowUninstall', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.allowUninstall !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
        </View>
        
        {/* 音乐播放设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>音乐播放设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>音乐播放</Text>
            <Switch
              value={settings.musicPlayerEnabled !== false}
              onValueChange={async (value) => {
                await musicPlayerService.saveSettings({ enabled: value });
                handleSaveSettings('musicPlayerEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.musicPlayerEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>音量</Text>
            <View style={styles.sliderContainer}>
              <Text style={styles.sliderValue}>{Math.round((settings.musicVolume || 0.8) * 100)}%</Text>
              <View style={styles.slider}>
                <View
                  style={[
                    styles.sliderFill,
                    { width: `${((settings.musicVolume || 0.8) - 0) / 1 * 100}%` },
                  ]}
                />
              </View>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings('musicVolume', Math.max(0, (settings.musicVolume || 0.8) - 0.1))
                }
              >
                <Text style={styles.sliderButtonText}>-</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sliderButton}
                onPress={() =>
                  handleSaveSettings('musicVolume', Math.min(1, (settings.musicVolume || 0.8) + 0.1))
                }
              >
                <Text style={styles.sliderButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>当前音源</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.currentSource === 'local' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await musicPlayerService.switchSource('local');
                  handleSaveSettings('currentSource', 'local');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.currentSource === 'local' && styles.optionButtonTextActive,
                  ]}
                >
                  本地
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.currentSource === 'online' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await musicPlayerService.switchSource('online');
                  handleSaveSettings('currentSource', 'online');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.currentSource === 'online' && styles.optionButtonTextActive,
                  ]}
                >
                  在线
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.currentSource === 'ai' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await musicPlayerService.switchSource('ai');
                  handleSaveSettings('currentSource', 'ai');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.currentSource === 'ai' && styles.optionButtonTextActive,
                  ]}
                >
                  AI
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
        
        {/* 超拟人学习系统设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>超拟人学习系统设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>超拟人模式</Text>
            <Switch
              value={settings.superHumanMode !== false}
              onValueChange={async (value) => {
                await superHumanLearningService.saveSettings({ superHumanMode: value });
                handleSaveSettings('superHumanMode', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.superHumanMode !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>超AI模式</Text>
            <Switch
              value={settings.superAIMode !== false}
              onValueChange={async (value) => {
                await superHumanLearningService.saveSettings({ superAIMode: value });
                handleSaveSettings('superAIMode', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.superAIMode !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>数据导入</Text>
            <Switch
              value={settings.dataImportEnabled !== false}
              onValueChange={async (value) => {
                await superHumanLearningService.saveSettings({ dataImportEnabled: value });
                handleSaveSettings('dataImportEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.dataImportEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>学习库</Text>
            <Switch
              value={settings.learningLibraryEnabled !== false}
              onValueChange={async (value) => {
                await superHumanLearningService.saveSettings({ learningLibraryEnabled: value });
                handleSaveSettings('learningLibraryEnabled', value);
              }}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.learningLibraryEnabled !== false ? '#007AFF' : '#f4f3f4'}
            />
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>行为复杂度</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.behaviorComplexity === 'basic' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ behaviorComplexity: 'basic' });
                  handleSaveSettings('behaviorComplexity', 'basic');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.behaviorComplexity === 'basic' && styles.optionButtonTextActive,
                  ]}
                >
                  基础
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.behaviorComplexity === 'human' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ behaviorComplexity: 'human' });
                  handleSaveSettings('behaviorComplexity', 'human');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.behaviorComplexity === 'human' && styles.optionButtonTextActive,
                  ]}
                >
                  人类
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.behaviorComplexity === 'superhuman' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ behaviorComplexity: 'superhuman' });
                  handleSaveSettings('behaviorComplexity', 'superhuman');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.behaviorComplexity === 'superhuman' && styles.optionButtonTextActive,
                  ]}
                >
                  超人类
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>创造力水平</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.creativityLevel === 'low' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ creativityLevel: 'low' });
                  handleSaveSettings('creativityLevel', 'low');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.creativityLevel === 'low' && styles.optionButtonTextActive,
                  ]}
                >
                  低
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.creativityLevel === 'medium' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ creativityLevel: 'medium' });
                  handleSaveSettings('creativityLevel', 'medium');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.creativityLevel === 'medium' && styles.optionButtonTextActive,
                  ]}
                >
                  中
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.creativityLevel === 'high' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ creativityLevel: 'high' });
                  handleSaveSettings('creativityLevel', 'high');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.creativityLevel === 'high' && styles.optionButtonTextActive,
                  ]}
                >
                  高
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>记忆保留</Text>
            <View style={styles.optionGroup}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.memoryRetention === 'temporary' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ memoryRetention: 'temporary' });
                  handleSaveSettings('memoryRetention', 'temporary');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.memoryRetention === 'temporary' && styles.optionButtonTextActive,
                  ]}
                >
                  临时
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.memoryRetention === 'session' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ memoryRetention: 'session' });
                  handleSaveSettings('memoryRetention', 'session');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.memoryRetention === 'session' && styles.optionButtonTextActive,
                  ]}
                >
                  会话
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  settings.memoryRetention === 'permanent' && styles.optionButtonActive,
                ]}
                onPress={async () => {
                  await superHumanLearningService.saveSettings({ memoryRetention: 'permanent' });
                  handleSaveSettings('memoryRetention', 'permanent');
                }}
              >
                <Text
                  style={[
                    styles.optionButtonText,
                    settings.memoryRetention === 'permanent' && styles.optionButtonTextActive,
                  ]}
                >
                  永久
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.linkButton}
            onPress={async () => {
              const stats = await superHumanLearningService.getLearningLibraryStats();
              Alert.alert(
                '学习库统计',
                `文字数据: ${stats.textData.count} (已处理: ${stats.textData.processed})\n` +
                `图片数据: ${stats.imageData.count} (已处理: ${stats.imageData.processed})\n` +
                `视频数据: ${stats.videoData.count} (已处理: ${stats.videoData.processed})\n` +
                `人类行为: ${stats.humanBehaviors}\n` +
                `超人类行为: ${stats.superHumanBehaviors}\n` +
                `知识图谱节点: ${stats.knowledgeGraphNodes}`,
                [{ text: '确定' }]
              );
            }}
          >
            <Text style={styles.linkButtonText}>查看学习库统计</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.linkButton}
            onPress={async () => {
              const result = await superHumanLearningService.importDataFromFile();
              if (result) {
                Alert.alert('成功', '数据导入成功');
              } else {
                Alert.alert('失败', '数据导入失败');
              }
            }}
          >
            <Text style={styles.linkButtonText}>导入数据</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.linkButton}
            onPress={async () => {
              const result = await superHumanLearningService.clearLearningLibrary();
              if (result) {
                Alert.alert('成功', '学习库已清空');
              } else {
                Alert.alert('失败', '清空学习库失败');
              }
            }}
          >
            <Text style={styles.linkButtonText}>清空学习库</Text>
            <Ionicons name="chevron-forward" size={20} color="#007AFF" />
          </TouchableOpacity>
        </View>
        
        {/* 数据管理 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>数据管理</Text>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleExportSettings}
            disabled={exporting}
          >
            <Ionicons name="download-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>
              {exporting ? '导出中...' : '导出设置'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleResetSettings}
          >
            <Ionicons name="refresh-outline" size={20} color="#FF9800" />
            <Text style={styles.actionButtonText}>重置设置</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('DeviceInfo')}
          >
            <Ionicons name="device-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>设备信息与性能</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={navigateToDevMode}
          >
            <Ionicons name="code-slash" size={20} color="#9C27B0" />
            <Text style={styles.actionButtonText}>开发者模式</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Model')}
          >
            <Ionicons name="cube-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>模型管理</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('File')}
          >
            <Ionicons name="folder-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>文件管理</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('ScreenReader')}
          >
            <Ionicons name="volume-high-outline" size={20} color="#007AFF" />
            <Text style={styles.actionButtonText}>屏幕朗读</Text>
          </TouchableOpacity>
        </View>
        
        {/* 关于 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>关于</Text>
          
          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>版本</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>
          
          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>开发者</Text>
            <Text style={styles.aboutValue}>AI助手团队</Text>
          </View>
          
          <View style={styles.aboutItem}>
            <Text style={styles.aboutLabel}>隐私政策</Text>
            <TouchableOpacity>
              <Text style={styles.aboutLink}>查看</Text>
            </TouchableOpacity>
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
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  settingItem: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  pickerContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
    marginRight: 8,
  },
  optionGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginRight: 10,
    marginBottom: 10,
  },
  optionButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  optionButtonText: {
    fontSize: 14,
    color: '#333',
  },
  optionButtonTextActive: {
    color: '#fff',
  },
  intimacyContainer: {
    alignItems: 'center',
  },
  intimacyValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  intimacyBar: {
    width: '100%',
    height: 10,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  intimacyBarFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    width: 50,
  },
  slider: {
    flex: 1,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#007AFF',
  },
  sliderButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 5,
  },
  sliderButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold',
  },
  linkButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  linkButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  rulesList: {
    marginBottom: 15,
  },
  ruleItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    marginBottom: 10,
  },
  ruleInfo: {
    flex: 1,
  },
  ruleDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  ruleTarget: {
    fontSize: 12,
    color: '#666',
  },
  ruleStatus: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#F0F0F0',
  },
  ruleStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  emptyRules: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  recordingContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  stopButton: {
    backgroundColor: '#FF3B30',
  },
  recordingStatus: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginTop: 10,
  },
  playButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  actionButtonText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  aboutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  aboutLabel: {
    fontSize: 14,
    color: '#666',
  },
  aboutValue: {
    fontSize: 14,
    color: '#333',
  },
  aboutLink: {
    fontSize: 14,
    color: '#007AFF',
  },
});
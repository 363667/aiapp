import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { accessibilityService } from '../services';
import { updateSettings } from '../store/slices/settingsSlice';

export default function AccessibilityScreen({ navigation }) {
  const dispatch = useDispatch();
  const [settings, setSettings] = useState({
    enhancedMode: false,
    randomClickEnabled: true,
    jitterEffectEnabled: true,
    operationRhythmEnabled: true,
    randomPathEnabled: true,
    clickRadius: 5,
    jitterIntensity: 0.5,
    rhythmVariation: 0.3,
    pathRandomness: 0.6,
    learningModeEnabled: false,
    recordingEnabled: true,
    screenshotEnabled: true,
    screenRecordingEnabled: true,
    learningFrequency: 1000,
    adaptationThreshold: 0.8,
    screenshotInterval: 2000,
    offlineModeEnabled: true,
    performanceOptimizationEnabled: true,
    crashPreventionEnabled: true,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await accessibilityService.loadSettings();
      setSettings(loadedSettings);
    } catch (error) {
      console.error('加载无障碍设置失败:', error);
    }
  };

  const handleSettingChange = async (key, value) => {
    try {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await accessibilityService.updateSettings({ [key]: value });
      
      // 如果启用增强模式，需要请求无障碍服务权限
      if (key === 'enhancedMode' && value) {
        const success = await accessibilityService.enableEnhancedMode();
        if (!success) {
          Alert.alert(
            '权限提示',
            '请在系统设置中启用无障碍服务权限，以使用增强无障碍模式。',
            [
              { text: '确定', style: 'default' },
            ]
          );
        }
      }
    } catch (error) {
      console.error('更新无障碍设置失败:', error);
    }
  };

  const handleSliderChange = async (key, value) => {
    try {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await accessibilityService.updateSettings({ [key]: value });
    } catch (error) {
      console.error('更新无障碍设置失败:', error);
    }
  };

  const renderSlider = (key, label, min, max, step) => {
    return (
      <View style={styles.settingItem}>
        <Text style={styles.settingLabel}>{label}</Text>
        <View style={styles.sliderContainer}>
          <Text style={styles.sliderValue}>{settings[key].toFixed(1)}</Text>
          <View style={styles.slider}>
            <View
              style={[
                styles.sliderFill,
                { width: `${(settings[key] - min) / (max - min) * 100}%` },
              ]}
            />
          </View>
          <TouchableOpacity
            style={styles.sliderButton}
            onPress={() =>
              handleSliderChange(
                key,
                Math.max(min, settings[key] - step)
              )
            }
          >
            <Text style={styles.sliderButtonText}>-</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.sliderButton}
            onPress={() =>
              handleSliderChange(
                key,
                Math.min(max, settings[key] + step)
              )
            }
          >
            <Text style={styles.sliderButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>高级无障碍模式</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* 增强无障碍模式开关 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>增强无障碍模式</Text>
          <Text style={styles.sectionDescription}>
            启用后能够完全模拟人类操作屏幕的行为特征，包括随机点击、操作抖动效果、操作节奏变化和路径随机性。
          </Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>启用增强模式</Text>
            <Switch
              value={settings.enhancedMode}
              onValueChange={(value) => handleSettingChange('enhancedMode', value)}
              trackColor={{ false: '#767577', true: '#81b0ff' }}
              thumbColor={settings.enhancedMode ? '#007AFF' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* 高级设置 */}
        {settings.enhancedMode && (
          <>
            {/* 行为特征设置 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>行为特征设置</Text>
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>随机点击</Text>
                <Switch
                  value={settings.randomClickEnabled}
                  onValueChange={(value) => handleSettingChange('randomClickEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.randomClickEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              {settings.randomClickEnabled && (
                renderSlider('clickRadius', '点击半径', 1, 10, 1)
              )}
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>操作抖动效果</Text>
                <Switch
                  value={settings.jitterEffectEnabled}
                  onValueChange={(value) => handleSettingChange('jitterEffectEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.jitterEffectEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              {settings.jitterEffectEnabled && (
                renderSlider('jitterIntensity', '抖动强度', 0.1, 1.0, 0.1)
              )}
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>操作节奏变化</Text>
                <Switch
                  value={settings.operationRhythmEnabled}
                  onValueChange={(value) => handleSettingChange('operationRhythmEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.operationRhythmEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              {settings.operationRhythmEnabled && (
                renderSlider('rhythmVariation', '节奏变化', 0.1, 0.5, 0.1)
              )}
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>路径随机性</Text>
                <Switch
                  value={settings.randomPathEnabled}
                  onValueChange={(value) => handleSettingChange('randomPathEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.randomPathEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              {settings.randomPathEnabled && (
                renderSlider('pathRandomness', '路径随机度', 0.1, 1.0, 0.1)
              )}
            </View>

            {/* 无障碍学习模式 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>无障碍学习模式</Text>
              <Text style={styles.sectionDescription}>
                启用后能够学习用户的操作习惯，包括点击坐标、频率、抖动程度和反应时间，实现自适应操作。
              </Text>
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>启用学习模式</Text>
                <Switch
                  value={settings.learningModeEnabled}
                  onValueChange={(value) => handleSettingChange('learningModeEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.learningModeEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              {settings.learningModeEnabled && (
                <>
                  {/* 媒体录制设置 */}
                  <View style={styles.subSection}>
                    <Text style={styles.subSectionTitle}>媒体录制设置</Text>
                    
                    <View style={styles.settingItem}>
                      <Text style={styles.settingLabel}>启用录制</Text>
                      <Switch
                        value={settings.recordingEnabled}
                        onValueChange={(value) => handleSettingChange('recordingEnabled', value)}
                        trackColor={{ false: '#767577', true: '#81b0ff' }}
                        thumbColor={settings.recordingEnabled ? '#007AFF' : '#f4f3f4'}
                      />
                    </View>
                    
                    <View style={styles.settingItem}>
                      <Text style={styles.settingLabel}>启用截图</Text>
                      <Switch
                        value={settings.screenshotEnabled}
                        onValueChange={(value) => handleSettingChange('screenshotEnabled', value)}
                        trackColor={{ false: '#767577', true: '#81b0ff' }}
                        thumbColor={settings.screenshotEnabled ? '#007AFF' : '#f4f3f4'}
                      />
                    </View>
                    
                    {settings.screenshotEnabled && (
                      renderSlider('screenshotInterval', '截图间隔 (ms)', 500, 5000, 500)
                    )}
                    
                    <View style={styles.settingItem}>
                      <Text style={styles.settingLabel}>启用屏幕录制</Text>
                      <Switch
                        value={settings.screenRecordingEnabled}
                        onValueChange={(value) => handleSettingChange('screenRecordingEnabled', value)}
                        trackColor={{ false: '#767577', true: '#81b0ff' }}
                        thumbColor={settings.screenRecordingEnabled ? '#007AFF' : '#f4f3f4'}
                      />
                    </View>
                  </View>
                  
                  {/* 学习参数设置 */}
                  <View style={styles.subSection}>
                    <Text style={styles.subSectionTitle}>学习参数设置</Text>
                    
                    {renderSlider('learningFrequency', '学习频率 (ms)', 500, 5000, 500)}
                    {renderSlider('adaptationThreshold', '适应阈值', 0.5, 1.0, 0.1)}
                  </View>
                </>
              )}
            </View>
            
            {/* 离线模式和性能优化 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>离线模式和性能优化</Text>
              <Text style={styles.sectionDescription}>
                配置离线使用和性能优化选项，确保应用在各种设备上流畅运行。
              </Text>
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>启用离线模式</Text>
                <Switch
                  value={settings.offlineModeEnabled}
                  onValueChange={(value) => handleSettingChange('offlineModeEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.offlineModeEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>启用性能优化</Text>
                <Switch
                  value={settings.performanceOptimizationEnabled}
                  onValueChange={(value) => handleSettingChange('performanceOptimizationEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.performanceOptimizationEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
              
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>启用防闪退</Text>
                <Switch
                  value={settings.crashPreventionEnabled}
                  onValueChange={(value) => handleSettingChange('crashPreventionEnabled', value)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={settings.crashPreventionEnabled ? '#007AFF' : '#f4f3f4'}
                />
              </View>
            </View>

            {/* 使用说明 */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>使用说明</Text>
              <Text style={styles.instructionText}>
                1. 增强无障碍模式需要系统无障碍服务权限
              </Text>
              <Text style={styles.instructionText}>
                2. 启用后，所有屏幕操作将模拟人类行为特征
              </Text>
              <Text style={styles.instructionText}>
                3. 可以根据需要调整各项参数，以获得最自然的操作效果
              </Text>
              <Text style={styles.instructionText}>
                4. 如需关闭，请在系统设置中禁用无障碍服务
              </Text>
              <Text style={styles.instructionText}>
                5. 无障碍学习模式会记录操作数据，保存在本地存储中
              </Text>
              <Text style={styles.instructionText}>
                6. 离线模式下，所有功能均可在无网络连接时使用
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  headerRight: {
    width: 40,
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
    marginBottom: 20,
    lineHeight: 20,
  },
  subSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  subSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: 20,
  },
  sliderValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    width: 40,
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
  instructionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    lineHeight: 20,
  },
});
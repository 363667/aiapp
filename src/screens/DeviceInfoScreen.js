import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { deviceService, databaseService } from '../services';

export default function DeviceInfoScreen({ navigation }) {
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [cpuInfo, setCpuInfo] = useState(null);
  const [recommendedSettings, setRecommendedSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDeviceInfo();
  }, []);

  const loadDeviceInfo = async () => {
    try {
      setIsLoading(true);
      
      // 获取设备信息
      const info = await deviceService.getDeviceInfo();
      setDeviceInfo(info);
      
      // 获取CPU信息
      const cpu = await deviceService.getCPUInfo();
      setCpuInfo(cpu);
      
      // 获取推荐性能设置
      const settings = await deviceService.getRecommendedPerformanceSettings();
      setRecommendedSettings(settings);
      
      // 记录使用统计
      await databaseService.updateUsageStats('device_info');
      
      setIsLoading(false);
    } catch (error) {
      console.error('加载设备信息失败:', error);
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    loadDeviceInfo();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载设备信息...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* 头部 */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设备信息与性能</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          activeOpacity={0.7}
        >
          <Ionicons name="refresh" size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* 设备信息卡片 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="device-outline" size={24} color="#007AFF" />
            <Text style={styles.cardTitle}>设备信息</Text>
          </View>
          <View style={styles.cardContent}>
            {deviceInfo ? (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>设备名称:</Text>
                  <Text style={styles.infoValue}>{deviceInfo.deviceName || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>型号:</Text>
                  <Text style={styles.infoValue}>{deviceInfo.modelName || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>品牌:</Text>
                  <Text style={styles.infoValue}>{deviceInfo.brand || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>平台:</Text>
                  <Text style={styles.infoValue}>{deviceInfo.platform || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>操作系统:</Text>
                  <Text style={styles.infoValue}>
                    {deviceInfo.osName || '未知'} {deviceInfo.osVersion || ''}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>设备类型:</Text>
                  <Text style={styles.infoValue}>{deviceInfo.type || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>网络状态:</Text>
                  <Text style={styles.infoValue}>
                    {deviceInfo.network?.isConnected ? '已连接' : '未连接'}
                  </Text>
                </View>
              </>
            ) : (
              <Text style={styles.errorText}>无法获取设备信息</Text>
            )}
          </View>
        </View>

        {/* CPU信息卡片 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="hardware-chip-outline" size={24} color="#007AFF" />
            <Text style={styles.cardTitle}>CPU信息</Text>
          </View>
          <View style={styles.cardContent}>
            {cpuInfo ? (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>型号:</Text>
                  <Text style={styles.infoValue}>{cpuInfo.model || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>核心数:</Text>
                  <Text style={styles.infoValue}>{cpuInfo.cores || '未知'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>频率:</Text>
                  <Text style={styles.infoValue}>{cpuInfo.frequency || '未知'}</Text>
                </View>
              </>
            ) : (
              <Text style={styles.errorText}>无法获取CPU信息</Text>
            )}
          </View>
        </View>

        {/* 性能推荐卡片 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="rocket-outline" size={24} color="#007AFF" />
            <Text style={styles.cardTitle}>性能推荐</Text>
          </View>
          <View style={styles.cardContent}>
            {recommendedSettings ? (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>图形质量:</Text>
                  <Text style={styles.infoValue}>
                    {recommendedSettings.recommendedSettings?.graphicsQuality || '未知'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>帧率:</Text>
                  <Text style={styles.infoValue}>
                    {recommendedSettings.recommendedSettings?.frameRate || '未知'} FPS
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>分辨率:</Text>
                  <Text style={styles.infoValue}>
                    {recommendedSettings.recommendedSettings?.resolution || '未知'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>后台进程:</Text>
                  <Text style={styles.infoValue}>
                    {recommendedSettings.recommendedSettings?.backgroundProcesses ? '启用' : '禁用'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>动画:</Text>
                  <Text style={styles.infoValue}>
                    {recommendedSettings.recommendedSettings?.animations ? '启用' : '禁用'}
                  </Text>
                </View>
              </>
            ) : (
              <Text style={styles.errorText}>无法获取性能推荐</Text>
            )}
          </View>
        </View>

        {/* 性能提示卡片 */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle-outline" size={24} color="#007AFF" />
            <Text style={styles.cardTitle}>性能提示</Text>
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.tipText}>
              • 高性能设备可以启用所有功能以获得最佳体验
            </Text>
            <Text style={styles.tipText}>
              • 中等性能设备建议使用平衡设置
            </Text>
            <Text style={styles.tipText}>
              • 低性能设备建议关闭后台进程和动画以提高流畅度
            </Text>
            <Text style={styles.tipText}>
              • 定期清理缓存可以提升应用性能
            </Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  refreshButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  card: {
    marginHorizontal: 15,
    marginTop: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  cardContent: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  errorText: {
    fontSize: 14,
    color: '#F44336',
    textAlign: 'center',
    paddingVertical: 10,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
});
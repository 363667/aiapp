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
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';

import { syncService, databaseService } from '../services';
import {
  setIsServer,
  setIsClient,
  setIsSyncing,
  setAvailableDevices,
  addAvailableDevice,
  removeAvailableDevice,
  setConnectedDevices,
  addConnectedDevice,
  removeConnectedDevice,
  setSyncStatus,
  setLastSyncTime,
  setSyncProgress,
  setSyncSettings,
  setSyncModels,
  setSyncHistory,
  setSyncGames,
  setServerAddress,
  resetSyncState,
} from '../store/slices/syncSlice';
import { updateIntimacyLevel } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';

export default function SyncScreen() {
  const dispatch = useDispatch();
  const [serverAddress, setLocalServerAddress] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  
  const sync = useSelector((state) => state.sync);
  const settings = useSelector((state) => state.settings);

  useEffect(() => {
    checkNetworkStatus();
  }, []);

  const checkNetworkStatus = async () => {
    try {
      const networkState = await Network.getNetworkStateAsync();
      if (!networkState.isConnected || networkState.type !== 'wifi') {
        Alert.alert(
          '网络状态',
          '跨设备同步需要WiFi连接。请确保您的设备已连接到WiFi网络。',
          [{ text: '确定' }]
        );
      }
    } catch (error) {
      console.error('检查网络状态失败:', error);
    }
  };

  const handleStartServer = async () => {
    try {
      const success = await syncService.startServer();
      if (success) {
        // 记录使用统计
        await databaseService.updateUsageStats('sync_server');
        
        // 增加亲密度
        dispatch(updateIntimacyLevel(0.05));
        
        Alert.alert(
          '服务器已启动',
          '其他设备现在可以连接到这台设备进行同步。',
          [{ text: '确定' }]
        );
      }
    } catch (error) {
      console.error('启动服务器失败:', error);
      Alert.alert('错误', '启动同步服务器失败，请检查网络连接并重试。');
    }
  };

  const handleStopServer = async () => {
    try {
      await syncService.stopServer();
      Alert.alert('成功', '同步服务器已停止。', [{ text: '确定' }]);
    } catch (error) {
      console.error('停止服务器失败:', error);
      Alert.alert('错误', '停止同步服务器失败，请重试。');
    }
  };

  const handleConnectToServer = async () => {
    try {
      if (!serverAddress.trim()) {
        Alert.alert('错误', '请输入服务器地址');
        return;
      }

      const success = await syncService.connectToServer(serverAddress);
      if (success) {
        // 记录使用统计
        await databaseService.updateUsageStats('sync_client');
        
        // 增加亲密度
        dispatch(updateIntimacyLevel(0.05));
        
        dispatch(setServerAddress(serverAddress));
        
        Alert.alert(
          '连接成功',
          '已成功连接到同步服务器。',
          [{ text: '确定' }]
        );
      }
    } catch (error) {
      console.error('连接到服务器失败:', error);
      Alert.alert('错误', '连接到同步服务器失败，请检查服务器地址和网络连接并重试。');
    }
  };

  const handleDisconnectFromServer = async () => {
    try {
      await syncService.disconnectFromServer();
      Alert.alert('成功', '已断开与同步服务器的连接。', [{ text: '确定' }]);
    } catch (error) {
      console.error('断开连接失败:', error);
      Alert.alert('错误', '断开与同步服务器的连接失败，请重试。');
    }
  };

  const handleStartSync = async () => {
    try {
      const success = await syncService.startSync();
      if (success) {
        // 记录使用统计
        await databaseService.updateUsageStats('sync_data');
        
        Alert.alert(
          '同步开始',
          '数据同步已开始，请稍候...',
          [{ text: '确定' }]
        );
      }
    } catch (error) {
      console.error('开始同步失败:', error);
      Alert.alert('错误', '开始数据同步失败，请重试。');
    }
  };

  const handleScanDevices = async () => {
    try {
      setIsScanning(true);
      
      // 模拟设备扫描
      setTimeout(() => {
        setIsScanning(false);
        
        // 模拟发现设备
        const mockDevices = [
          {
            id: 'device_1',
            name: 'iPhone 13',
            address: '192.168.1.100',
            connected: false,
          },
          {
            id: 'device_2',
            name: 'iPad Pro',
            address: '192.168.1.101',
            connected: false,
          },
        ];
        
        mockDevices.forEach(device => {
          dispatch(addAvailableDevice(device));
        });
        
        Alert.alert(
          '扫描完成',
          `发现 ${mockDevices.length} 台可用设备。`,
          [{ text: '确定' }]
        );
      }, 2000);
    } catch (error) {
      console.error('扫描设备失败:', error);
      setIsScanning(false);
      Alert.alert('错误', '扫描设备失败，请重试。');
    }
  };

  const handleConnectToDevice = async (device) => {
    try {
      // 模拟连接到设备
      const connectedDevice = { ...device, connected: true };
      
      dispatch(addConnectedDevice(connectedDevice));
      dispatch(removeAvailableDevice(device.id));
      
      // 记录使用统计
      await databaseService.updateUsageStats('sync_device_connect');
      
      Alert.alert(
        '连接成功',
        `已成功连接到 ${device.name}。`,
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('连接到设备失败:', error);
      Alert.alert('错误', '连接到设备失败，请重试。');
    }
  };

  const handleDisconnectFromDevice = async (device) => {
    try {
      // 模拟断开与设备的连接
      const disconnectedDevice = { ...device, connected: false };
      
      dispatch(addAvailableDevice(disconnectedDevice));
      dispatch(removeConnectedDevice(device.id));
      
      Alert.alert(
        '断开连接',
        `已断开与 ${device.name} 的连接。`,
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('断开与设备的连接失败:', error);
      Alert.alert('错误', '断开与设备的连接失败，请重试。');
    }
  };

  const formatSyncTime = (timestamp) => {
    if (!timestamp) return '从未';
    
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getSyncStatusIcon = () => {
    switch (sync.syncStatus) {
      case 'syncing':
        return 'sync';
      case 'success':
        return 'checkmark-circle';
      case 'error':
        return 'alert-circle';
      default:
        return 'ellipse';
    }
  };

  const getSyncStatusColor = () => {
    switch (sync.syncStatus) {
      case 'syncing':
        return '#FF9800';
      case 'success':
        return '#4CAF50';
      case 'error':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const getSyncStatusText = () => {
    switch (sync.syncStatus) {
      case 'syncing':
        return '正在同步...';
      case 'success':
        return '同步成功';
      case 'error':
        return '同步失败';
      default:
        return '等待同步';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* 同步状态 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>同步状态</Text>
          
          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <View style={styles.statusIcon}>
                <Ionicons
                  name={getSyncStatusIcon()}
                  size={24}
                  color={getSyncStatusColor()}
                />
              </View>
              <View style={styles.statusInfo}>
                <Text style={styles.statusText}>{getSyncStatusText()}</Text>
                <Text style={styles.lastSyncText}>
                  最后同步: {formatSyncTime(sync.lastSyncTime)}
                </Text>
              </View>
            </View>
            
            {sync.isSyncing && (
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${sync.syncProgress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>{sync.syncProgress}%</Text>
              </View>
            )}
          </View>
        </View>
        
        {/* 服务器模式 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>服务器模式</Text>
          
          {sync.isServer ? (
            <View style={styles.serverActive}>
              <View style={styles.serverStatus}>
                <Ionicons name="radio-button-on" size={20} color="#4CAF50" />
                <Text style={styles.serverStatusText}>服务器已启动</Text>
              </View>
              
              <Text style={styles.serverInfo}>
                设备名称: {Network.getNetworkStateAsync().then(state => state.ipAddress || '未知')}
              </Text>
              
              <TouchableOpacity
                style={[styles.button, styles.stopButton]}
                onPress={handleStopServer}
              >
                <Text style={styles.stopButtonText}>停止服务器</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.button, styles.startButton]}
              onPress={handleStartServer}
            >
              <Ionicons name="server" size={20} color="#fff" />
              <Text style={styles.startButtonText}>启动服务器</Text>
            </TouchableOpacity>
          )}
          
          <Text style={styles.sectionDescription}>
            服务器模式允许其他设备连接到这台设备进行数据同步。
          </Text>
        </View>
        
        {/* 客户端模式 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>客户端模式</Text>
          
          {sync.isClient ? (
            <View style={styles.clientActive}>
              <View style={styles.clientStatus}>
                <Ionicons name="radio-button-on" size={20} color="#2196F3" />
                <Text style={styles.clientStatusText}>已连接到服务器</Text>
              </View>
              
              <Text style={styles.clientInfo}>
                服务器地址: {sync.serverAddress}
              </Text>
              
              <TouchableOpacity
                style={[styles.button, styles.syncButton]}
                onPress={handleStartSync}
                disabled={sync.isSyncing}
              >
                <Ionicons name="sync" size={20} color="#fff" />
                <Text style={styles.syncButtonText}>
                  {sync.isSyncing ? '同步中...' : '开始同步'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.button, styles.disconnectButton]}
                onPress={handleDisconnectFromServer}
              >
                <Text style={styles.disconnectButtonText}>断开连接</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.clientForm}>
              <TextInput
                style={styles.textInput}
                placeholder="输入服务器IP地址"
                value={serverAddress}
                onChangeText={setLocalServerAddress}
                onSubmitEditing={handleConnectToServer}
                keyboardType="numbers-and-punctuation"
              />
              
              <TouchableOpacity
                style={[styles.button, styles.connectButton]}
                onPress={handleConnectToServer}
              >
                <Ionicons name="connect" size={20} color="#fff" />
                <Text style={styles.connectButtonText}>连接到服务器</Text>
              </TouchableOpacity>
            </View>
          )}
          
          <Text style={styles.sectionDescription}>
            客户端模式允许这台设备连接到其他设备的服务器进行数据同步。
          </Text>
        </View>
        
        {/* 设备发现 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>设备发现</Text>
          
          <TouchableOpacity
            style={[styles.button, styles.scanButton]}
            onPress={handleScanDevices}
            disabled={isScanning}
          >
            {isScanning ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="search" size={20} color="#fff" />
            )}
            <Text style={styles.scanButtonText}>
              {isScanning ? '扫描中...' : '扫描设备'}
            </Text>
          </TouchableOpacity>
          
          {/* 可用设备 */}
          {sync.availableDevices.length > 0 && (
            <View style={styles.devicesList}>
              <Text style={styles.devicesListTitle}>可用设备</Text>
              {sync.availableDevices.map((device) => (
                <TouchableOpacity
                  key={device.id}
                  style={styles.deviceItem}
                  onPress={() => handleConnectToDevice(device)}
                >
                  <View style={styles.deviceInfo}>
                    <Ionicons name="phone-portrait" size={20} color="#9E9E9E" />
                    <View style={styles.deviceDetails}>
                      <Text style={styles.deviceName}>{device.name}</Text>
                      <Text style={styles.deviceAddress}>{device.address}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.connectDeviceButton}
                    onPress={() => handleConnectToDevice(device)}
                  >
                    <Text style={styles.connectDeviceButtonText}>连接</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}
          
          {/* 已连接设备 */}
          {sync.connectedDevices.length > 0 && (
            <View style={styles.devicesList}>
              <Text style={styles.devicesListTitle}>已连接设备</Text>
              {sync.connectedDevices.map((device) => (
                <TouchableOpacity
                  key={device.id}
                  style={styles.deviceItem}
                  onPress={() => handleDisconnectFromDevice(device)}
                >
                  <View style={styles.deviceInfo}>
                    <Ionicons name="phone-portrait" size={20} color="#4CAF50" />
                    <View style={styles.deviceDetails}>
                      <Text style={styles.deviceName}>{device.name}</Text>
                      <Text style={styles.deviceAddress}>{device.address}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.disconnectDeviceButton}
                    onPress={() => handleDisconnectFromDevice(device)}
                  >
                    <Text style={styles.disconnectDeviceButtonText}>断开</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
        
        {/* 同步设置 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>同步设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>同步设置</Text>
            <TouchableOpacity
              style={styles.switch}
              onPress={() => dispatch(setSyncSettings(!sync.syncSettings))}
            >
              <View
                style={[
                  styles.switchTrack,
                  sync.syncSettings && styles.switchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    sync.syncSettings && styles.switchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>同步模型</Text>
            <TouchableOpacity
              style={styles.switch}
              onPress={() => dispatch(setSyncModels(!sync.syncModels))}
            >
              <View
                style={[
                  styles.switchTrack,
                  sync.syncModels && styles.switchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    sync.syncModels && styles.switchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>同步历史记录</Text>
            <TouchableOpacity
              style={styles.switch}
              onPress={() => dispatch(setSyncHistory(!sync.syncHistory))}
            >
              <View
                style={[
                  styles.switchTrack,
                  sync.syncHistory && styles.switchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    sync.syncHistory && styles.switchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>同步游戏数据</Text>
            <TouchableOpacity
              style={styles.switch}
              onPress={() => dispatch(setSyncGames(!sync.syncGames))}
            >
              <View
                style={[
                  styles.switchTrack,
                  sync.syncGames && styles.switchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    sync.syncGames && styles.switchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* 同步提示 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>同步提示</Text>
          <View style={styles.tipsList}>
            <Text style={styles.tipItem}>• 确保所有设备都连接到同一个WiFi网络</Text>
            <Text style={styles.tipItem}>• 同步过程中请勿关闭应用</Text>
            <Text style={styles.tipItem}>• 首次同步可能需要较长时间</Text>
            <Text style={styles.tipItem}>• 同步数据会覆盖目标设备上的现有数据</Text>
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
    marginTop: 10,
  },
  statusCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusIcon: {
    marginRight: 12,
  },
  statusInfo: {
    flex: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  lastSyncText: {
    fontSize: 14,
    color: '#666',
  },
  progressContainer: {
    marginTop: 10,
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
    backgroundColor: '#007AFF',
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  serverActive: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 15,
  },
  serverStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  serverStatusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2E7D32',
    marginLeft: 8,
  },
  serverInfo: {
    fontSize: 14,
    color: '#333',
    marginBottom: 15,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  stopButton: {
    backgroundColor: '#F44336',
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  clientActive: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 15,
  },
  clientStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  clientStatusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1565C0',
    marginLeft: 8,
  },
  clientInfo: {
    fontSize: 14,
    color: '#333',
    marginBottom: 15,
  },
  syncButton: {
    backgroundColor: '#007AFF',
    marginBottom: 10,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  disconnectButton: {
    backgroundColor: '#9E9E9E',
  },
  disconnectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  clientForm: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
  },
  connectButton: {
    backgroundColor: '#007AFF',
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  scanButton: {
    backgroundColor: '#FF9800',
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  devicesList: {
    marginTop: 15,
  },
  devicesListTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 10,
  },
  deviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  deviceDetails: {
    marginLeft: 12,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  deviceAddress: {
    fontSize: 12,
    color: '#666',
  },
  connectDeviceButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  connectDeviceButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  disconnectDeviceButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F44336',
    borderRadius: 4,
  },
  disconnectDeviceButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  switch: {
    padding: 2,
  },
  switchTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    padding: 2,
  },
  switchTrackActive: {
    backgroundColor: '#007AFF',
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  switchThumbActive: {
    transform: [{ translateX: 20 }],
  },
  tipsList: {
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    padding: 15,
  },
  tipItem: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
});
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BubbleContainer from '../components/BubbleContainer';
import { floatingBallService } from '../services/FloatingBallService';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const BubbleTestScreen = () => {
  const [bubbleSize, setBubbleSize] = useState(200);
  const [bubblePosition, setBubblePosition] = useState({ 
    x: screenWidth / 2 - 100, 
    y: screenHeight / 2 - 100 
  });
  const [isBubbleEnabled, setIsBubbleEnabled] = useState(false);
  const [modelPath, setModelPath] = useState(null);

  useEffect(() => {
    // 加载气泡容器设置
    loadBubbleSettings();
  }, []);

  const loadBubbleSettings = async () => {
    try {
      const settings = floatingBallService.getBubbleContainerSettings();
      setIsBubbleEnabled(settings.enabled);
      setBubbleSize(settings.size);
      setModelPath(settings.modelPath);
    } catch (error) {
      console.error('加载气泡容器设置失败:', error);
    }
  };

  const toggleBubbleContainer = async () => {
    try {
      if (isBubbleEnabled) {
        await floatingBallService.disableBubbleContainer();
      } else {
        await floatingBallService.enableBubbleContainer();
      }
      setIsBubbleEnabled(!isBubbleEnabled);
    } catch (error) {
      console.error('切换气泡容器状态失败:', error);
      Alert.alert('错误', '切换气泡容器状态失败，请重试。');
    }
  };

  const adjustBubbleSize = async (delta) => {
    try {
      const newSize = Math.max(100, Math.min(400, bubbleSize + delta));
      setBubbleSize(newSize);
      await floatingBallService.setBubbleContainerSize(newSize);
    } catch (error) {
      console.error('调整气泡容器大小失败:', error);
      Alert.alert('错误', '调整气泡容器大小失败，请重试。');
    }
  };

  const handleModelLoad = (path) => {
    setModelPath(path);
    floatingBallService.setModelPath(path);
    Alert.alert('成功', '3D模型加载成功！');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>气泡容器测试</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* 气泡容器控制 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>气泡容器控制</Text>
          
          <TouchableOpacity
            style={[styles.button, isBubbleEnabled && styles.buttonActive]}
            onPress={toggleBubbleContainer}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={isBubbleEnabled ? "checkmark-circle" : "ellipse-outline"} 
              size={24} 
              color={isBubbleEnabled ? "#fff" : "#007AFF"} 
            />
            <Text style={[styles.buttonText, isBubbleEnabled && styles.buttonTextActive]}>
              {isBubbleEnabled ? '禁用气泡容器' : '启用气泡容器'}
            </Text>
          </TouchableOpacity>

          <View style={styles.sizeControl}>
            <Text style={styles.label}>气泡大小: {bubbleSize}px</Text>
            <View style={styles.sizeButtons}>
              <TouchableOpacity
                style={styles.sizeButton}
                onPress={() => adjustBubbleSize(-20)}
                activeOpacity={0.7}
              >
                <Ionicons name="remove" size={24} color="#007AFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sizeButton}
                onPress={() => adjustBubbleSize(20)}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={24} color="#007AFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 模型信息 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>模型信息</Text>
          <Text style={styles.infoText}>
            模型路径: {modelPath || '未加载'}
          </Text>
        </View>

        {/* 操作说明 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>操作说明</Text>
          <View style={styles.instructionItem}>
            <View style={styles.instructionIcon}>
              <Ionicons name="folder-open" size={20} color="#007AFF" />
            </View>
            <Text style={styles.instructionText}>点击文件夹图标选择本地3D模型文件</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionIcon}>
              <Ionicons name="cloud-download" size={20} color="#007AFF" />
            </View>
            <Text style={styles.instructionText}>点击云下载图标下载预设3D模型</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionIcon}>
              <Ionicons name="remove" size={20} color="#007AFF" />
            </View>
            <Text style={styles.instructionText}>点击减号图标缩小模型</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionIcon}>
              <Ionicons name="add" size={20} color="#007AFF" />
            </View>
            <Text style={styles.instructionText}>点击加号图标放大模型</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionIcon}>
              <Ionicons name="move" size={20} color="#007AFF" />
            </View>
            <Text style={styles.instructionText}>拖动屏幕旋转气泡视角</Text>
          </View>
        </View>
      </ScrollView>

      {/* 气泡容器 */}
      {isBubbleEnabled && (
        <View style={[styles.bubbleContainer, { 
          left: bubblePosition.x, 
          top: bubblePosition.y 
        }]}>
          <BubbleContainer 
            size={bubbleSize} 
            position={bubblePosition} 
            onLoadModel={handleModelLoad} 
          />
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#e3f2fd',
    borderRadius: 24,
    marginBottom: 15,
  },
  buttonActive: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  buttonTextActive: {
    color: '#fff',
  },
  sizeControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    color: '#666',
  },
  sizeButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  sizeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  bubbleContainer: {
    position: 'absolute',
    zIndex: 9999,
  },
});

export default BubbleTestScreen;
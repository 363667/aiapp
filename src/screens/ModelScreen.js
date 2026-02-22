import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { modelService } from '../services';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

// 示例模型列表
const SAMPLE_MODELS = [
  {
    id: 'model-1',
    name: '通用AI模型 v1.0',
    description: '适用于大多数场景的通用AI模型',
    url: 'https://example.com/models/general-v1.0.model',
    size: '100MB',
    type: 'general',
  },
  {
    id: 'model-2',
    name: '专业语音模型 v2.0',
    description: '针对语音识别和合成优化的模型',
    url: 'https://example.com/models/voice-v2.0.model',
    size: '150MB',
    type: 'voice',
  },
  {
    id: 'model-3',
    name: '图像处理模型 v1.5',
    description: '用于图像识别和处理的专业模型',
    url: 'https://example.com/models/image-v1.5.model',
    size: '200MB',
    type: 'image',
  },
];

export default function ModelScreen() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const modelList = modelService.getModels();
      setModels(modelList);
      
      const selected = modelService.getSelectedModel();
      setSelectedModel(selected);
    } catch (error) {
      console.error('加载模型列表失败:', error);
      store.dispatch(addLog({
        level: 'error',
        message: `加载模型列表失败: ${error.message}`,
        source: 'ModelScreen',
      }));
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadModels();
    setIsRefreshing(false);
  };

  const handleDownloadModel = async (modelInfo) => {
    Alert.alert(
      '下载模型',
      `确定要下载模型 "${modelInfo.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              setIsLoading(true);
              const downloadedModel = await modelService.downloadModel(modelInfo);
              setModels(modelService.getModels());
              Alert.alert('成功', `模型 "${modelInfo.name}" 下载完成！`);
              store.dispatch(addLog({
                level: 'info',
                message: `模型下载成功: ${modelInfo.name}`,
                source: 'ModelScreen',
              }));
            } catch (error) {
              console.error('下载模型失败:', error);
              Alert.alert('错误', `下载模型失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `下载模型失败: ${error.message}`,
                source: 'ModelScreen',
              }));
            } finally {
              setIsLoading(false);
            }
          },
        },
      ],
      { cancelable: false }
    );
  };

  const handleImportModel = async () => {
    Alert.alert(
      '导入模型',
      '确定要从本地导入模型吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              setIsLoading(true);
              const importedModel = await modelService.importModel();
              if (importedModel) {
                setModels(modelService.getModels());
                Alert.alert('成功', `模型 "${importedModel.name}" 导入完成！`);
                store.dispatch(addLog({
                  level: 'info',
                  message: `模型导入成功: ${importedModel.name}`,
                  source: 'ModelScreen',
                }));
              }
            } catch (error) {
              console.error('导入模型失败:', error);
              Alert.alert('错误', `导入模型失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `导入模型失败: ${error.message}`,
                source: 'ModelScreen',
              }));
            } finally {
              setIsLoading(false);
            }
          },
        },
      ],
      { cancelable: false }
    );
  };

  const handleSelectModel = async (model) => {
    Alert.alert(
      '选择模型',
      `确定要选择模型 "${model.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              const success = await modelService.selectModel(model.id);
              if (success) {
                setSelectedModel(model);
                Alert.alert('成功', `模型 "${model.name}" 已选择！`);
                store.dispatch(addLog({
                  level: 'info',
                  message: `模型选择成功: ${model.name}`,
                  source: 'ModelScreen',
                }));
              } else {
                Alert.alert('错误', '选择模型失败，请检查模型文件是否存在。');
              }
            } catch (error) {
              console.error('选择模型失败:', error);
              Alert.alert('错误', `选择模型失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `选择模型失败: ${error.message}`,
                source: 'ModelScreen',
              }));
            }
          },
        },
      ],
      { cancelable: false }
    );
  };

  const handleDeleteModel = async (model) => {
    Alert.alert(
      '删除模型',
      `确定要删除模型 "${model.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await modelService.deleteModel(model.id);
              if (success) {
                setModels(modelService.getModels());
                setSelectedModel(modelService.getSelectedModel());
                Alert.alert('成功', `模型 "${model.name}" 已删除！`);
                store.dispatch(addLog({
                  level: 'info',
                  message: `模型删除成功: ${model.name}`,
                  source: 'ModelScreen',
                }));
              } else {
                Alert.alert('错误', '删除模型失败。');
              }
            } catch (error) {
              console.error('删除模型失败:', error);
              Alert.alert('错误', `删除模型失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `删除模型失败: ${error.message}`,
                source: 'ModelScreen',
              }));
            }
          },
        },
      ],
      { cancelable: false }
    );
  };

  const renderModelItem = ({ item }) => {
    const isSelected = selectedModel?.id === item.id;
    
    return (
      <View style={[styles.modelItem, isSelected && styles.selectedModelItem]}>
        <View style={styles.modelInfo}>
          <Text style={styles.modelName}>{item.name}</Text>
          <Text style={styles.modelDescription}>{item.description}</Text>
          <View style={styles.modelMeta}>
            <Text style={styles.modelMetaText}>
              大小: {item.size || (item.sizeInBytes ? `${(item.sizeInBytes / (1024 * 1024)).toFixed(1)}MB` : '未知')}
            </Text>
            {item.downloadedAt && (
              <Text style={styles.modelMetaText}>
                下载时间: {new Date(item.downloadedAt).toLocaleString()}
              </Text>
            )}
            {item.importedAt && (
              <Text style={styles.modelMetaText}>
                导入时间: {new Date(item.importedAt).toLocaleString()}
              </Text>
            )}
            <Text style={styles.modelMetaText}>类型: {item.type || '未知'}</Text>
          </View>
        </View>
        <View style={styles.modelActions}>
          {isSelected && (
            <View style={styles.selectedBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.selectedBadgeText}>已选择</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleSelectModel(item)}
          >
            <Ionicons name="checkmark-circle-outline" size={24} color="#007AFF" />
            <Text style={styles.actionButtonText}>选择</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDeleteModel(item)}
          >
            <Ionicons name="trash-outline" size={24} color="#F44336" />
            <Text style={[styles.actionButtonText, styles.deleteButtonText]}>删除</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderSampleModelItem = ({ item }) => {
    const isDownloaded = models.some(model => model.id === item.id || model.url === item.url);
    
    return (
      <View style={styles.sampleModelItem}>
        <View style={styles.sampleModelInfo}>
          <Text style={styles.sampleModelName}>{item.name}</Text>
          <Text style={styles.sampleModelDescription}>{item.description}</Text>
          <Text style={styles.sampleModelSize}>{item.size}</Text>
        </View>
        <TouchableOpacity
          style={[styles.downloadButton, isDownloaded && styles.downloadedButton]}
          onPress={() => !isDownloaded && handleDownloadModel(item)}
          disabled={isDownloaded}
        >
          {isDownloaded ? (
            <>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.downloadedButtonText}>已下载</Text>
            </>
          ) : (
            <>
              <Ionicons name="download-outline" size={20} color="#007AFF" />
              <Text style={styles.downloadButtonText}>下载</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>模型管理</Text>
      
      {/* 操作按钮 */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.disabledButton]}
          onPress={handleImportModel}
          disabled={isLoading}
        >
          <Ionicons name="folder-open-outline" size={24} color="#fff" />
          <Text style={styles.primaryButtonText}>从本地导入</Text>
        </TouchableOpacity>
      </View>

      {/* 已下载的模型 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>已下载的模型</Text>
        {models.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cube-outline" size={64} color="#999" />
            <Text style={styles.emptyStateText}>暂无已下载的模型</Text>
            <Text style={styles.emptyStateHint}>请从下方选择模型下载，或从本地导入</Text>
          </View>
        ) : (
          <FlatList
            data={models}
            renderItem={renderModelItem}
            keyExtractor={(item) => item.id}
            style={styles.modelList}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
            }
          />
        )}
      </View>

      {/* 可下载的模型 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>可下载的模型</Text>
        <FlatList
          data={SAMPLE_MODELS}
          renderItem={renderSampleModelItem}
          keyExtractor={(item) => item.id}
          style={styles.sampleModelList}
          scrollEnabled={false}
        />
      </View>

      {/* 加载指示器 */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>处理中...</Text>
        </View>
      )}
    </View>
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
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginBottom: 20,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginHorizontal: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 15,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  modelList: {
    maxHeight: 300,
  },
  modelItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectedModelItem: {
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  modelInfo: {
    flex: 1,
    marginRight: 10,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  modelDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  modelMeta: {
    marginTop: 5,
  },
  modelMetaText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  modelActions: {
    justifyContent: 'space-between',
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  selectedBadgeText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 5,
    fontWeight: '600',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 5,
  },
  deleteButton: {
    marginTop: 5,
  },
  deleteButtonText: {
    color: '#F44336',
  },
  sampleModelList: {
    maxHeight: 300,
  },
  sampleModelItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sampleModelInfo: {
    flex: 1,
    marginRight: 10,
  },
  sampleModelName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  sampleModelDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  sampleModelSize: {
    fontSize: 12,
    color: '#999',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  downloadButtonText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 5,
    fontWeight: '500',
  },
  downloadedButton: {
    backgroundColor: '#E8F5E9',
  },
  downloadedButtonText: {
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

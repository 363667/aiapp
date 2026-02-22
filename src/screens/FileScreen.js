import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fileService, screenReaderService } from '../services';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

export default function FileScreen({ navigation }) {
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    try {
      const fileList = fileService.getFiles();
      setFiles(fileList);
    } catch (error) {
      console.error('加载文件列表失败:', error);
      store.dispatch(addLog({
        level: 'error',
        message: `加载文件列表失败: ${error.message}`,
        source: 'FileScreen',
      }));
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadFiles();
    setIsRefreshing(false);
  };

  const handlePickFile = async () => {
    try {
      setIsLoading(true);
      const file = await fileService.pickFile();
      if (file) {
        setFiles(fileService.getFiles());
        Alert.alert('成功', `文件 "${file.name}" 选择完成！`);
        store.dispatch(addLog({
          level: 'info',
          message: `文件选择成功: ${file.name}`,
          source: 'FileScreen',
        }));
      }
    } catch (error) {
      console.error('选择文件失败:', error);
      Alert.alert('错误', `选择文件失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `选择文件失败: ${error.message}`,
        source: 'FileScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompressFile = async (file) => {
    Alert.alert(
      '压缩文件',
      `确定要压缩文件 "${file.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              setIsLoading(true);
              const compressedFile = await fileService.compressFile(file.id);
              setFiles(fileService.getFiles());
              Alert.alert('成功', `文件 "${file.name}" 压缩完成！`);
              store.dispatch(addLog({
                level: 'info',
                message: `文件压缩成功: ${file.name}`,
                source: 'FileScreen',
              }));
            } catch (error) {
              console.error('压缩文件失败:', error);
              Alert.alert('错误', `压缩文件失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `压缩文件失败: ${error.message}`,
                source: 'FileScreen',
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

  const handleConvertFile = async (file) => {
    Alert.alert(
      '转换文件格式',
      `请选择要转换的目标格式`,
      [
        { text: '取消', style: 'cancel' },
        { text: 'txt', onPress: () => convertToFormat(file, 'txt') },
        { text: 'pdf', onPress: () => convertToFormat(file, 'pdf') },
        { text: 'docx', onPress: () => convertToFormat(file, 'docx') },
      ],
      { cancelable: false }
    );
  };

  const convertToFormat = async (file, format) => {
    try {
      setIsLoading(true);
      const convertedFile = await fileService.convertFile(file.id, format);
      setFiles(fileService.getFiles());
      Alert.alert('成功', `文件 "${file.name}" 转换为 ${format} 格式完成！`);
      store.dispatch(addLog({
        level: 'info',
        message: `文件格式转换成功: ${file.name} -> ${format}`,
        source: 'FileScreen',
      }));
    } catch (error) {
      console.error('转换文件格式失败:', error);
      Alert.alert('错误', `转换文件格式失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `转换文件格式失败: ${error.message}`,
        source: 'FileScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleReadFile = async (file) => {
    Alert.alert(
      '朗读文件',
      `确定要朗读文件 "${file.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            try {
              const success = await screenReaderService.readTextFile(file.localPath);
              if (success) {
                Alert.alert('成功', `开始朗读文件 "${file.name}"`);
                store.dispatch(addLog({
                  level: 'info',
                  message: `开始朗读文件: ${file.name}`,
                  source: 'FileScreen',
                }));
              } else {
                Alert.alert('错误', '朗读文件失败，请检查文件格式是否支持');
              }
            } catch (error) {
              console.error('朗读文件失败:', error);
              Alert.alert('错误', `朗读文件失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `朗读文件失败: ${error.message}`,
                source: 'FileScreen',
              }));
            }
          },
        },
      ],
      { cancelable: false }
    );
  };

  const handleShareFile = async (file) => {
    try {
      setIsLoading(true);
      const success = await fileService.shareFile(file.id);
      if (success) {
        store.dispatch(addLog({
          level: 'info',
          message: `文件分享成功: ${file.name}`,
          source: 'FileScreen',
        }));
      }
    } catch (error) {
      console.error('分享文件失败:', error);
      Alert.alert('错误', `分享文件失败: ${error.message}`);
      store.dispatch(addLog({
        level: 'error',
        message: `分享文件失败: ${error.message}`,
        source: 'FileScreen',
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteFile = async (file) => {
    Alert.alert(
      '删除文件',
      `确定要删除文件 "${file.name}" 吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              const success = await fileService.deleteFile(file.id);
              if (success) {
                setFiles(fileService.getFiles());
                Alert.alert('成功', `文件 "${file.name}" 已删除！`);
                store.dispatch(addLog({
                  level: 'info',
                  message: `文件删除成功: ${file.name}`,
                  source: 'FileScreen',
                }));
              } else {
                Alert.alert('错误', '删除文件失败');
              }
            } catch (error) {
              console.error('删除文件失败:', error);
              Alert.alert('错误', `删除文件失败: ${error.message}`);
              store.dispatch(addLog({
                level: 'error',
                message: `删除文件失败: ${error.message}`,
                source: 'FileScreen',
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

  const renderFileItem = ({ item }) => {
    return (
      <View style={styles.fileItem}>
        <View style={styles.fileInfo}>
          <Ionicons 
            name={getFileIcon(item.type)} 
            size={40} 
            color={getFileIconColor(item.type)} 
          />
          <View style={styles.fileDetails}>
            <Text style={styles.fileName}>{item.name}</Text>
            <Text style={styles.fileType}>{item.type}</Text>
            <Text style={styles.fileSize}>{formatFileSize(item.size)}</Text>
            {item.compressedAt && (
              <Text style={styles.fileMeta}>压缩时间: {new Date(item.compressedAt).toLocaleString()}</Text>
            )}
            {item.convertedAt && (
              <Text style={styles.fileMeta}>转换时间: {new Date(item.convertedAt).toLocaleString()}</Text>
            )}
            {item.pickedAt && (
              <Text style={styles.fileMeta}>选择时间: {new Date(item.pickedAt).toLocaleString()}</Text>
            )}
          </View>
        </View>
        <View style={styles.fileActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleCompressFile(item)}
          >
            <Ionicons name="compress-outline" size={24} color="#007AFF" />
            <Text style={styles.actionButtonText}>压缩</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleConvertFile(item)}
          >
            <Ionicons name="swap-horizontal-outline" size={24} color="#4CAF50" />
            <Text style={styles.actionButtonText}>转换</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleReadFile(item)}
          >
            <Ionicons name="volume-high-outline" size={24} color="#FF9800" />
            <Text style={styles.actionButtonText}>朗读</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleShareFile(item)}
          >
            <Ionicons name="share-social-outline" size={24} color="#9C27B0" />
            <Text style={styles.actionButtonText}>分享</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDeleteFile(item)}
          >
            <Ionicons name="trash-outline" size={24} color="#F44336" />
            <Text style={[styles.actionButtonText, styles.deleteButtonText]}>删除</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const getFileIcon = (fileType) => {
    if (fileType.includes('text') || fileType.includes('txt')) {
      return 'document-text-outline';
    } else if (fileType.includes('pdf')) {
      return 'document-outline';
    } else if (fileType.includes('image')) {
      return 'image-outline';
    } else if (fileType.includes('audio')) {
      return 'musical-notes-outline';
    } else if (fileType.includes('video')) {
      return 'videocam-outline';
    } else if (fileType.includes('zip') || fileType.includes('compressed')) {
      return 'cube-outline';
    } else {
      return 'document-outline';
    }
  };

  const getFileIconColor = (fileType) => {
    if (fileType.includes('text') || fileType.includes('txt')) {
      return '#007AFF';
    } else if (fileType.includes('pdf')) {
      return '#F44336';
    } else if (fileType.includes('image')) {
      return '#4CAF50';
    } else if (fileType.includes('audio')) {
      return '#FF9800';
    } else if (fileType.includes('video')) {
      return '#9C27B0';
    } else if (fileType.includes('zip') || fileType.includes('compressed')) {
      return '#607D8B';
    } else {
      return '#757575';
    }
  };

  const formatFileSize = (size) => {
    if (!size) return '未知大小';
    if (size < 1024) {
      return `${size} B`;
    } else if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(2)} KB`;
    } else if (size < 1024 * 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(2)} MB`;
    } else {
      return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>文件管理</Text>
      
      {/* 操作按钮 */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.disabledButton]}
          onPress={handlePickFile}
          disabled={isLoading}
        >
          <Ionicons name="add-circle-outline" size={24} color="#fff" />
          <Text style={styles.primaryButtonText}>选择文件</Text>
        </TouchableOpacity>
      </View>

      {/* 文件列表 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>文件列表</Text>
        {files.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="folder-outline" size={64} color="#999" />
            <Text style={styles.emptyStateText}>暂无文件</Text>
            <Text style={styles.emptyStateHint}>请点击上方按钮选择文件</Text>
          </View>
        ) : (
          <FlatList
            data={files}
            renderItem={renderFileItem}
            keyExtractor={(item) => item.id}
            style={styles.fileList}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
            }
          />
        )}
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
  fileList: {
    maxHeight: 500,
  },
  fileItem: {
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
  },
  fileInfo: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  fileDetails: {
    flex: 1,
    marginLeft: 15,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  fileType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  fileMeta: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  fileActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginRight: 10,
    marginBottom: 8,
    backgroundColor: '#F5F5F5',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#333',
    marginLeft: 5,
  },
  deleteButton: {
    backgroundColor: '#FFF3F3',
  },
  deleteButtonText: {
    color: '#F44336',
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

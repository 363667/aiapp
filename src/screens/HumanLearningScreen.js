import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { humanLearningService, databaseService } from '../services';

export default function HumanLearningScreen() {
  const [subjects, setSubjects] = useState({});
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [isLearning, setIsLearning] = useState(false);
  const [learningProgress, setLearningProgress] = useState(0);
  const [importedFiles, setImportedFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubjects();
    loadImportedFiles();
  }, []);

  const loadSubjects = async () => {
    try {
      const subjectsData = await humanLearningService.getSubjects();
      setSubjects(subjectsData);
    } catch (error) {
      console.error('加载学科数据失败:', error);
      Alert.alert('错误', '加载学科数据失败');
    } finally {
      setIsLoading(false);
    }
  };

  const loadImportedFiles = async () => {
    try {
      const files = await humanLearningService.getImportedFiles();
      setImportedFiles(files);
    } catch (error) {
      console.error('加载导入文件失败:', error);
    }
  };

  const handleSubjectSelect = (subject) => {
    setSelectedSubject(subject);
    setSelectedTopic(null);
  };

  const handleTopicSelect = (topic) => {
    setSelectedTopic(topic);
  };

  const handleStartLearning = async () => {
    if (!selectedSubject || !selectedTopic) {
      Alert.alert('错误', '请选择学科和主题');
      return;
    }

    try {
      await humanLearningService.startLearning(selectedSubject.id, selectedTopic.id);
      setIsLearning(true);
      setLearningProgress(0);
      
      // 记录使用统计
      await databaseService.updateUsageStats('human_learning');
      
      Alert.alert('成功', `开始学习: ${selectedSubject.name} - ${selectedTopic.name}`);
    } catch (error) {
      console.error('开始学习失败:', error);
      Alert.alert('错误', '开始学习失败');
    }
  };

  const handleEndLearning = async () => {
    if (!isLearning) return;

    try {
      await humanLearningService.endLearning(learningProgress);
      setIsLearning(false);
      setLearningProgress(0);
      setSelectedSubject(null);
      setSelectedTopic(null);
      
      // 重新加载学科数据以更新进度
      await loadSubjects();
      
      Alert.alert('成功', '学习已完成');
    } catch (error) {
      console.error('结束学习失败:', error);
      Alert.alert('错误', '结束学习失败');
    }
  };

  const handleImportFile = async () => {
    try {
      const file = await humanLearningService.importFile();
      if (file) {
        await loadImportedFiles();
        Alert.alert('成功', `文件导入成功: ${file.name}`);
      }
    } catch (error) {
      console.error('导入文件失败:', error);
      Alert.alert('错误', '导入文件失败');
    }
  };

  const handleResetProgress = async () => {
    Alert.alert(
      '重置进度',
      '确定要重置所有学习进度吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            try {
              await humanLearningService.resetProgress();
              await loadSubjects();
              Alert.alert('成功', '学习进度已重置');
            } catch (error) {
              console.error('重置进度失败:', error);
              Alert.alert('错误', '重置进度失败');
            }
          },
        },
      ]
    );
  };

  const renderSubjectItem = ({ item }) => {
    const subject = subjects[item];
    return (
      <TouchableOpacity
        style={[
          styles.subjectItem,
          selectedSubject?.id === subject.id && styles.selectedSubjectItem,
        ]}
        onPress={() => handleSubjectSelect(subject)}
        activeOpacity={0.8}
      >
        <View style={[styles.subjectIcon, { backgroundColor: selectedSubject?.id === subject.id ? '#E3F2FD' : '#F5F5F5' }]}>
          <Ionicons
            name={getSubjectIcon(subject.id)}
            size={24}
            color={selectedSubject?.id === subject.id ? '#007AFF' : '#666'}
          />
        </View>
        <View style={styles.subjectInfo}>
          <Text
            style={[
              styles.subjectName,
              selectedSubject?.id === subject.id && styles.selectedSubjectName,
            ]}
          >
            {subject.name}
          </Text>
          <Text style={styles.subjectDescription}>{subject.description}</Text>
          <View style={styles.subjectProgress}>
            <View style={styles.subjectProgressBar}>
              <View
                style={[
                  styles.subjectProgressFill,
                  { width: `${getSubjectProgress(subject)}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {getSubjectProgress(subject)}%
            </Text>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={selectedSubject?.id === subject.id ? '#007AFF' : '#999'}
        />
      </TouchableOpacity>
    );
  };

  const renderTopicItem = ({ item }) => {
    return (
      <TouchableOpacity
        style={[
          styles.topicItem,
          selectedTopic?.id === item.id && styles.selectedTopicItem,
        ]}
        onPress={() => handleTopicSelect(item)}
      >
        <Text
          style={[
            styles.topicName,
            selectedTopic?.id === item.id && styles.selectedTopicName,
          ]}
        >
          {item.name}
        </Text>
        <View style={styles.topicProgressContainer}>
          <View style={styles.topicProgressBar}>
            <View
              style={[
                styles.topicProgressFill,
                { width: `${item.progress}%` },
              ]}
            />
          </View>
          <Text style={styles.topicProgressText}>{item.progress}%</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFileItem = ({ item }) => {
    return (
      <View style={styles.fileItem}>
        <Ionicons
          name="document"
          size={24}
          color="#007AFF"
        />
        <View style={styles.fileInfo}>
          <Text style={styles.fileName}>{item.name}</Text>
          <Text style={styles.fileSize}>{formatFileSize(item.size)}</Text>
          <Text style={styles.fileDate}>
            {new Date(item.importedAt).toLocaleString()}
          </Text>
        </View>
      </View>
    );
  };

  const getSubjectIcon = (subjectId) => {
    const iconMap = {
      traditionalChineseMedicine: 'medical',
      westernMedicine: 'heart',
      astronomy: 'planet',
      geography: 'earth',
      network: 'wifi',
      mathematics: 'calculator',
    };
    return iconMap[subjectId] || 'book';
  };

  const getSubjectProgress = (subject) => {
    if (!subject.topics || subject.topics.length === 0) return 0;
    const totalProgress = subject.topics.reduce((sum, topic) => sum + topic.progress, 0);
    return Math.round(totalProgress / subject.topics.length);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载学科数据...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Image
          source={{ uri: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=educational%20background%20with%20blue%20and%20green%20gradients%20and%20knowledge%20symbols&image_size=landscape_16_9' }}
          style={styles.headerBackground}
          resizeMode="cover"
        />
        <View style={styles.headerOverlay}>
          <Text style={styles.title}>人类学习系统</Text>
          <Text style={styles.subtitle}>探索知识的海洋</Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {/* 学习控制区域 */}
        <View style={styles.controlSection}>
          <Text style={styles.sectionTitle}>学习控制</Text>
          
          <View style={styles.learningControls}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                styles.startButton,
                isLearning && styles.disabledButton,
              ]}
              onPress={handleStartLearning}
              disabled={isLearning || !selectedSubject || !selectedTopic}
            >
              <Ionicons name="play" size={20} color="#fff" />
              <Text style={styles.controlButtonText}>开始学习</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.controlButton,
                styles.endButton,
                !isLearning && styles.disabledButton,
              ]}
              onPress={handleEndLearning}
              disabled={!isLearning}
            >
              <Ionicons name="stop" size={20} color="#fff" />
              <Text style={styles.controlButtonText}>结束学习</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.controlButton}
              onPress={handleImportFile}
            >
              <Ionicons name="cloud-upload" size={20} color="#007AFF" />
              <Text style={[styles.controlButtonText, { color: '#007AFF' }]}>
                导入文件
              </Text>
            </TouchableOpacity>
          </View>

          {isLearning && (
            <View style={styles.progressSection}>
              <Text style={styles.progressSectionTitle}>学习进度</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${learningProgress}%` },
                  ]}
                />
              </View>
              <View style={styles.progressControls}>
                <TouchableOpacity
                  style={styles.progressButton}
                  onPress={() => setLearningProgress(Math.max(0, learningProgress - 10))}
                >
                  <Ionicons name="remove" size={20} color="#666" />
                </TouchableOpacity>
                <Text style={styles.progressValue}>{learningProgress}%</Text>
                <TouchableOpacity
                  style={styles.progressButton}
                  onPress={() => setLearningProgress(Math.min(100, learningProgress + 10))}
                >
                  <Ionicons name="add" size={20} color="#666" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 学科列表 */}
        <View style={styles.subjectsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>内置学科</Text>
            <TouchableOpacity onPress={handleResetProgress}>
              <Text style={styles.resetButton}>重置进度</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={Object.keys(subjects)}
            keyExtractor={(item) => item}
            renderItem={renderSubjectItem}
            scrollEnabled={false}
          />
        </View>

        {/* 主题列表 */}
        {selectedSubject && (
          <View style={styles.topicsSection}>
            <Text style={styles.sectionTitle}>
              {selectedSubject.name} - 学习主题
            </Text>
            
            <FlatList
              data={selectedSubject.topics}
              keyExtractor={(item) => item.id}
              renderItem={renderTopicItem}
              scrollEnabled={false}
            />
          </View>
        )}

        {/* 导入文件列表 */}
        <View style={styles.filesSection}>
          <Text style={styles.sectionTitle}>导入文件</Text>
          
          {importedFiles.length > 0 ? (
            <FlatList
              data={importedFiles}
              keyExtractor={(item) => item.id}
              renderItem={renderFileItem}
              scrollEnabled={false}
            />
          ) : (
            <Text style={styles.emptyText}>暂无导入文件</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    height: 180,
    position: 'relative',
  },
  headerBackground: {
    width: '100%',
    height: '100%',
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    marginTop: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  scrollView: {
    flex: 1,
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
  controlSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  learningControls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
    flex: 1,
    justifyContent: 'center',
  },
  startButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  endButton: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  disabledButton: {
    opacity: 0.5,
  },
  controlButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  },
  progressSection: {
    marginTop: 20,
  },
  progressSectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 12,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 6,
  },
  progressControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  progressButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 50,
    textAlign: 'center',
  },
  subjectsSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resetButton: {
    fontSize: 14,
    color: '#F44336',
  },
  subjectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedSubjectItem: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  subjectIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  subjectInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  selectedSubjectName: {
    color: '#007AFF',
  },
  subjectDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  subjectProgress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subjectProgressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    marginRight: 8,
    overflow: 'hidden',
  },
  subjectProgressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#999',
    minWidth: 35,
  },
  topicsSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
  topicItem: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedTopicItem: {
    backgroundColor: '#E3F2FD',
    borderColor: '#007AFF',
  },
  topicName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 12,
  },
  selectedTopicName: {
    color: '#007AFF',
  },
  topicProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topicProgressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  topicProgressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 4,
  },
  topicProgressText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    minWidth: 35,
  },
  filesSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 20,
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  fileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  fileSize: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  fileDate: {
    fontSize: 12,
    color: '#999',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
});


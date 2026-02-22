import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Image,
  Modal,
  Dimensions,
  Animated,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useSelector, useDispatch } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import MessageBubble from '../components/MessageBubble';
import * as SplashScreen from 'expo-splash-screen';

import { voiceService, personalizationService, databaseService, doudouService, ggufModelService } from '../services';
import SmartAssistantService from '../services/SmartAssistantService';
import { updateIntimacyLevel } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';

// 保持启动屏幕可见直到明确隐藏
SplashScreen.preventAutoHideAsync();



export default function HomeScreen({ navigation }) {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState('https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20friendly%20female%20AI%20assistant%20avatar%20with%20blue%20background%20minimalist%20design&image_size=square');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState([]);
  const scrollViewRef = useRef(null);
  
  const settings = useSelector((state) => state.settings);
  const voice = useSelector((state) => state.voice);
  const dev = useSelector((state) => state.dev);

  // 女性头像选项
  const femaleAvatars = [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20friendly%20female%20AI%20assistant%20avatar%20with%20blue%20background%20minimalist%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20female%20AI%20avatar%20with%20purple%20background%20elegant%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=friendly%20female%20AI%20avatar%20with%20green%20background%20natural%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20female%20AI%20avatar%20with%20pink%20background%20cute%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20female%20AI%20avatar%20with%20white%20background%20clean%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=friendly%20female%20AI%20avatar%20with%20orange%20background%20warm%20design&image_size=square',
  ];

  // 下载头像
  const downloadAvatar = async (avatarUrl) => {
    try {
      setIsDownloading(true);
      
      // 检查是否有写入权限
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('权限错误', '需要存储权限才能下载头像');
        setIsDownloading(false);
        return;
      }

      // 生成文件名
      const fileName = `avatar_${Date.now()}.png`;
      const downloadPath = `${FileSystem.documentDirectory}${fileName}`;

      // 下载文件
      const downloadResult = await FileSystem.downloadAsync(
        avatarUrl,
        downloadPath
      );

      if (downloadResult && downloadResult.status === 200) {
        // 保存到相册
        const asset = await MediaLibrary.createAssetAsync(downloadResult.uri);
        await MediaLibrary.createAlbumAsync('AI Assistant', asset, false);
        
        Alert.alert('成功', '头像已下载到相册');
      } else {
        Alert.alert('错误', '下载失败，请重试');
      }
    } catch (error) {
      console.error('下载头像失败:', error);
      Alert.alert('错误', '下载失败，请重试');
    } finally {
      setIsDownloading(false);
    }
  };

  // 选择头像
  const selectAvatar = (avatarUrl) => {
    setSelectedAvatar(avatarUrl);
    setAvatarModalVisible(false);
  };

  useEffect(() => {
    initializeHome();
  }, []);

  useEffect(() => {
    generateGreeting();
  }, [settings.aiName, settings.intimacyLevel]);

  const initializeHome = async () => {
    try {
      // 生成问候语
      generateGreeting();
      
      // 加载历史消息
      await loadMessages();
      
      // 更新亲密度（每天首次打开应用增加0.1）
      dispatch(updateIntimacyLevel(0.1));
      
      // 记录使用统计
      await databaseService.updateUsageStats('home_screen');
      
      setIsLoading(false);
      
      // 隐藏启动屏幕
      await SplashScreen.hideAsync();
    } catch (error) {
      console.error('初始化首页失败:', error);
      setIsLoading(false);
      await SplashScreen.hideAsync();
    }
  };

  const generateGreeting = () => {
    const hour = new Date().getHours();
    let timeGreeting = '';
    
    if (hour < 6) {
      timeGreeting = '夜深了';
    } else if (hour < 12) {
      timeGreeting = '早上好';
    } else if (hour < 14) {
      timeGreeting = '中午好';
    } else if (hour < 18) {
      timeGreeting = '下午好';
    } else {
      timeGreeting = '晚上好';
    }
    
    // 根据亲密度生成不同的问候语
    if (settings.intimacyLevel >= 8) {
      setGreeting(`${timeGreeting}，亲爱的！今天过得怎么样？`);
    } else if (settings.intimacyLevel >= 5) {
      setGreeting(`${timeGreeting}！有什么可以帮你的吗？`);
    } else {
      setGreeting(`${timeGreeting}，${settings.aiName}随时为您服务。`);
    }
  };

  const loadMessages = async () => {
    try {
      const savedMessages = await databaseService.getChatHistory(20);
      if (savedMessages.length === 0) {
        // 添加欢迎消息
        const welcomeMessage = {
          id: Date.now().toString(),
          text: greeting,
          sender: 'ai',
          timestamp: new Date().toISOString(),
        };
        setMessages([welcomeMessage]);
        await databaseService.saveChatMessage(welcomeMessage);
      } else {
        setMessages(savedMessages);
      }
    } catch (error) {
      console.error('加载消息失败:', error);
    }
  };

  const handleVoiceControl = async () => {
    try {
      if (isListening) {
        await voiceService.stopListening();
        setIsListening(false);
      } else {
        setIsListening(true);
        const result = await voiceService.startListening();
        
        if (result && result.text) {
          handleSendMessage(result.text);
          
          // 检查是否是开发者模式指令
          if (result.text.toLowerCase().includes('开发者模式')) {
            handleDevMode();
          }
        }
        
        setIsListening(false);
      }
    } catch (error) {
      console.error('语音控制失败:', error);
      setIsListening(false);
      Alert.alert('错误', '语音识别失败，请重试');
    }
  };

  const handleSendMessage = async (text) => {
    if (!text.trim()) return;

    // 添加用户消息
    const userMessage = {
      id: Date.now().toString(),
      text: text.trim(),
      sender: 'user',
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMessage]);
    await databaseService.saveChatMessage(userMessage);

    // 清空输入框
    setInputText('');

    // 使用豆包服务生成AI回复
    setTimeout(async () => {
      try {
        const aiResponse = await doudouService.processMessage(text.trim());
        const aiMessage = {
          id: (Date.now() + 1).toString(),
          text: aiResponse,
          sender: 'ai',
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, aiMessage]);
        await databaseService.saveChatMessage(aiMessage);
      } catch (error) {
        console.error('生成回复失败:', error);
        const errorMessage = {
          id: (Date.now() + 1).toString(),
          text: '抱歉，我刚才有点忙，你能再说一遍吗？',
          sender: 'ai',
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, errorMessage]);
        await databaseService.saveChatMessage(errorMessage);
      }
    }, 1000);
  };

  // 切换选择模式
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedMessages([]);
  };

  // 切换消息选择状态
  const toggleMessageSelection = (messageId) => {
    if (selectedMessages.includes(messageId)) {
      setSelectedMessages(selectedMessages.filter(id => id !== messageId));
    } else {
      setSelectedMessages([...selectedMessages, messageId]);
    }
  };

  // 批量复制
  const handleBatchCopy = async () => {
    if (selectedMessages.length === 0) return;

    const selectedMsgs = messages.filter(msg => selectedMessages.includes(msg.id));
    const textToCopy = selectedMsgs.map(msg => `${msg.sender === 'user' ? '你: ' : 'AI: '}${msg.text}`).join('\n');

    try {
      await Clipboard.setStringAsync(textToCopy);
      Alert.alert('成功', '内容已复制到剪贴板');
      setIsSelectionMode(false);
      setSelectedMessages([]);
    } catch (error) {
      Alert.alert('错误', '复制失败，请重试');
    }
  };

  // 批量转发
  const handleBatchShare = async () => {
    if (selectedMessages.length === 0) return;

    const selectedMsgs = messages.filter(msg => selectedMessages.includes(msg.id));
    const textToShare = selectedMsgs.map(msg => `${msg.sender === 'user' ? '你: ' : 'AI: '}${msg.text}`).join('\n\n---\n\n');

    try {
      await Sharing.share({
        message: textToShare,
        title: `分享${selectedMessages.length}条消息`,
      });
      setIsSelectionMode(false);
      setSelectedMessages([]);
    } catch (error) {
      Alert.alert('错误', '分享失败，请重试');
    }
  };

  // 批量收藏
  const handleBatchFavorite = async () => {
    if (selectedMessages.length === 0) return;

    try {
      const selectedMsgs = messages.filter(msg => selectedMessages.includes(msg.id));
      for (const msg of selectedMsgs) {
        await databaseService.saveFavorite({
          content: msg.text,
          type: msg.sender,
          timestamp: Date.now(),
        });
      }
      Alert.alert('成功', `已收藏${selectedMessages.length}条消息`);
      setIsSelectionMode(false);
      setSelectedMessages([]);
    } catch (error) {
      Alert.alert('错误', '收藏失败，请重试');
    }
  };

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedMessages.length === messages.length) {
      setSelectedMessages([]);
    } else {
      setSelectedMessages(messages.map(msg => msg.id));
    }
  };

  const handleMenuPress = () => {
    navigation.openDrawer();
  };

  const handleDevMode = () => {
    if (dev.isEnabled && dev.isAuthenticated) {
      navigation.navigate('DevMode');
    } else {
      Alert.alert(
        '开发者模式',
        '请输入开发者密码以启用开发者模式',
        [
          { text: '取消', style: 'cancel' },
          { text: '确定', onPress: () => navigation.navigate('DevMode') },
        ]
      );
    }
  };

  const handleSettings = () => {
    navigation.navigate('Settings');
  };

  const handleVoiceSettings = () => {
    navigation.navigate('Voice');
  };

  const handleGameAssistant = () => {
    navigation.navigate('Game');
  };

  const handleSync = () => {
    navigation.navigate('Sync');
  };

  const handleHelp = () => {
    navigation.navigate('Help');
  };

  // 测试GGUF模型
  const testGGUFModel = async () => {
    try {
      Alert.alert('测试GGUF模型', '正在测试GGUF模型功能...');
      
      // 测试运行GGUF模型
      const result = await ggufModelService.runModel('test-model.gguf', '你好，我是GGUF模型测试', {
        nThreads: 4,
        nCtx: 2048,
        quantization: 'int8',
      });
      
      Alert.alert('测试结果', `GGUF模型测试成功！\n\n生成的回复：${result.generatedText}`);
      
      // 添加到消息列表
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        text: result.generatedText,
        sender: 'ai',
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, aiMessage]);
      await databaseService.saveChatMessage(aiMessage);
    } catch (error) {
      console.error('测试GGUF模型失败:', error);
      Alert.alert('测试失败', `GGUF模型测试失败：${error.message}`);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Animated.View style={[
          styles.loadingSpinnerContainer,
          {
            opacity: Animated.multiply(
              Animated.sin(Animated.timing(new Animated.Value(0), {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
                repeat: -1,
              }).start().value * Math.PI * 2),
              0.5
            ) + 0.5
          }
        ]}>
          <ActivityIndicator size="large" color="#007AFF" />
        </Animated.View>
        <Animated.Text 
          style={[
            styles.loadingText,
            {
              opacity: Animated.timing(new Animated.Value(0), {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
              }).start().value
            }
          ]}
        >
          加载中...
        </Animated.Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      {/* 头部 */}
      <View style={styles.header}>
        {isSelectionMode ? (
          <View style={styles.selectionHeader}>
            <Text style={styles.selectionTitle}>选择消息</Text>
            <TouchableOpacity
              style={styles.selectAllButton}
              onPress={toggleSelectAll}
            >
              <Text style={styles.selectAllText}>
                {selectedMessages.length === messages.length ? '取消全选' : '全选'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{settings.aiName}</Text>
            <Text style={styles.headerSubtitle}>{greeting}</Text>
          </View>
        )}
        <View style={styles.headerActions}>
          {!isSelectionMode && (
            <TouchableOpacity 
              style={styles.avatarButton}
              onPress={() => setAvatarModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.avatar}>
                <ExpoImage
                  source={{ uri: selectedAvatar }}
                  style={styles.avatarImage}
                  contentFit="cover"
                  transition={300}
                />
              </View>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={toggleSelectionMode}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isSelectionMode ? 'close' : 'checkbox-outline'}
              size={24}
              color={isSelectionMode ? '#FF3B30' : '#333'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* 聊天区域 */}
      <KeyboardAvoidingView 
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={scrollViewRef}
          data={messages}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.messageItemContainer}>
              {isSelectionMode && (
                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => toggleMessageSelection(item.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={selectedMessages.includes(item.id) ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={selectedMessages.includes(item.id) ? '#007AFF' : '#666'}
                  />
                </TouchableOpacity>
              )}
              <MessageBubble message={item} />
            </View>
          )}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          // 性能优化参数
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          initialNumToRender={20}
          updateCellsBatchingPeriod={100}
          scrollEventThrottle={16}
          extraData={isSelectionMode}
        />

        {/* 输入区域 */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={[
              styles.voiceButton,
              isListening && styles.voiceButtonActive,
            ]}
            onPress={handleVoiceControl}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={isListening ? "stop-circle" : "mic"} 
              size={28} 
              color={isListening ? "#fff" : "#007AFF"} 
            />
          </TouchableOpacity>
          
          <TextInput
            style={styles.textInput}
            placeholder="输入消息..."
            placeholderTextColor="#999"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSendMessage(inputText)}
            returnKeyType="send"
            multiline
            maxLength={500}
          />
          
          <TouchableOpacity
            style={[
              styles.sendButton,
              !inputText.trim() && styles.sendButtonDisabled,
            ]}
            onPress={() => handleSendMessage(inputText)}
            disabled={!inputText.trim()}
            activeOpacity={0.7}
          >
            <Ionicons 
              name="send" 
              size={24} 
              color={inputText.trim() ? "#007AFF" : "#ccc"} 
            />
          </TouchableOpacity>
        </View>

        {/* GGUF模型测试按钮 */}
        <TouchableOpacity
          style={styles.ggufTestButton}
          onPress={testGGUFModel}
          activeOpacity={0.7}
        >
          <Ionicons name="flask-outline" size={16} color="#FFFFFF" />
          <Text style={styles.ggufTestButtonText}>测试GGUF模型</Text>
        </TouchableOpacity>

        {/* 批量操作工具栏 */}
        {isSelectionMode && selectedMessages.length > 0 && (
          <View style={styles.batchToolbar}>
            <View style={styles.batchToolbarContent}>
              <Text style={styles.batchCount}>
                已选择 {selectedMessages.length} 条消息
              </Text>
              <View style={styles.batchActions}>
                <TouchableOpacity
                  style={styles.batchActionButton}
                  onPress={handleBatchCopy}
                  activeOpacity={0.7}
                >
                  <Ionicons name="copy-outline" size={20} color="#007AFF" />
                  <Text style={styles.batchActionText}>复制</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.batchActionButton}
                  onPress={handleBatchShare}
                  activeOpacity={0.7}
                >
                  <Ionicons name="share-outline" size={20} color="#007AFF" />
                  <Text style={styles.batchActionText}>转发</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.batchActionButton}
                  onPress={handleBatchFavorite}
                  activeOpacity={0.7}
                >
                  <Ionicons name="heart-outline" size={20} color="#007AFF" />
                  <Text style={styles.batchActionText}>收藏</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>

      {/* 豆包特色功能卡片 */}
      <View style={styles.doudouFeatures}>
        <Text style={styles.featuresTitle}>常用工具</Text>
        <View style={styles.featuresGrid}>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#E6F2FF' }]}>
              <Ionicons name="calculator" size={28} color="#007AFF" />
            </View>
            <Text style={styles.featureText}>计算器</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#F0E6FF' }]}>
              <Ionicons name="language" size={28} color="#9C27B0" />
            </View>
            <Text style={styles.featureText}>翻译</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#E6FFF2' }]}>
              <Ionicons name="partly-sunny" size={28} color="#4CAF50" />
            </View>
            <Text style={styles.featureText}>天气</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#FFF3E6' }]}>
              <Ionicons name="code-slash" size={28} color="#FF9800" />
            </View>
            <Text style={styles.featureText}>代码生成</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.featuresGrid}>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#FFE6E6' }]}>
              <Ionicons name="document-text" size={28} color="#F44336" />
            </View>
            <Text style={styles.featureText}>文章生成</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#FFF9E6' }]}>
              <Ionicons name="book" size={28} color="#FFC107" />
            </View>
            <Text style={styles.featureText}>诗歌创作</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#E6F9FF' }]}>
              <Ionicons name="calendar" size={28} color="#00BCD4" />
            </View>
            <Text style={styles.featureText}>日程管理</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate('ToolCenter')}
            activeOpacity={0.7}
          >
            <View style={[styles.featureIcon, { backgroundColor: '#F3E6FF' }]}>
              <Ionicons name="restaurant" size={28} color="#673AB7" />
            </View>
            <Text style={styles.featureText}>菜谱推荐</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 头像选择模态框 */}
      <Modal
        visible={avatarModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>选择头像</Text>
              <TouchableOpacity
                onPress={() => setAvatarModalVisible(false)}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.avatarGrid}>
              {femaleAvatars.map((avatar, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.avatarOption}
                  onPress={() => selectAvatar(avatar)}
                  activeOpacity={0.7}
                >
                  <ExpoImage
                    source={{ uri: avatar }}
                    style={styles.avatarOptionImage}
                    contentFit="cover"
                    transition={300}
                    
                  />
                  <TouchableOpacity
                    style={styles.downloadButton}
                    onPress={() => downloadAvatar(avatar)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="download-outline" size={20} color="#007AFF" />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Text style={styles.modalFooterText}>
                点击头像选择，点击下载图标保存到相册
              </Text>
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  loadingSpinnerContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerContent: {
    flex: 1,
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  avatarButton: {
    padding: 4,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  voiceButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  voiceButtonActive: {
    backgroundColor: '#FF3B30',
  },
  textInput: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    backgroundColor: '#F5F5F5',
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  sendButtonDisabled: {
    backgroundColor: '#F0F0F0',
  },
  ggufTestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 10,
    alignSelf: 'center',
  },
  ggufTestButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  quickActionButton: {
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  quickActionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  // 批量操作相关样式
  selectionHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  selectAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  selectAllText: {
    fontSize: 14,
    color: '#007AFF',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  messageItemContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  checkboxContainer: {
    marginRight: 12,
    marginTop: 4,
    justifyContent: 'center',
  },
  batchToolbar: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  batchToolbarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  batchCount: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  batchActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  batchActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginLeft: 12,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
  },
  batchActionText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#007AFF',
  },
  // 头像选择模态框样式
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  avatarOption: {
    width: '30%',
    aspectRatio: 1,
    marginBottom: 20,
    position: 'relative',
  },
  avatarOptionImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  downloadButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  modalFooter: {
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  modalFooterText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  // 豆包特色功能卡片样式
  doudouFeatures: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  featuresGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  featureCard: {
    width: '23%',
    alignItems: 'center',
  },
  featureIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});
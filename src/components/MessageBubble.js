import React, { memo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Share,
  Platform,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Video } from 'expo-av';
import { databaseService } from '../services';

const { width: screenWidth } = Dimensions.get('window');

const MessageBubble = memo(({ message }) => {
  const [showMenu, setShowMenu] = useState(false);

  // 复制文本
  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(message.text);
      Alert.alert('成功', '内容已复制到剪贴板');
      setShowMenu(false);
    } catch (error) {
      Alert.alert('错误', '复制失败，请重试');
    }
  };

  // 转发内容
  const handleShare = async () => {
    try {
      if (Platform.OS === 'web') {
        // Web平台使用原生分享API
        if (navigator.share) {
          await navigator.share({
            title: 'AI助手回复',
            text: message.text,
          });
        } else {
          // 降级方案：复制到剪贴板
          await Clipboard.setStringAsync(message.text);
          Alert.alert('提示', '内容已复制，请手动分享');
        }
      } else {
        // 移动平台使用Expo Share
        const result = await Share.share({
          message: message.text,
          title: 'AI助手回复',
        });
      }
      setShowMenu(false);
    } catch (error) {
      Alert.alert('错误', '分享失败，请重试');
    }
  };

  // 收藏内容
  const handleFavorite = async () => {
    try {
      await databaseService.saveFavorite({
        content: message.text,
        type: message.sender === 'user' ? 'user' : 'ai',
        timestamp: Date.now(),
      });
      Alert.alert('成功', '内容已收藏');
      setShowMenu(false);
    } catch (error) {
      Alert.alert('错误', '收藏失败，请重试');
    }
  };

  // 保存为文件
  const handleSaveAsFile = async () => {
    try {
      if (Platform.OS === 'web') {
        // Web平台：创建下载链接
        const blob = new Blob([message.text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ai-response-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        // 移动平台：使用FileSystem
        const fileUri = `${FileSystem.documentDirectory}ai-response-${Date.now()}.txt`;
        await FileSystem.writeAsStringAsync(fileUri, message.text);
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/plain',
            dialogTitle: '保存为文件',
          });
        } else {
          Alert.alert('提示', `文件已保存到: ${fileUri}`);
        }
      }
      setShowMenu(false);
    } catch (error) {
      Alert.alert('错误', '保存失败，请重试');
    }
  };

  const [videoStatus, setVideoStatus] = useState({});

  // 处理视频加载状态
  const handleVideoStatusUpdate = (status) => {
    setVideoStatus(() => status);
  };

  // 渲染媒体内容
  const renderMediaContent = () => {
    if (message.imageUri) {
      return (
        <TouchableOpacity 
          style={styles.mediaContainer}
          onPress={() => handleShare()}
          activeOpacity={0.9}
        >
          <Image 
            source={{ uri: message.imageUri }} 
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.mediaOverlay}>
            <Ionicons name="expand" size={24} color="#fff" />
          </View>
        </TouchableOpacity>
      );
    } else if (message.videoUri) {
      return (
        <TouchableOpacity 
          style={styles.mediaContainer}
          onPress={() => handleShare()}
          activeOpacity={0.9}
        >
          <Video
            source={{ uri: message.videoUri }}
            style={styles.video}
            useNativeControls
            resizeMode="cover"
            isLooping
            onPlaybackStatusUpdate={handleVideoStatusUpdate}
          />
        </TouchableOpacity>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.messageBubble,
          message.sender === 'user' ? styles.userMessage : styles.aiMessage,
          (message.imageUri || message.videoUri) && styles.mediaMessageBubble,
        ]}
        onLongPress={() => setShowMenu(true)}
        activeOpacity={0.7}
      >
        {message.text && (
          <Text style={[
            styles.messageText,
            message.sender === 'user' ? styles.userMessageText : styles.aiMessageText,
          ]}>
            {message.text}
          </Text>
        )}
        {renderMediaContent()}
      </TouchableOpacity>

      {/* 长按菜单 */}
      {showMenu && (
        <View style={styles.menuContainer}>
          {message.text && (
            <TouchableOpacity style={styles.menuItem} onPress={handleCopy}>
              <Ionicons name="copy-outline" size={20} color="#333" />
              <Text style={styles.menuItemText}>复制</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.menuItem} onPress={handleShare}>
            <Ionicons name="share-outline" size={20} color="#333" />
            <Text style={styles.menuItemText}>转发</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={handleFavorite}>
            <Ionicons name="heart-outline" size={20} color="#333" />
            <Text style={styles.menuItemText}>收藏</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={handleSaveAsFile}>
            <Ionicons name="download-outline" size={20} color="#333" />
            <Text style={styles.menuItemText}>保存</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => setShowMenu(false)}
          >
            <Ionicons name="close-outline" size={20} color="#333" />
            <Text style={styles.menuItemText}>取消</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
});

MessageBubble.displayName = 'MessageBubble';

const styles = StyleSheet.create({
  container: {
    maxWidth: '100%',
    marginBottom: 15,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
  },
  mediaMessageBubble: {
    padding: 8,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 4,
  },
  aiMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8E8E8',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  aiMessageText: {
    color: '#333',
  },
  mediaContainer: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: screenWidth * 0.7,
    height: screenWidth * 0.5,
    borderRadius: 12,
  },
  video: {
    width: screenWidth * 0.7,
    height: screenWidth * 0.5,
    borderRadius: 12,
  },
  mediaOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  menuContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    padding: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    alignSelf: 'flex-start',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  menuItemText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#333',
  },
});

export default MessageBubble;
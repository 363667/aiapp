import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import { databaseService } from '../services';

const FavoritesScreen = ({ navigation }) => {
  const [favorites, setFavorites] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // 加载收藏内容
  const loadFavorites = async () => {
    try {
      const data = await databaseService.getFavorites();
      setFavorites(data);
    } catch (error) {
      Alert.alert('错误', '加载收藏失败，请重试');
    }
  };

  // 初始加载
  useEffect(() => {
    loadFavorites();
  }, []);

  // 下拉刷新
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  // 删除收藏
  const handleDeleteFavorite = async (id) => {
    Alert.alert(
      '确认删除',
      '确定要删除这个收藏吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await databaseService.deleteFavorite(id);
              setFavorites(favorites.filter(item => item.id !== id));
              Alert.alert('成功', '收藏已删除');
            } catch (error) {
              Alert.alert('错误', '删除失败，请重试');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // 分享收藏
  const handleShareFavorite = async (favorite) => {
    try {
      if (Platform.OS === 'web') {
        // Web平台使用原生分享API
        if (navigator.share) {
          await navigator.share({
            title: '收藏内容',
            text: favorite.content,
          });
        } else {
          // 降级方案：复制到剪贴板
          await Clipboard.setStringAsync(favorite.content);
          Alert.alert('提示', '内容已复制，请手动分享');
        }
      } else {
        // 移动平台使用Expo Share
        const result = await Sharing.share({
          message: favorite.content,
          title: '收藏内容',
        });
      }
    } catch (error) {
      Alert.alert('错误', '分享失败，请重试');
    }
  };

  // 复制收藏内容
  const handleCopyFavorite = async (favorite) => {
    try {
      await Clipboard.setStringAsync(favorite.content);
      Alert.alert('成功', '内容已复制到剪贴板');
    } catch (error) {
      Alert.alert('错误', '复制失败，请重试');
    }
  };

  // 切换选择模式
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedItems([]);
  };

  // 切换选择状态
  const toggleItemSelection = (id) => {
    if (selectedItems.includes(id)) {
      setSelectedItems(selectedItems.filter(itemId => itemId !== id));
    } else {
      setSelectedItems([...selectedItems, id]);
    }
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedItems.length === 0) {
      Alert.alert('提示', '请先选择要删除的收藏');
      return;
    }

    Alert.alert(
      '确认删除',
      `确定要删除这${selectedItems.length}个收藏吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              for (const id of selectedItems) {
                await databaseService.deleteFavorite(id);
              }
              setFavorites(favorites.filter(item => !selectedItems.includes(item.id)));
              setSelectedItems([]);
              setIsSelectionMode(false);
              Alert.alert('成功', '收藏已删除');
            } catch (error) {
              Alert.alert('错误', '删除失败，请重试');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // 批量分享
  const handleBatchShare = () => {
    if (selectedItems.length === 0) {
      Alert.alert('提示', '请先选择要分享的收藏');
      return;
    }

    const selectedFavorites = favorites.filter(item => selectedItems.includes(item.id));
    const sharedContent = selectedFavorites.map(item => item.content).join('\n\n---\n\n');

    Sharing.share({
      message: sharedContent,
      title: `分享${selectedItems.length}个收藏`,
    });
  };

  // 清空所有收藏
  const handleClearAll = () => {
    Alert.alert(
      '确认清空',
      '确定要清空所有收藏吗？此操作不可恢复。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空',
          style: 'destructive',
          onPress: async () => {
            try {
              await databaseService.clearFavorites();
              setFavorites([]);
              setSelectedItems([]);
              setIsSelectionMode(false);
              Alert.alert('成功', '所有收藏已清空');
            } catch (error) {
              Alert.alert('错误', '清空失败，请重试');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  // 格式化时间
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 渲染收藏项
  const renderFavoriteItem = (favorite) => {
    const isSelected = selectedItems.includes(favorite.id);

    return (
      <TouchableOpacity
        key={favorite.id}
        style={styles.favoriteItem}
        onLongPress={() => {
          if (!isSelectionMode) {
            setIsSelectionMode(true);
            setSelectedItems([favorite.id]);
          }
        }}
        onPress={() => {
          if (isSelectionMode) {
            toggleItemSelection(favorite.id);
          }
        }}
        activeOpacity={0.7}
      >
        {isSelectionMode && (
          <View style={styles.checkboxContainer}>
            <Ionicons
              name={isSelected ? 'checkbox' : 'square-outline'}
              size={24}
              color={isSelected ? '#007AFF' : '#666'}
            />
          </View>
        )}
        <View style={styles.favoriteContent}>
          <Text style={styles.favoriteText} numberOfLines={3}>
            {favorite.content}
          </Text>
          <View style={styles.favoriteMeta}>
            <Text style={styles.favoriteType}>
              {favorite.type === 'user' ? '用户' : 'AI'}
            </Text>
            <Text style={styles.favoriteTime}>
              {formatTime(favorite.timestamp)}
            </Text>
          </View>
        </View>
        <View style={styles.favoriteActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleShareFavorite(favorite)}
          >
            <Ionicons name="share-outline" size={20} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleCopyFavorite(favorite)}
          >
            <Ionicons name="copy-outline" size={20} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteFavorite(favorite.id)}
          >
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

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
        <Text style={styles.headerTitle}>收藏管理</Text>
        <View style={styles.headerActions}>
          {isSelectionMode ? (
            <>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={handleBatchShare}
              >
                <Ionicons name="share-outline" size={24} color="#007AFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={handleBatchDelete}
              >
                <Ionicons name="trash-outline" size={24} color="#FF3B30" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={toggleSelectionMode}
              >
                <Ionicons name="close-outline" size={24} color="#333" />
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={toggleSelectionMode}
              >
                <Ionicons name="checkbox-outline" size={24} color="#333" />
              </TouchableOpacity>
              {favorites.length > 0 && (
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={handleClearAll}
                >
                  <Ionicons name="trash-outline" size={24} color="#FF3B30" />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>

      {/* 内容 */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {favorites.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={80} color="#E0E0E0" />
            <Text style={styles.emptyText}>暂无收藏</Text>
            <Text style={styles.emptySubText}>长按消息可将其添加到收藏</Text>
          </View>
        ) : (
          <View style={styles.favoritesList}>
            {favorites.map(renderFavoriteItem)}
          </View>
        )}
      </ScrollView>

      {/* 底部统计 */}
      {isSelectionMode && selectedItems.length > 0 && (
        <View style={styles.selectionFooter}>
          <BlurView intensity={80} tint="light" style={styles.selectionFooterBlur}>
            <Text style={styles.selectionCount}>
              已选择 {selectedItems.length} 项
            </Text>
            <View style={styles.selectionActions}>
              <TouchableOpacity
                style={styles.selectionButton}
                onPress={handleBatchShare}
              >
                <Ionicons name="share-outline" size={20} color="#007AFF" />
                <Text style={styles.selectionButtonText}>分享</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.selectionButton, styles.deleteButton]}
                onPress={handleBatchDelete}
              >
                <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                <Text style={[styles.selectionButtonText, styles.deleteButtonText]}>删除</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      )}
    </SafeAreaView>
  );
};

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
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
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
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#666',
    marginTop: 20,
  },
  emptySubText: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
  },
  favoritesList: {
    padding: 15,
  },
  favoriteItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  checkboxContainer: {
    marginRight: 12,
    justifyContent: 'center',
  },
  favoriteContent: {
    flex: 1,
    marginRight: 12,
  },
  favoriteText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 22,
    marginBottom: 8,
  },
  favoriteMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  favoriteType: {
    fontSize: 12,
    color: '#999',
    marginRight: 12,
  },
  favoriteTime: {
    fontSize: 12,
    color: '#999',
  },
  favoriteActions: {
    justifyContent: 'center',
  },
  actionButton: {
    padding: 8,
    marginBottom: 8,
  },
  selectionFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  selectionFooterBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  selectionCount: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginLeft: 12,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
  },
  selectionButtonText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#007AFF',
  },
  deleteButton: {
    backgroundColor: '#FFF5F5',
  },
  deleteButtonText: {
    color: '#FF3B30',
  },
});

export default FavoritesScreen;
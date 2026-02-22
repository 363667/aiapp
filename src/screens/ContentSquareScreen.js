import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// 模拟内容数据
const mockContents = [
  {
    id: '1',
    title: '春日的午后',
    content: '阳光洒在窗台上，微风轻拂着窗帘，这是一个美好的春日午后。',
    author: '豆包用户',
    type: '诗歌',
    likes: 128,
    comments: 32,
    shares: 16,
    timestamp: '2小时前',
  },
  {
    id: '2',
    title: 'JavaScript实用技巧',
    content: '1. 使用解构赋值简化代码\n2. 利用Promise处理异步操作\n3. 掌握箭头函数的使用场景',
    author: '编程爱好者',
    type: '技术',
    likes: 256,
    comments: 64,
    shares: 48,
    timestamp: '5小时前',
  },
  {
    id: '3',
    title: '家常菜谱推荐',
    content: '酸辣土豆丝\n材料：土豆、辣椒、醋\n做法：1. 土豆切丝泡水\n2. 热油爆香辣椒\n3. 翻炒土豆丝\n4. 加醋调味',
    author: '美食达人',
    type: '生活',
    likes: 192,
    comments: 48,
    shares: 32,
    timestamp: '1天前',
  },
  {
    id: '4',
    title: '旅行见闻',
    content: '在大理的日子里，每天都能看到蓝天白云，苍山洱海的美景让人流连忘返。',
    author: '旅行家',
    type: '感悟',
    likes: 176,
    comments: 56,
    shares: 40,
    timestamp: '2天前',
  },
];

export default function ContentSquareScreen({ navigation }) {
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [contents, setContents] = useState([]);
  const [filteredContents, setFilteredContents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const categories = ['全部', '诗歌', '技术', '生活', '感悟', '创意'];

  useEffect(() => {
    loadContents();
  }, []);

  useEffect(() => {
    filterContents();
  }, [contents, selectedCategory, searchQuery]);

  const loadContents = async () => {
    try {
      setIsLoading(true);
      // 模拟加载数据
      setTimeout(() => {
        setContents(mockContents);
        setIsLoading(false);
      }, 1000);
    } catch (error) {
      console.error('加载内容失败:', error);
      Alert.alert('错误', '加载内容失败，请重试');
      setIsLoading(false);
    }
  };

  const filterContents = () => {
    let filtered = contents;

    // 按分类筛选
    if (selectedCategory !== '全部') {
      filtered = filtered.filter(content => content.type === selectedCategory);
    }

    // 按搜索关键词筛选
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(content => 
        content.title.toLowerCase().includes(query) || 
        content.content.toLowerCase().includes(query) ||
        content.author.toLowerCase().includes(query)
      );
    }

    setFilteredContents(filtered);
  };

  const handleContentPress = (content) => {
    // 这里可以实现内容详情查看逻辑
    console.log('查看内容:', content.title);
    Alert.alert(
      content.title,
      `${content.content}\n\n作者: ${content.author}\n类型: ${content.type}\n${content.timestamp}`,
      [{ text: '关闭', style: 'cancel' }]
    );
  };

  const handleLike = (contentId) => {
    // 这里可以实现点赞逻辑
    console.log('点赞内容:', contentId);
    Alert.alert('提示', '点赞成功');
  };

  const handleComment = (contentId) => {
    // 这里可以实现评论逻辑
    console.log('评论内容:', contentId);
    Alert.alert('提示', '评论功能开发中');
  };

  const handleShare = (contentId) => {
    // 这里可以实现分享逻辑
    console.log('分享内容:', contentId);
    Alert.alert('提示', '分享功能开发中');
  };

  const renderContentItem = ({ item }) => (
    <TouchableOpacity
      style={styles.contentCard}
      onPress={() => handleContentPress(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.contentTitle}>{item.title}</Text>
      <Text style={styles.contentText} numberOfLines={3}>{item.content}</Text>
      <View style={styles.contentMeta}>
        <Text style={styles.contentAuthor}>{item.author}</Text>
        <View style={styles.contentTypeBadge}>
          <Text style={styles.contentTypeText}>{item.type}</Text>
        </View>
        <Text style={styles.contentTimestamp}>{item.timestamp}</Text>
      </View>
      <View style={styles.contentActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleLike(item.id)}
          activeOpacity={0.7}
        >
          <Ionicons name="heart-outline" size={20} color="#666" />
          <Text style={styles.actionText}>{item.likes}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleComment(item.id)}
          activeOpacity={0.7}
        >
          <Ionicons name="chatbubble-outline" size={20} color="#666" />
          <Text style={styles.actionText}>{item.comments}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleShare(item.id)}
          activeOpacity={0.7}
        >
          <Ionicons name="share-outline" size={20} color="#666" />
          <Text style={styles.actionText}>{item.shares}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>加载内容中...</Text>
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
        <Text style={styles.headerTitle}>内容广场</Text>
        <View style={styles.headerRight} />
      </View>

      {/* 搜索栏 */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="搜索内容..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity
            onPress={() => setSearchQuery('')}
            activeOpacity={0.7}
          >
            <Ionicons name="close-circle" size={20} color="#999" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 分类导航 */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryContainer}
        contentContainerStyle={styles.categoryContent}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryButton,
              selectedCategory === category && styles.categoryButtonActive,
            ]}
            onPress={() => setSelectedCategory(category)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === category && styles.categoryTextActive,
              ]}
            >
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* 内容列表 */}
      <FlatList
        data={filteredContents}
        renderItem={renderContentItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.contentsContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="grid" size={48} color="#ccc" />
            <Text style={styles.emptyText}>未找到匹配的内容</Text>
          </View>
        }
      />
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
    marginTop: 10,
    fontSize: 16,
    color: '#666',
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
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerRight: {
    width: 40,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 15,
    paddingHorizontal: 15,
    backgroundColor: '#fff',
    borderRadius: 24,
    height: 48,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  categoryContainer: {
    marginTop: 20,
    marginBottom: 10,
  },
  categoryContent: {
    paddingHorizontal: 20,
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 10,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  categoryButtonActive: {
    backgroundColor: '#007AFF',
  },
  categoryText: {
    fontSize: 14,
    color: '#333',
  },
  categoryTextActive: {
    color: '#fff',
    fontWeight: '500',
  },
  contentsContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  contentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  contentText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  contentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  contentAuthor: {
    fontSize: 12,
    color: '#999',
    marginRight: 12,
  },
  contentTypeBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 12,
  },
  contentTypeText: {
    fontSize: 12,
    color: '#666',
  },
  contentTimestamp: {
    fontSize: 12,
    color: '#999',
  },
  contentActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    marginTop: 15,
    fontSize: 16,
    color: '#999',
  },
});
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const AssistantScreen = ({ navigation }) => {
  // 助手功能分类
  const categories = [
    {
      id: 'productivity',
      title: '生产力工具',
      icon: 'briefcase-outline',
      color: '#4CAF50',
      items: [
        {
          id: 'work',
          title: '工作助手',
          description: '管理邮件、文档、会议',
          icon: 'business-outline',
          onPress: () => navigation.navigate('Work'),
        },
        {
          id: 'education',
          title: '教育助手',
          description: '个性化学习内容和辅导',
          icon: 'school-outline',
          onPress: () => navigation.navigate('Education'),
        },
        {
          id: 'code',
          title: '代码助手',
          description: '编写、调试和优化代码',
          icon: 'code-slash-outline',
          onPress: () => navigation.navigate('Code'),
        },
      ],
    },
    {
      id: 'communication',
      title: '沟通与翻译',
      icon: 'chatbubble-ellipses-outline',
      color: '#2196F3',
      items: [
        {
          id: 'voice',
          title: '语音助手',
          description: '自然语言对话，执行语音指令',
          icon: 'mic-outline',
          onPress: () => navigation.navigate('VoiceScreen'),
        },
        {
          id: 'translation',
          title: '多语言翻译',
          description: '文本和语音实时翻译',
          icon: 'language-outline',
          onPress: () => navigation.navigate('TranslationScreen'),
        },
        {
          id: 'qa',
          title: '智能问答',
          description: '回答各种问题，提供专业知识',
          icon: 'help-circle-outline',
          onPress: () => navigation.navigate('QA'),
        },
      ],
    },
    {
      id: 'lifestyle',
      title: '生活助手',
      icon: 'heart-outline',
      color: '#FF9800',
      items: [
        {
          id: 'travel',
          title: '旅行助手',
          description: '旅行规划、景点推荐、预订服务',
          icon: 'airplane-outline',
          onPress: () => navigation.navigate('Travel'),
        },
        {
          id: 'emotion',
          title: '情感支持',
          description: '情感倾听和支持',
          icon: 'happy-outline',
          onPress: () => navigation.navigate('Emotion'),
        },
        {
          id: 'game',
          title: '游戏助手',
          description: '游戏自动化和辅助',
          icon: 'game-controller-outline',
          onPress: () => navigation.navigate('GameScreen'),
        },
      ],
    },
    {
      id: 'creativity',
      title: '创意工具',
      icon: 'brush-outline',
      color: '#9C27B0',
      items: [
        {
          id: 'creative',
          title: '创意生成',
          description: '文章、诗歌、故事、绘画',
          icon: 'sparkles-outline',
          onPress: () => navigation.navigate('Creative'),
        },
        {
          id: 'doll',
          title: '3D人偶',
          description: '自定义3D人偶模型',
          icon: 'person-outline',
          onPress: () => navigation.navigate('DollScreen'),
        },
        {
          id: 'search',
          title: '智能搜索',
          description: '集成多种搜索引擎',
          icon: 'search-outline',
          onPress: () => navigation.navigate('Search'),
        },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI助手</Text>
        <Text style={styles.headerSubtitle}>您的智能生活助手</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 欢迎卡片 */}
        <View style={styles.welcomeCard}>
          <View style={styles.welcomeContent}>
            <Text style={styles.welcomeTitle}>欢迎使用AI助手</Text>
            <Text style={styles.welcomeText}>
              从这里访问所有智能功能，让AI帮您更高效地完成各种任务
            </Text>
          </View>
          <Image
            source={{ uri: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=friendly%20AI%20assistant%20illustration%20with%20blue%20background&image_size=landscape_16_9' }}
            style={styles.welcomeImage}
          />
        </View>

        {/* 功能分类 */}
        {categories.map((category) => (
          <View key={category.id} style={styles.categorySection}>
            <View style={styles.categoryHeader}>
              <Ionicons name={category.icon} size={24} color={category.color} />
              <Text style={styles.categoryTitle}>{category.title}</Text>
            </View>
            
            <View style={styles.itemsGrid}>
              {category.items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.itemCard}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={[styles.itemIcon, { backgroundColor: `${category.color}20` }]}>
                    <Ionicons name={item.icon} size={28} color={category.color} />
                  </View>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                  <Text style={styles.itemDescription}>{item.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* 底部提示 */}
        <View style={styles.bottomTip}>
          <Ionicons name="information-circle-outline" size={20} color="#666" />
          <Text style={styles.bottomTipText}>
            点击功能卡片进入对应服务，所有功能均支持离线使用
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#fff',
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  welcomeCard: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    margin: 20,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  welcomeContent: {
    flex: 1,
    marginRight: 15,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 14,
    color: '#E3F2FD',
    lineHeight: 20,
  },
  welcomeImage: {
    width: 120,
    height: 80,
    borderRadius: 8,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  itemsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  itemCard: {
    width: '30%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: '1.66%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center',
  },
  itemDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  bottomTip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    margin: 20,
    padding: 16,
    borderRadius: 12,
  },
  bottomTipText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 8,
    lineHeight: 20,
  },
});

export default AssistantScreen;

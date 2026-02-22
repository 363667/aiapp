import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const GenericServiceScreen = ({ route, navigation }) => {
  const { name } = route;
  
  // 服务配置
  const serviceConfig = {
    Work: {
      title: '工作助手',
      description: '帮助您管理邮件、文档、会议等工作内容',
      icon: 'business-outline',
      color: '#4CAF50',
      features: [
        '邮件管理与回复',
        '文档整理与编辑',
        '会议安排与提醒',
        '任务跟踪与管理',
        '项目进度监控',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20work%20assistant%20interface%20with%20email%20and%20calendar&image_size=landscape_16_9',
    },
    Education: {
      title: '教育助手',
      description: '提供个性化学习内容和辅导',
      icon: 'school-outline',
      color: '#2196F3',
      features: [
        '个性化学习计划',
        '课程推荐与管理',
        '学习进度跟踪',
        '知识点讲解与练习',
        '学习成就系统',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20education%20assistant%20interface%20with%20books%20and%20learning&image_size=landscape_16_9',
    },
    Code: {
      title: '代码助手',
      description: '帮助您编写、调试和优化代码',
      icon: 'code-slash-outline',
      color: '#9C27B0',
      features: [
        '代码生成与补全',
        '代码调试与错误修复',
        '代码优化建议',
        '编程语言学习',
        '技术文档查询',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20code%20assistant%20interface%20with%20code%20editor&image_size=landscape_16_9',
    },
    QA: {
      title: '智能问答',
      description: '回答您的各种问题，提供专业知识',
      icon: 'help-circle-outline',
      color: '#FF9800',
      features: [
        '多领域知识查询',
        '专业问题解答',
        '实时信息获取',
        '常见问题整理',
        '知识图谱构建',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20Q%26A%20assistant%20interface%20with%20questions%20and%20answers&image_size=landscape_16_9',
    },
    Travel: {
      title: '旅行助手',
      description: '提供旅行规划、景点推荐、预订服务',
      icon: 'airplane-outline',
      color: '#FF5722',
      features: [
        '旅行路线规划',
        '景点推荐与介绍',
        '酒店预订比价',
        '航班查询与预订',
        '当地美食推荐',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20travel%20assistant%20interface%20with%20map%20and%20destinations&image_size=landscape_16_9',
    },
    Emotion: {
      title: '情感支持',
      description: '提供情感倾听和支持',
      icon: 'happy-outline',
      color: '#E91E63',
      features: [
        '情感倾听与交流',
        '情绪管理技巧',
        '压力缓解建议',
        '心理健康知识',
        '情感状态跟踪',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20emotional%20support%20interface%20with%20calm%20colors&image_size=landscape_16_9',
    },
    Creative: {
      title: '创意工具',
      description: '生成文章、诗歌、故事、绘画等创意内容',
      icon: 'sparkles-outline',
      color: '#795548',
      features: [
        '文章与故事生成',
        '诗歌与歌词创作',
        '创意绘画生成',
        '内容编辑与优化',
        '灵感启发与建议',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20creative%20tools%20interface%20with%20art%20and%20writing&image_size=landscape_16_9',
    },
    Search: {
      title: '智能搜索',
      description: '集成多种搜索引擎，提供精准的搜索结果',
      icon: 'search-outline',
      color: '#607D8B',
      features: [
        '多引擎搜索集成',
        '搜索结果智能排序',
        '相关内容推荐',
        '搜索历史管理',
        '个性化搜索设置',
      ],
      image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20smart%20search%20interface%20with%20search%20results&image_size=landscape_16_9',
    },
  };
  
  const config = serviceConfig[name] || {
    title: '服务中心',
    description: '提供各种智能服务',
    icon: 'apps-outline',
    color: '#007AFF',
    features: [],
    image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=modern%20service%20center%20interface&image_size=landscape_16_9',
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header, { backgroundColor: config.color }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{config.title}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* 服务介绍 */}
        <View style={styles.introSection}>
          <Image
            source={{ uri: config.image }}
            style={styles.introImage}
          />
          <Text style={styles.introDescription}>{config.description}</Text>
        </View>

        {/* 功能列表 */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>核心功能</Text>
          {config.features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: `${config.color}20` }]}>
                <Ionicons name="checkmark-circle" size={20} color={config.color} />
              </View>
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>

        {/* 使用提示 */}
        <View style={styles.tipsSection}>
          <Text style={styles.sectionTitle}>使用提示</Text>
          <View style={styles.tipItem}>
            <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
            <Text style={styles.tipText}>
              此服务正在持续优化中，更多功能即将上线
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="wifi-outline" size={20} color="#007AFF" />
            <Text style={styles.tipText}>
              部分功能需要网络连接，请确保设备已连接网络
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Ionicons name="lock-closed-outline" size={20} color="#007AFF" />
            <Text style={styles.tipText}>
              您的数据将被安全存储，保护您的隐私
            </Text>
          </View>
        </View>

        {/* 操作按钮 */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: config.color }]}
            onPress={() => {
              // 这里可以添加具体的服务启动逻辑
              alert(`${config.title}功能即将启动`);
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.actionButtonText}>开始使用</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('Main')}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryButtonText}>返回首页</Text>
          </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerRight: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  introSection: {
    padding: 20,
    backgroundColor: '#fff',
  },
  introImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  introDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    textAlign: 'center',
  },
  featuresSection: {
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureText: {
    flex: 1,
    fontSize: 16,
    color: '#666',
  },
  tipsSection: {
    padding: 20,
    backgroundColor: '#E3F2FD',
    marginTop: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#1976D2',
    marginLeft: 8,
    lineHeight: 20,
  },
  actionsSection: {
    padding: 20,
    marginTop: 12,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginRight: 8,
  },
  secondaryButton: {
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
});

export default GenericServiceScreen;

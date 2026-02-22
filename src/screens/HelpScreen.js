import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function HelpScreen({ navigation }) {
  const [expandedSection, setExpandedSection] = useState('intro');

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const sections = [
    {
      id: 'intro',
      title: '软件是什么？',
      icon: 'information-circle',
      content: `这是一个完全在手机本地运行的 AI 助手，不用联网、不用云端、不用流量。
它能听懂你说话、控制手机、陪你聊天、自动玩游戏、跨手机同步，像一个专属智能伙伴。`
    },
    {
      id: 'core',
      title: '核心基础功能',
      icon: 'star',
      content: `1. 本地运行・无网也能用
所有 AI 思考、语音、控制、数据全都存在你手机里
不联网 → 照样唤醒、照样聊天、照样控制手机
有本地数据库 → 保存你的所有设置、习惯、记录

2. 语音唤醒 + 语音控制
可以自定义唤醒词（比如 "小白""小 AI""宝贝"）
不用打字，说话就能控制：
打开 APP、点屏幕、读文件、发消息、查东西

3. 控制手机一切
自动点击屏幕
自动打开 / 关闭软件
读写手机里的文件、图片、文档
模拟人手操作，不卡顿、不闪退`
    },
    {
      id: 'personalization',
      title: '个性化设置',
      icon: 'person',
      content: `1. 基础个人化
给 AI 起专属昵称
设置 AI 性别：男 / 女
设置你们的关系：朋友 / 兄妹 / 情侣
设置亲密程度（1～10 级）

2. 声音自定义
选择 AI 播报的音色
可以导入你自己的声音
调节语速、语调

3. 桌面悬浮卡通小人
屏幕上有一个卡通悬浮助手
可自定义形象、可导入图片模型
会动、会互动、会主动找你聊天

4. 主动发消息给你
AI 会随机主动发消息：
日常趣事、小烦恼、关心、提醒
亲密等级越高 → 发得越频繁、内容越亲密
男女语气会自动变化
可语音朗读`
    },
    {
      id: 'sync',
      title: '跨手机同步',
      icon: 'sync',
      content: `两台手机都装这个 APP
AI 的设置、模型、习惯、亲密值全部同步
换手机不用重新训练 AI`
    },
    {
      id: 'game',
      title: '游戏自动操作模式',
      icon: 'game-controller',
      content: `1. 游戏自动化
打开游戏 → AI 自动操作
从本地学习你的操作习惯
如果没学过 → 弹出按钮：现在学习

2. 学习模式
你玩游戏 → AI 自动记录你的点击、滑动、节奏
存在本地数据库
下次自动帮你玩

3. 拟人化操作
点击带轻微抖动，像真人手
操作时间随机化，不被检测
防封号、防闪退、防卡顿`
    },
    {
      id: 'performance',
      title: '性能与稳定',
      icon: 'speedometer',
      content: `AI 防闪退保护
自动优化手机性能
机型自动检测
显示你的手机是否适合最佳运行
列出最佳配置：骁龙 870 及以上、8G 内存以上`
    },
    {
      id: 'call',
      title: '打电话 + 视频通话',
      icon: 'call',
      content: `可以和 AI语音通话
可以和 AI视频通话（卡通形象）
可选择不同虚拟人物
可导入你自己的人物模型`
    },
    {
      id: 'permission',
      title: '权限管理',
      icon: 'shield-checkmark',
      content: `自动检查所有权限：
悬浮窗、无障碍、存储、麦克风、摄像头
缺权限 → 一键跳转到设置
有权限防火墙 → 你控制 AI 能做什么、不能做什么`
    },
    {
      id: 'dev',
      title: '开发者模式',
      icon: 'code-slash',
      content: `进入方式
语音说：开发者模式
或对话框输入：开发者模式
弹出密码界面（支持语音输入密码）

进入后功能
让 AI直接生成代码
自动写入软件底层
自动测试、自动修复
可修改开发者密码`
    },
    {
      id: 'model',
      title: '本地模型系统',
      icon: 'hardware-chip',
      content: `内置轻量 AI 模型（本地运行）
可网上下载新模型
可导入本地模型
模型之间可自由切换`
    },
    {
      id: 'log',
      title: '日志模块',
      icon: 'document-text',
      content: `记录 AI 所有行为
记录操作、对话、唤醒、游戏学习
可查看、可导出、可清除`
    },
    {
      id: 'offline',
      title: '全离线保证',
      icon: 'wifi-off',
      content: `第一次打开 → 自动检查缺少的离线包
显示：需要下载的文件
提供：一键全部下载
下载完成 → 永久离线运行`
    },
    {
      id: 'tips',
      title: '使用小贴士',
      icon: 'bulb',
      content: `极简总结（你只要记住这几句）
本地 AI，不用网
语音唤醒，全能控制手机
悬浮卡通人，会主动找你聊天
游戏自动操作，会学习你的手法
两台手机可同步
不卡顿、不闪退、机型自动适配
开发者模式 → 语音生成代码
全部功能离线可用`
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      {/* 头部 */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>使用说明书</Text>
        <View style={styles.headerRight} />
      </View>

      {/* 内容区域 */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeSection}>
          <Ionicons name="book" size={48} color="#007AFF" />
          <Text style={styles.welcomeTitle}>欢迎使用 AI 助手</Text>
          <Text style={styles.welcomeSubtitle}>
            这是一份完整的使用指南，帮助你快速了解所有功能
          </Text>
        </View>

        {/* 功能说明列表 */}
        <View style={styles.sectionsList}>
          {sections.map((section) => (
            <TouchableOpacity
              key={section.id}
              style={styles.sectionCard}
              onPress={() => toggleSection(section.id)}
              activeOpacity={0.7}
            >
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}>
                  <Ionicons name={section.icon} size={24} color="#007AFF" />
                </View>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Ionicons 
                  name={expandedSection === section.id ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color="#666" 
                />
              </View>
              
              {expandedSection === section.id && (
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionText}>{section.content}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* 底部信息 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>如有任何问题，请随时联系我们</Text>
          <Text style={styles.footerText}>AI助手团队 © 2024</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  headerRight: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  welcomeSection: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  sectionsList: {
    paddingHorizontal: 15,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  sectionContent: {
    padding: 15,
    backgroundColor: '#FAFAFA',
  },
  sectionText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#666',
    whiteSpace: 'pre-line',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 10,
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 5,
  },
});
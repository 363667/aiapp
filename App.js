import React, { useEffect, useState, lazy } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Provider } from 'react-redux';
import { store } from './src/store';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// 导入核心服务
import { databaseService, permissionService, networkService, performanceMonitor, modelService, fileService, screenReaderService, loversMessageService, enhancedAccessibilityService, devInputService, testService, localLogicService, voiceWakeService, floatingBallService, learningModeService, ggufModelService } from './src/services';

// 导入组件
import ErrorBoundary from './src/components/ErrorBoundary';
// 导入日志操作
import { loadLogs, saveLogs } from './src/store/slices/devSlice';

// 导入屏幕
import HomeScreen from './src/screens/HomeScreen';
import VoiceScreen from './src/screens/VoiceScreen';
import GameScreen from './src/screens/GameScreen';
import HumanLearningScreen from './src/screens/HumanLearningScreen';
import DollScreen from './src/screens/DollScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SyncScreen from './src/screens/SyncScreen';
import DevModeScreen from './src/screens/DevModeScreen';
import DeviceInfoScreen from './src/screens/DeviceInfoScreen';
import TranslationScreen from './src/screens/TranslationScreen';
import AccessibilityScreen from './src/screens/AccessibilityScreen';
import ModelScreen from './src/screens/ModelScreen';
import FileScreen from './src/screens/FileScreen';
import ScreenReaderScreen from './src/screens/ScreenReaderScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import GenericServiceScreen from './src/screens/GenericServiceScreen';

// 创建导航器
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// 保持启动屏幕可见
SplashScreen.preventAutoHideAsync();

// 主标签导航器
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === '首页') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === '助手') {
            iconName = focused ? 'apps' : 'apps-outline';
          } else if (route.name === '设置') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#e0e0e0',
          borderTopWidth: 1,
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 5,
        },
      })}
    >
      <Tab.Screen name="首页" component={HomeScreen} />
      <Tab.Screen name="助手" component={AssistantScreen} />
      <Tab.Screen name="设置" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

// 主应用导航器
function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#007AFF',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        // 优化导航动画
        animation: 'slide_from_right',
        animationDuration: 300,
        // 优化返回操作
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        // 优化内存管理
        unmountOnBlur: true,
      }}
    >
      <Stack.Screen 
        name="Main" 
        component={MainTabs} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="Sync" 
        component={SyncScreen} 
        options={{ title: '跨设备同步' }}
      />
      <Stack.Screen 
        name="DevMode" 
        component={DevModeScreen} 
        options={{ title: '开发者模式' }}
      />
      <Stack.Screen 
        name="DeviceInfo" 
        component={DeviceInfoScreen} 
        options={{ title: '设备信息与性能' }}
      />
      <Stack.Screen 
        name="Translation" 
        component={TranslationScreen} 
        options={{ title: '实时翻译' }}
      />
      <Stack.Screen 
        name="Accessibility" 
        component={AccessibilityScreen} 
        options={{ title: '高级无障碍模式' }}
      />
      <Stack.Screen 
        name="Model" 
        component={ModelScreen} 
        options={{ title: '模型管理' }}
      />
      <Stack.Screen 
        name="File" 
        component={FileScreen} 
        options={{ title: '文件管理' }}
      />
      <Stack.Screen 
        name="ScreenReader" 
        component={ScreenReaderScreen} 
        options={{ title: '屏幕朗读' }}
      />
      {/* 新添加的屏幕 */}
      <Stack.Screen 
        name="Work" 
        component={GenericServiceScreen} 
        options={{ title: '工作助手' }}
      />
      <Stack.Screen 
        name="Education" 
        component={GenericServiceScreen} 
        options={{ title: '教育助手' }}
      />
      <Stack.Screen 
        name="Code" 
        component={GenericServiceScreen} 
        options={{ title: '代码助手' }}
      />
      <Stack.Screen 
        name="QA" 
        component={GenericServiceScreen} 
        options={{ title: '智能问答' }}
      />
      <Stack.Screen 
        name="Travel" 
        component={GenericServiceScreen} 
        options={{ title: '旅行助手' }}
      />
      <Stack.Screen 
        name="Emotion" 
        component={GenericServiceScreen} 
        options={{ title: '情感支持' }}
      />
      <Stack.Screen 
        name="Creative" 
        component={GenericServiceScreen} 
        options={{ title: '创意工具' }}
      />
      <Stack.Screen 
        name="Search" 
        component={GenericServiceScreen} 
        options={{ title: '智能搜索' }}
      />
    </Stack.Navigator>
  );
}

// 应用初始化组件
function AppInitializer({ onInitialized }) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      console.log('开始初始化应用...');

      // 简化初始化过程，仅加载必要服务
      try {
        await store.dispatch(loadLogs());
        console.log('日志加载完成');
      } catch (err) {
        console.warn('日志加载失败，继续初始化:', err);
      }

      // 仅初始化核心服务，其他服务采用懒加载
      const coreServices = [
        { name: '本地逻辑服务', service: localLogicService },
        { name: '悬浮球服务', service: floatingBallService },
        { name: 'GGUF模型服务', service: ggufModelService },
      ];

      for (const { name, service } of coreServices) {
        try {
          await service.initialize();
          console.log(`${name}初始化完成`);
        } catch (err) {
          console.warn(`${name}初始化失败，继续初始化:`, err);
        }
      }

      // 其他服务在需要时初始化
      console.log('应用初始化完成');
      setIsInitializing(false);
      onInitialized();
    } catch (err) {
      console.error('应用初始化失败:', err);
      setError(err.message);
      setIsInitializing(false);
    }
  };

  if (isInitializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>初始化应用中...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#F44336" />
        <Text style={styles.errorText}>应用初始化失败</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <Text style={styles.errorHint}>请重启应用或联系开发者</Text>
      </View>
    );
  }

  return null;
}

// 主应用组件
export default function App() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (isInitialized) {
      // 隐藏启动屏幕，实现加速跳过
      SplashScreen.hideAsync();
      
      // 开始监测网络状态
      startNetworkMonitoring();
    }
  }, [isInitialized]);

  // 添加日志变化监听器
  useEffect(() => {
    let previousLogs = store.getState().dev.logs;
    
    const unsubscribe = store.subscribe(() => {
      const currentLogs = store.getState().dev.logs;
      // 当日志发生变化时保存日志
      if (currentLogs !== previousLogs) {
        previousLogs = currentLogs;
        store.dispatch(saveLogs(currentLogs));
      }
    });

    // 清理监听器
    return () => unsubscribe();
  }, []);

  // 监测网络状态
  const startNetworkMonitoring = async () => {
    try {
      // 初始检查
      const networkStatus = await networkService.getNetworkStatus();
      setIsOnline(networkStatus.isOnline);
      
      // 定期检查网络状态
      const intervalId = setInterval(async () => {
        const status = await networkService.getNetworkStatus();
        setIsOnline(status.isOnline);
      }, 30000); // 每30秒检查一次
      
      // 清理定时器
      return () => clearInterval(intervalId);
    } catch (error) {
      console.error('开始监测网络状态失败:', error);
    }
  };

  return (
    <ErrorBoundary>
      <Provider store={store}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <NavigationContainer>
            <StatusBar style="auto" />
            {!isInitialized && <AppInitializer onInitialized={setIsInitialized} />}
            <AppNavigator />
            {/* 离线模式提示 */}
            {!isOnline && (
              <View style={styles.offlineIndicator}>
                <Ionicons name="wifi-outline" size={20} color="#fff" />
                <Text style={styles.offlineText}>当前处于离线状态，部分功能可能受限</Text>
              </View>
            )}
          </NavigationContainer>
        </GestureHandlerRootView>
      </Provider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: '#333',
  },
  errorContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    padding: 20,
  },
  errorText: {
    marginTop: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  errorMessage: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorHint: {
    marginTop: 20,
    fontSize: 14,
    color: '#999',
  },
  offlineIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F44336',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    zIndex: 10000,
  },
  offlineText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 8,
    fontWeight: '500',
  },
});
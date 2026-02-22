import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import VoiceScreen from '../screens/VoiceScreen';
import SettingsScreen from '../screens/SettingsScreen';
import GameScreen from '../screens/GameScreenNew';
import SyncScreen from '../screens/SyncScreen';
import DevModeScreen from '../screens/DevModeScreen';
import HelpScreen from '../screens/HelpScreen';
import ImageRecognitionScreen from '../screens/ImageRecognitionScreen';
import ToolCenterScreen from '../screens/ToolCenterScreen';
import SkillCenterScreen from '../screens/SkillCenterScreen';
import ContentSquareScreen from '../screens/ContentSquareScreen';
import FavoritesScreen from '../screens/FavoritesScreen';

const Drawer = createDrawerNavigator();
const Stack = createNativeStackNavigator();

// 侧边栏导航
function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        drawerStyle: {
          backgroundColor: '#fff',
          width: 280,
        },
        drawerActiveTintColor: '#007AFF',
        drawerInactiveTintColor: '#666',
        drawerLabelStyle: {
          fontSize: 16,
          marginLeft: -10,
        },
        headerShown: false,
      }}
    >
      <Drawer.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          drawerLabel: '聊天',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="chatbubble" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="ToolCenter" 
        component={ToolCenterScreen}
        options={{
          drawerLabel: '工具中心',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="apps" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Skills" 
        component={SkillCenterScreen}
        options={{
          drawerLabel: '技能中心',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="sparkles" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="ContentSquare" 
        component={ContentSquareScreen}
        options={{
          drawerLabel: '内容广场',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="grid" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Favorites" 
        component={FavoritesScreen}
        options={{
          drawerLabel: '我的收藏',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="heart" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Voice" 
        component={VoiceScreen}
        options={{
          drawerLabel: '语音控制',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="mic" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="ImageRecognition" 
        component={ImageRecognitionScreen}
        options={{
          drawerLabel: '图像识别',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="camera" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Game" 
        component={GameScreen}
        options={{
          drawerLabel: '游戏助手',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="game-controller" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{
          drawerLabel: '设置',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="settings" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Sync" 
        component={SyncScreen}
        options={{
          drawerLabel: '跨设备同步',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="sync" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="DevMode" 
        component={DevModeScreen}
        options={{
          drawerLabel: '开发者模式',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="code-slash" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="Help" 
        component={HelpScreen}
        options={{
          drawerLabel: '使用说明书',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="help-circle" size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

// 主导航器
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Main" component={DrawerNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
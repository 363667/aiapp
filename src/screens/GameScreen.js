import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  FlatList,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import GameCard from '../components/GameCard';
import OperationItem from '../components/OperationItem';

import { gameService, permissionService, databaseService } from '../services';
import {
  setIsLearning,
  setIsRunning,
  setCurrentGame,
  setSavedGames,
  addSavedGame,
  updateSavedGame,
  removeSavedGame,
  setOperationLog,
  addOperation,
  clearOperationLog,
  setOperationModel,
  setLoopPlayback,
  setSpeedMultiplier,
} from '../store/slices/gameSlice';
import { updateIntimacyLevel } from '../store/slices/settingsSlice';
import { addLog } from '../store/slices/devSlice';

export default function GameScreen() {
  const dispatch = useDispatch();
  const [gameName, setGameName] = useState('');
  const [selectedGame, setSelectedGame] = useState(null);
  const [showGameForm, setShowGameForm] = useState(false);
  const [operationLog, setLocalOperationLog] = useState([]);
  
  const game = useSelector((state) => state.game);
  const settings = useSelector((state) => state.settings);

  useEffect(() => {
    loadSavedGames();
  }, []);

  useEffect(() => {
    setLocalOperationLog(game.operationLog);
  }, [game.operationLog]);

  const loadSavedGames = async () => {
    try {
      const games = await gameService.loadSavedGames();
      dispatch(setSavedGames(games));
    } catch (error) {
      console.error('加载保存的游戏失败:', error);
    }
  };

  const handleStartLearning = async () => {
    try {
      if (!gameName.trim()) {
        Alert.alert('错误', '请输入游戏名称');
        return;
      }

      const hasPermission = await permissionService.checkAndRequestPermission(
        'accessibility',
        'control',
        'game_automation'
      );

      if (!hasPermission) {
        Alert.alert(
          '需要无障碍服务权限',
          '请在系统设置中启用无障碍服务权限，以使用游戏自动化功能。',
          [
            { text: '取消', style: 'cancel' },
            { text: '去设置', onPress: () => permissionService.openSettings('accessibility') },
          ]
        );
        return;
      }

      await gameService.startLearning(null, gameName);
      await databaseService.updateUsageStats('game_learning');
      dispatch(updateIntimacyLevel(0.1));
      
      setShowGameForm(false);
      setGameName('');
      
      Alert.alert(
        '学习模式已启动',
        '请在游戏中执行您想要自动化的操作，完成后点击"停止学习"。',
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('开始学习失败:', error);
      Alert.alert('错误', '启动学习模式失败，请重试。');
    }
  };

  const handleStopLearning = async () => {
    try {
      await gameService.stopLearning();
      
      Alert.alert(
        '学习模式已停止',
        `已记录 ${game.operationLog.length} 个操作。`,
        [{ text: '确定' }]
      );
      
      await loadSavedGames();
    } catch (error) {
      console.error('停止学习失败:', error);
      Alert.alert('错误', '停止学习模式失败，请重试。');
    }
  };

  const handleStartAutoPlay = async (gameId) => {
    try {
      const hasPermission = await permissionService.checkAndRequestPermission(
        'accessibility',
        'control',
        'game_automation'
      );

      if (!hasPermission) {
        Alert.alert(
          '需要无障碍服务权限',
          '请在系统设置中启用无障碍服务权限，以使用游戏自动化功能。',
          [
            { text: '取消', style: 'cancel' },
            { text: '去设置', onPress: () => permissionService.openSettings('accessibility') },
          ]
        );
        return;
      }

      await gameService.startAutoPlay(gameId);
      await databaseService.updateUsageStats('game_autoplay');
      
      Alert.alert(
        '自动播放已启动',
        'AI助手将自动执行您录制的操作。',
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('开始自动播放失败:', error);
      Alert.alert('错误', '启动自动播放失败，请重试。');
    }
  };

  const handleStopAutoPlay = async () => {
    try {
      await gameService.stopAutoPlay();
      
      Alert.alert(
        '自动播放已停止',
        'AI助手已停止自动执行操作。',
        [{ text: '确定' }]
      );
    } catch (error) {
      console.error('停止自动播放失败:', error);
      Alert.alert('错误', '停止自动播放失败，请重试。');
    }
  };

  const handleDeleteGame = (gameId) => {
    Alert.alert(
      '删除游戏',
      '确定要删除这个游戏的所有数据吗？此操作不可撤销。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await gameService.deleteGame(gameId);
              Alert.alert('成功', '游戏数据已删除。');
            } catch (error) {
              console.error('删除游戏失败:', error);
              Alert.alert('错误', '删除游戏失败，请重试。');
            }
          },
        },
      ]
    );
  };

  const handleTestOperation = async () => {
    try {
      const testOperation = {
        type: 'tap',
        x: 500 + Math.random() * 200,
        y: 800 + Math.random() * 200,
        timestamp: Date.now(),
      };
      
      await gameService.recordOperation(testOperation);
    } catch (error) {
      console.error('测试操作失败:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>游戏学习</Text>
          
          {!game.isLearning ? (
            <>
              {showGameForm ? (
                <View style={styles.gameForm}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="输入游戏名称"
                    value={gameName}
                    onChangeText={setGameName}
                    onSubmitEditing={handleStartLearning}
                  />
                  <View style={styles.formButtons}>
                    <TouchableOpacity
                      style={[styles.button, styles.cancelButton]}
                      onPress={() => {
                        setShowGameForm(false);
                        setGameName('');
                      }}
                    >
                      <Text style={styles.cancelButtonText}>取消</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.button, styles.primaryButton]}
                      onPress={handleStartLearning}
                    >
                      <Text style={styles.primaryButtonText}>开始学习</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => setShowGameForm(true)}
                >
                  <Ionicons name="add" size={24} color="#fff" />
                  <Text style={styles.addButtonText}>添加新游戏</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View style={styles.learningControls}>
              <View style={styles.learningStatus}>
                <Ionicons name="radio-button-on" size={20} color="#4CAF50" />
                <Text style={styles.learningStatusText}>正在学习模式</Text>
              </View>
              <Text style={styles.learningGameName}>
                游戏: {game.currentGame?.name || '未知'}
              </Text>
              <Text style={styles.operationCount}>
                已记录操作: {game.operationLog.length}
              </Text>
              <TouchableOpacity
                style={[styles.button, styles.stopButton]}
                onPress={handleStopLearning}
              >
                <Text style={styles.stopButtonText}>停止学习</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.testButton}
                onPress={handleTestOperation}
              >
                <Text style={styles.testButtonText}>添加测试操作</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>自动播放</Text>
          
          {game.isRunning ? (
            <View style={styles.runningControls}>
              <View style={styles.runningStatus}>
                <Ionicons name="play-circle" size={20} color="#2196F3" />
                <Text style={styles.runningStatusText}>正在自动播放</Text>
              </View>
              <Text style={styles.runningGameName}>
                游戏: {game.currentGame?.name || '未知'}
              </Text>
              <TouchableOpacity
                style={[styles.button, styles.stopButton]}
                onPress={handleStopAutoPlay}
              >
                <Text style={styles.stopButtonText}>停止播放</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.instructionText}>
              选择一个已保存的游戏开始自动播放
            </Text>
          )}
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>已保存的游戏</Text>
          
          {game.savedGames.length > 0 ? (
            <FlatList
              data={game.savedGames}
              keyExtractor={(item) => item.id.toString()}
              style={styles.gamesList}
              renderItem={({ item }) => (
                <GameCard
                  game={item}
                  selectedGame={selectedGame}
                  onSelect={setSelectedGame}
                  onDelete={handleDeleteGame}
                  isRunning={game.isRunning}
                  onPlay={handleStartAutoPlay}
                />
              )}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <Text style={styles.emptyText}>
              暂无保存的游戏。点击"添加新游戏"开始学习。
            </Text>
          )}
        </View>
        
        {game.operationLog.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>最近操作</Text>
            <FlatList
              data={game.operationLog.slice(-5).reverse()}
              keyExtractor={(item, index) => index.toString()}
              style={styles.operationList}
              renderItem={({ item }) => (
                <OperationItem operation={item} />
              )}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>设置</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>循环播放</Text>
            <TouchableOpacity
              style={styles.switch}
              onPress={() => dispatch(setLoopPlayback(!game.loopPlayback))}
            >
              <View
                style={[
                  styles.switchTrack,
                  game.loopPlayback && styles.switchTrackActive,
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    game.loopPlayback && styles.switchThumbActive,
                  ]}
                />
              </View>
            </TouchableOpacity>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>播放速度</Text>
            <View style={styles.speedControls}>
              <TouchableOpacity
                style={styles.speedButton}
                onPress={() => dispatch(setSpeedMultiplier(Math.max(0.5, game.speedMultiplier - 0.1)))}
              >
                <Text style={styles.speedButtonText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.speedValue}>{game.speedMultiplier.toFixed(1)}x</Text>
              <TouchableOpacity
                style={styles.speedButton}
                onPress={() => dispatch(setSpeedMultiplier(Math.min(3.0, game.speedMultiplier + 0.1)))}
              >
                <Text style={styles.speedButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  gameForm: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 15,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    flex: 1,
    marginLeft: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  cancelButton: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    flex: 1,
  },
  cancelButtonText: {
    color: '#333',
    fontSize: 16,
  },
  stopButton: {
    backgroundColor: '#F44336',
    marginTop: 15,
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  learningControls: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 15,
  },
  learningStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  learningStatusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2E7D32',
    marginLeft: 8,
  },
  learningGameName: {
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  operationCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  testButton: {
    marginTop: 10,
    padding: 8,
    backgroundColor: '#FFC107',
    borderRadius: 4,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#333',
    fontSize: 14,
  },
  runningControls: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 15,
  },
  runningStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  runningStatusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1565C0',
    marginLeft: 8,
  },
  runningGameName: {
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    padding: 20,
  },
  gamesList: {
    marginBottom: 10,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  operationList: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 10,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  switch: {
    padding: 2,
  },
  switchTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    padding: 2,
  },
  switchTrackActive: {
    backgroundColor: '#007AFF',
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  switchThumbActive: {
    transform: [{ translateX: 20 }],
  },
  speedControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  speedButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  speedButtonText: {
    fontSize: 18,
    color: '#333',
    fontWeight: 'bold',
  },
  speedValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    minWidth: 40,
    textAlign: 'center',
  },
});

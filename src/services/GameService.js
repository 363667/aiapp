import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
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
  updateRunTime,
} from '../store/slices/gameSlice';
import { addLog } from '../store/slices/devSlice';
import { deviceService } from './DeviceService';

export class GameService {
  constructor() {
    this.isInitialized = false;
    this.isLearning = false;
    this.isRunning = false;
    this.currentGame = null;
    this.operationLog = [];
    this.operationModel = null;
    this.learningStartTime = null;
    this.runningStartTime = null;
    this.operationsKey = 'aiAssistantGameOperations';
    this.gamesKey = 'aiAssistantSavedGames';
  }

  async initialize() {
    try {
      console.log('初始化游戏自动化服务...');
      
      // 加载保存的游戏
      await this.loadSavedGames();
      
      this.isInitialized = true;
      console.log('游戏自动化服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '游戏自动化服务初始化完成',
        source: 'GameService',
      }));
      
      return true;
    } catch (error) {
      console.error('游戏自动化服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `游戏自动化服务初始化失败: ${error.message}`,
        source: 'GameService',
      }));
      
      return false;
    }
  }

  async startLearning(gameId, gameName) {
    try {
      if (this.isLearning) {
        throw new Error('已经在学习模式中');
      }
      
      console.log(`开始学习游戏操作: ${gameName} (${gameId})`);
      
      // 设置当前游戏
      this.currentGame = {
        id: gameId || `game_${Date.now()}`,
        name: gameName || '未命名游戏',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        operationCount: 0,
        totalRunTime: 0,
      };
      
      // 重置操作日志
      this.operationLog = [];
      this.learningStartTime = Date.now();
      
      // 更新Redux状态
      store.dispatch(setIsLearning(true));
      store.dispatch(setCurrentGame(this.currentGame));
      store.dispatch(clearOperationLog());
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `开始学习游戏操作: ${gameName}`,
        source: 'GameService',
      }));
      
      return true;
    } catch (error) {
      console.error('开始学习游戏操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始学习游戏操作失败: ${error.message}`,
        source: 'GameService',
      }));
      
      return false;
    }
  }

  async stopLearning() {
    try {
      if (!this.isLearning) {
        throw new Error('不在学习模式中');
      }
      
      console.log('停止学习游戏操作');
      
      // 计算学习时间
      const learningTime = Date.now() - this.learningStartTime;
      
      // 更新游戏信息
      if (this.currentGame) {
        this.currentGame.updatedAt = new Date().toISOString();
        this.currentGame.operationCount = this.operationLog.length;
        
        // 生成操作模型
        this.operationModel = this.generateOperationModel();
        
        // 保存操作日志和模型
        await this.saveOperationData();
        
        // 保存游戏信息
        await this.saveGame(this.currentGame);
        
        // 更新Redux状态
        store.dispatch(updateSavedGame(this.currentGame));
      }
      
      // 更新Redux状态
      store.dispatch(setIsLearning(false));
      
      console.log(`学习完成，记录了 ${this.operationLog.length} 个操作，学习时间: ${Math.round(learningTime / 1000)} 秒`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `学习完成，记录了 ${this.operationLog.length} 个操作，学习时间: ${Math.round(learningTime / 1000)} 秒`,
        source: 'GameService',
      }));
      
      return true;
    } catch (error) {
      console.error('停止学习游戏操作失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止学习游戏操作失败: ${error.message}`,
        source: 'GameService',
      }));
      
      return false;
    }
  }

  async recordOperation(operation) {
    try {
      if (!this.isLearning) {
        return false;
      }
      
      // 添加时间戳
      const operationWithTimestamp = {
        ...operation,
        timestamp: Date.now() - this.learningStartTime,
      };
      
      // 添加到操作日志
      this.operationLog.push(operationWithTimestamp);
      
      // 更新Redux状态
      store.dispatch(addOperation(operationWithTimestamp));
      
      return true;
    } catch (error) {
      console.error('记录操作失败:', error);
      return false;
    }
  }

  async startAutoPlay(gameId) {
    try {
      if (this.isRunning) {
        throw new Error('已经在自动播放中');
      }
      
      // 加载游戏数据
      const game = await this.loadGame(gameId);
      if (!game) {
        throw new Error('找不到游戏数据');
      }
      
      // 加载操作模型
      const model = await this.loadOperationModel(gameId);
      if (!model) {
        throw new Error('找不到操作模型');
      }
      
      console.log(`开始自动播放游戏: ${game.name}`);
      
      // 设置当前游戏和模型
      this.currentGame = game;
      this.operationModel = model;
      this.runningStartTime = Date.now();
      
      // 更新Redux状态
      store.dispatch(setIsRunning(true));
      store.dispatch(setCurrentGame(game));
      store.dispatch(setOperationModel(model));
      
      // 开始执行操作序列
      this.executeOperationSequence();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `开始自动播放游戏: ${game.name}`,
        source: 'GameService',
      }));
      
      return true;
    } catch (error) {
      console.error('开始自动播放失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `开始自动播放失败: ${error.message}`,
        source: 'GameService',
      }));
      
      return false;
    }
  }

  async stopAutoPlay() {
    try {
      if (!this.isRunning) {
        throw new Error('不在自动播放中');
      }
      
      console.log('停止自动播放');
      
      // 计算运行时间
      const runTime = Date.now() - this.runningStartTime;
      
      // 更新游戏总运行时间
      if (this.currentGame) {
        this.currentGame.totalRunTime += runTime;
        await this.saveGame(this.currentGame);
        
        // 更新Redux状态
        store.dispatch(updateSavedGame(this.currentGame));
        store.dispatch(updateRunTime(runTime));
      }
      
      // 更新Redux状态
      store.dispatch(setIsRunning(false));
      
      console.log(`自动播放停止，运行时间: ${Math.round(runTime / 1000)} 秒`);
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `自动播放停止，运行时间: ${Math.round(runTime / 1000)} 秒`,
        source: 'GameService',
      }));
      
      return true;
    } catch (error) {
      console.error('停止自动播放失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `停止自动播放失败: ${error.message}`,
        source: 'GameService',
      }));
      
      return false;
    }
  }

  async executeOperationSequence() {
    try {
      if (!this.operationModel || !this.isRunning) {
        return;
      }
      
      // 获取操作时间窗口
      const timeWindows = this.operationModel.operations;
      const sortedWindows = Object.keys(timeWindows).map(Number).sort((a, b) => a - b);
      
      // 执行每个时间窗口的操作
      for (const windowTime of sortedWindows) {
        if (!this.isRunning) break;
        
        // 计算等待时间
        const elapsedTime = Date.now() - this.runningStartTime;
        const waitTime = Math.max(0, windowTime - elapsedTime);
        
        // 添加随机延迟，模拟人类操作
        const randomWait = waitTime + (Math.random() * 200 - 100);
        await this.delay(randomWait);
        
        // 执行窗口内的所有操作
        const operations = timeWindows[windowTime];
        
        for (const operation of operations) {
          if (!this.isRunning) break;
          
          // 添加随机延迟，模拟人类操作
          await this.delay(Math.random() * 100);
          
          // 执行操作
          switch (operation.type) {
            case 'tap':
              await deviceService.tap(operation.x, operation.y);
              break;
            case 'swipe':
              await deviceService.swipe(
                operation.fromX,
                operation.fromY,
                operation.toX,
                operation.toY,
                operation.duration
              );
              break;
            case 'longPress':
              await deviceService.longPress(operation.x, operation.y, operation.duration);
              break;
            default:
              break;
          }
        }
      }
      
      // 如果设置了循环播放，重新开始
      if (this.isRunning && this.operationModel.loopPlayback) {
        this.runningStartTime = Date.now();
        this.executeOperationSequence();
      } else if (this.isRunning) {
        // 自动播放完成
        await this.stopAutoPlay();
      }
    } catch (error) {
      console.error('执行操作序列失败:', error);
      
      // 停止自动播放
      if (this.isRunning) {
        await this.stopAutoPlay();
      }
    }
  }

  generateOperationModel() {
    // 分析操作日志，生成操作模型
    // 这是一个简化的示例，实际实现需要更复杂的算法
    
    // 按时间窗口分组操作
    const timeWindows = {};
    const windowSize = 100; // 100毫秒窗口
    
    this.operationLog.forEach(op => {
      const windowKey = Math.floor(op.timestamp / windowSize) * windowSize;
      
      if (!timeWindows[windowKey]) {
        timeWindows[windowKey] = [];
      }
      
      timeWindows[windowKey].push(op);
    });
    
    // 生成操作模型
    return {
      gameId: this.currentGame.id,
      operations: timeWindows,
      createdAt: new Date().toISOString(),
      loopPlayback: false,
      speedMultiplier: 1.0,
    };
  }

  async saveOperationData() {
    try {
      if (!this.currentGame) {
        throw new Error('没有当前游戏');
      }
      
      const gameId = this.currentGame.id;
      const data = {
        log: this.operationLog,
        model: this.operationModel,
        updatedAt: new Date().toISOString(),
      };
      
      // 保存到AsyncStorage
      await AsyncStorage.setItem(`${this.operationsKey}_${gameId}`, JSON.stringify(data));
      
      return true;
    } catch (error) {
      console.error('保存操作数据失败:', error);
      return false;
    }
  }

  async loadOperationModel(gameId) {
    try {
      // 从AsyncStorage加载操作数据
      const dataJson = await AsyncStorage.getItem(`${this.operationsKey}_${gameId}`);
      
      if (dataJson) {
        const data = JSON.parse(dataJson);
        return data.model;
      }
      
      return null;
    } catch (error) {
      console.error('加载操作模型失败:', error);
      return null;
    }
  }

  async loadOperationLog(gameId) {
    try {
      // 从AsyncStorage加载操作数据
      const dataJson = await AsyncStorage.getItem(`${this.operationsKey}_${gameId}`);
      
      if (dataJson) {
        const data = JSON.parse(dataJson);
        return data.log;
      }
      
      return [];
    } catch (error) {
      console.error('加载操作日志失败:', error);
      return [];
    }
  }

  async saveGame(game) {
    try {
      // 加载所有保存的游戏
      const gamesJson = await AsyncStorage.getItem(this.gamesKey);
      const games = gamesJson ? JSON.parse(gamesJson) : [];
      
      // 查找是否已存在该游戏
      const index = games.findIndex(g => g.id === game.id);
      
      if (index !== -1) {
        // 更新现有游戏
        games[index] = game;
      } else {
        // 添加新游戏
        games.push(game);
      }
      
      // 保存回AsyncStorage
      await AsyncStorage.setItem(this.gamesKey, JSON.stringify(games));
      
      return true;
    } catch (error) {
      console.error('保存游戏失败:', error);
      return false;
    }
  }

  async loadGame(gameId) {
    try {
      // 加载所有保存的游戏
      const gamesJson = await AsyncStorage.getItem(this.gamesKey);
      const games = gamesJson ? JSON.parse(gamesJson) : [];
      
      // 查找指定游戏
      const game = games.find(g => g.id === gameId);
      
      return game || null;
    } catch (error) {
      console.error('加载游戏失败:', error);
      return null;
    }
  }

  async loadSavedGames() {
    try {
      // 从AsyncStorage加载保存的游戏
      const gamesJson = await AsyncStorage.getItem(this.gamesKey);
      const games = gamesJson ? JSON.parse(gamesJson) : [];
      
      // 更新Redux状态
      store.dispatch(setSavedGames(games));
      
      return games;
    } catch (error) {
      console.error('加载保存的游戏失败:', error);
      return [];
    }
  }

  async deleteGame(gameId) {
    try {
      // 加载所有保存的游戏
      const gamesJson = await AsyncStorage.getItem(this.gamesKey);
      const games = gamesJson ? JSON.parse(gamesJson) : [];
      
      // 过滤掉要删除的游戏
      const filteredGames = games.filter(g => g.id !== gameId);
      
      // 保存回AsyncStorage
      await AsyncStorage.setItem(this.gamesKey, JSON.stringify(filteredGames));
      
      // 删除操作数据
      await AsyncStorage.removeItem(`${this.operationsKey}_${gameId}`);
      
      // 更新Redux状态
      store.dispatch(setSavedGames(filteredGames));
      store.dispatch(removeSavedGame(gameId));
      
      // 如果当前正在操作该游戏，停止操作
      if (this.currentGame && this.currentGame.id === gameId) {
        if (this.isLearning) {
          await this.stopLearning();
        }
        if (this.isRunning) {
          await this.stopAutoPlay();
        }
        
        this.currentGame = null;
        this.operationModel = null;
        this.operationLog = [];
        
        store.dispatch(setCurrentGame(null));
      }
      
      return true;
    } catch (error) {
      console.error('删除游戏失败:', error);
      return false;
    }
  }

  // 辅助方法：延迟
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 清理资源
  async cleanup() {
    try {
      // 停止学习或自动播放
      if (this.isLearning) {
        await this.stopLearning();
      }
      if (this.isRunning) {
        await this.stopAutoPlay();
      }
      
      console.log('游戏自动化服务资源已清理');
    } catch (error) {
      console.error('清理游戏自动化服务资源失败:', error);
    }
  }
}
import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

export class DatabaseService {
  constructor() {
    this.isInitialized = false;
    this.db = null;
    this.dbName = 'ai_assistant.db';
    
    // 内存缓存
    this.cache = {
      conversationHistory: [],
      commandHistory: [],
      chatHistory: [],
      usageStats: new Map(),
      cacheExpiry: new Map(),
    };
    
    // 批量操作队列
    this.batchQueue = {
      chatMessages: [],
      commands: [],
      conversations: [],
    };
    
    // 批量操作阈值
    this.batchThreshold = 10;
    
    // 批量操作定时器
    this.batchTimer = null;
  }

  async initialize() {
    try {
      console.log('初始化数据库服务...');
      
      // 打开数据库连接
      if (Platform.OS === 'web') {
        // Web平台使用内存数据库
        this.db = SQLite.openDatabase({
          name: this.dbName,
          version: '1.0',
          description: 'AI助手数据库',
          size: 2 * 1024 * 1024, // 2MB
        });
      } else {
        // 移动平台使用文件数据库
        this.db = SQLite.openDatabase(this.dbName);
      }
      
      // 创建表
      await this.createTables();
      
      // 初始化缓存
      await this.initializeCache();
      
      this.isInitialized = true;
      console.log('数据库服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '数据库服务初始化完成',
        source: 'DatabaseService',
      }));
      
      return true;
    } catch (error) {
      console.error('数据库服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `数据库服务初始化失败: ${error.message}`,
        source: 'DatabaseService',
      }));
      
      return false;
    }
  }

  async createTables() {
    return new Promise((resolve, reject) => {
      this.db.transaction(
        (tx) => {
          // 创建对话历史表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS conversation_history (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              message TEXT NOT NULL,
              response TEXT NOT NULL,
              timestamp TEXT NOT NULL,
              is_initiated_by_user INTEGER NOT NULL DEFAULT 1
            );`
          );
          
          // 创建命令历史表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS command_history (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              command TEXT NOT NULL,
              timestamp TEXT NOT NULL,
              success INTEGER NOT NULL DEFAULT 1,
              error_message TEXT
            );`
          );
          
          // 创建权限使用日志表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS permission_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              permission TEXT NOT NULL,
              action TEXT NOT NULL,
              target TEXT NOT NULL,
              timestamp TEXT NOT NULL,
              allowed INTEGER NOT NULL DEFAULT 1
            );`
          );
          
          // 创建应用使用统计表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS usage_stats (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              feature TEXT NOT NULL,
              usage_count INTEGER NOT NULL DEFAULT 1,
              last_used TEXT NOT NULL
            );`
          );
          
          // 创建系统日志表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS system_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              level TEXT NOT NULL,
              message TEXT NOT NULL,
              source TEXT NOT NULL,
              timestamp TEXT NOT NULL
            );`
          );
          
          // 创建聊天历史表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS chat_history (
              id TEXT PRIMARY KEY,
              text TEXT NOT NULL,
              sender TEXT NOT NULL,
              timestamp TEXT NOT NULL
            );`
          );
          
          // 创建收藏表
          tx.executeSql(
            `CREATE TABLE IF NOT EXISTS favorites (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              content TEXT NOT NULL,
              type TEXT NOT NULL,
              timestamp INTEGER NOT NULL
            );`
          );
          
          // 添加索引
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_chat_history_timestamp ON chat_history(timestamp);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_chat_history_sender ON chat_history(sender);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_command_history_timestamp ON command_history(timestamp);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_command_history_success ON command_history(success);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_conversation_history_timestamp ON conversation_history(timestamp);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_permission_logs_permission ON permission_logs(permission);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_permission_logs_timestamp ON permission_logs(timestamp);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_usage_stats_feature ON usage_stats(feature);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_system_logs_source ON system_logs(source);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_system_logs_timestamp ON system_logs(timestamp);');
        },
        (error) => {
          console.error('创建表失败:', error);
          reject(error);
        },
        () => {
          console.log('表创建成功');
          resolve();
        }
      );
    });
  }

  async initializeCache() {
    try {
      // 预加载常用数据到缓存
      this.cache.chatHistory = await this.getChatHistoryFromDb(20);
      this.cache.commandHistory = await this.getCommandHistoryFromDb(10);
      
      // 加载使用统计
      const stats = await this.getUsageStatsFromDb();
      stats.forEach(stat => {
        this.cache.usageStats.set(stat.feature, stat);
        this.cache.cacheExpiry.set(stat.feature, Date.now() + 5 * 60 * 1000); // 5分钟过期
      });
      
      console.log('缓存初始化完成');
    } catch (error) {
      console.error('初始化缓存失败:', error);
    }
  }

  async executeQuery(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.transaction((tx) => {
        tx.executeSql(
          query,
          params,
          (_, result) => {
            resolve(result);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 批量操作管理
  queueForBatch(type, data) {
    this.batchQueue[type].push(data);
    
    // 检查是否达到阈值
    if (this.batchQueue[type].length >= this.batchThreshold) {
      this.processBatch(type);
    } else {
      // 设置定时器，防止数据长时间留在队列中
      if (!this.batchTimer) {
        this.batchTimer = setTimeout(() => {
          this.processAllBatches();
        }, 1000);
      }
    }
  }

  async processBatch(type) {
    if (this.batchQueue[type].length === 0) return;
    
    try {
      switch (type) {
        case 'chatMessages':
          await this.batchInsertChatMessages();
          break;
        case 'commands':
          await this.batchInsertCommands();
          break;
        case 'conversations':
          await this.batchInsertConversations();
          break;
      }
    } catch (error) {
      console.error(`处理批量${type}失败:`, error);
    }
  }

  async processAllBatches() {
    clearTimeout(this.batchTimer);
    this.batchTimer = null;
    
    await this.processBatch('chatMessages');
    await this.processBatch('commands');
    await this.processBatch('conversations');
  }

  async batchInsertChatMessages() {
    if (this.batchQueue.chatMessages.length === 0) return;
    
    const messages = [...this.batchQueue.chatMessages];
    this.batchQueue.chatMessages = [];
    
    try {
      const placeholders = messages.map(() => '(?, ?, ?, ?)').join(',');
      const values = messages.flatMap(msg => [msg.id, msg.text, msg.sender, msg.timestamp]);
      
      await this.executeQuery(
        `INSERT OR REPLACE INTO chat_history (id, text, sender, timestamp) VALUES ${placeholders}`,
        values
      );
      
      // 更新缓存
      this.cache.chatHistory = [...this.cache.chatHistory, ...messages].slice(-50);
    } catch (error) {
      console.error('批量插入聊天消息失败:', error);
      // 失败后重新加入队列
      this.batchQueue.chatMessages = [...this.batchQueue.chatMessages, ...messages];
    }
  }

  async batchInsertCommands() {
    if (this.batchQueue.commands.length === 0) return;
    
    const commands = [...this.batchQueue.commands];
    this.batchQueue.commands = [];
    
    try {
      const placeholders = commands.map(() => '(?, ?, ?, ?)').join(',');
      const values = commands.flatMap(cmd => [cmd.command, cmd.timestamp, cmd.success ? 1 : 0, cmd.errorMessage]);
      
      await this.executeQuery(
        `INSERT INTO command_history (command, timestamp, success, error_message) VALUES ${placeholders}`,
        values
      );
      
      // 更新缓存
      this.cache.commandHistory = [...commands, ...this.cache.commandHistory].slice(0, 20);
    } catch (error) {
      console.error('批量插入命令失败:', error);
      // 失败后重新加入队列
      this.batchQueue.commands = [...this.batchQueue.commands, ...commands];
    }
  }

  async batchInsertConversations() {
    if (this.batchQueue.conversations.length === 0) return;
    
    const conversations = [...this.batchQueue.conversations];
    this.batchQueue.conversations = [];
    
    try {
      const placeholders = conversations.map(() => '(?, ?, ?, ?)').join(',');
      const values = conversations.flatMap(conv => [conv.message, conv.response, conv.timestamp, conv.isInitiatedByUser ? 1 : 0]);
      
      await this.executeQuery(
        `INSERT INTO conversation_history (message, response, timestamp, is_initiated_by_user) VALUES ${placeholders}`,
        values
      );
    } catch (error) {
      console.error('批量插入对话失败:', error);
      // 失败后重新加入队列
      this.batchQueue.conversations = [...this.batchQueue.conversations, ...conversations];
    }
  }

  // 缓存管理
  isCacheValid(key) {
    const expiry = this.cache.cacheExpiry.get(key);
    return expiry && expiry > Date.now();
  }

  setCache(key, data, expiryMinutes = 5) {
    this.cache[key] = data;
    this.cache.cacheExpiry.set(key, Date.now() + expiryMinutes * 60 * 1000);
  }

  clearCache(key) {
    if (key) {
      delete this.cache[key];
      this.cache.cacheExpiry.delete(key);
    } else {
      // 清空所有缓存
      this.cache = {
        conversationHistory: [],
        commandHistory: [],
        chatHistory: [],
        usageStats: new Map(),
        cacheExpiry: new Map(),
      };
    }
  }

  // 对话历史相关方法
  async saveConversation(message, response, isInitiatedByUser = true) {
    try {
      const timestamp = new Date().toISOString();
      
      // 添加到批量处理队列
      this.queueForBatch('conversations', {
        message,
        response,
        timestamp,
        isInitiatedByUser
      });
      
      return true;
    } catch (error) {
      console.error('保存对话历史失败:', error);
      return null;
    }
  }

  async getConversationHistory(limit = 50, offset = 0) {
    try {
      // 检查缓存
      if (this.cache.conversationHistory.length >= limit + offset && this.isCacheValid('conversationHistory')) {
        return this.cache.conversationHistory.slice(offset, offset + limit);
      }
      
      // 从数据库获取
      const result = await this.executeQuery(
        'SELECT * FROM conversation_history ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const history = [];
      for (let i = 0; i < result.rows.length; i++) {
        history.push(result.rows.item(i));
      }
      
      // 更新缓存
      if (offset === 0) {
        this.cache.conversationHistory = history;
        this.cache.cacheExpiry.set('conversationHistory', Date.now() + 2 * 60 * 1000); // 2分钟过期
      }
      
      return history;
    } catch (error) {
      console.error('获取对话历史失败:', error);
      return [];
    }
  }

  async getConversationHistoryFromDb(limit = 50, offset = 0) {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM conversation_history ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const history = [];
      for (let i = 0; i < result.rows.length; i++) {
        history.push(result.rows.item(i));
      }
      
      return history;
    } catch (error) {
      console.error('从数据库获取对话历史失败:', error);
      return [];
    }
  }

  async clearConversationHistory() {
    try {
      await this.executeQuery('DELETE FROM conversation_history');
      // 清空缓存
      this.cache.conversationHistory = [];
      return true;
    } catch (error) {
      console.error('清除对话历史失败:', error);
      return false;
    }
  }

  // 命令历史相关方法
  async saveCommand(command, success = true, errorMessage = null) {
    try {
      const timestamp = new Date().toISOString();
      
      // 添加到批量处理队列
      this.queueForBatch('commands', {
        command,
        timestamp,
        success,
        errorMessage
      });
      
      return true;
    } catch (error) {
      console.error('保存命令历史失败:', error);
      return null;
    }
  }

  async getCommandHistory(limit = 50, offset = 0) {
    try {
      // 检查缓存
      if (this.cache.commandHistory.length >= limit + offset) {
        return this.cache.commandHistory.slice(offset, offset + limit);
      }
      
      // 从数据库获取
      const result = await this.executeQuery(
        'SELECT * FROM command_history ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const history = [];
      for (let i = 0; i < result.rows.length; i++) {
        history.push(result.rows.item(i));
      }
      
      // 更新缓存
      if (offset === 0) {
        this.cache.commandHistory = history;
      }
      
      return history;
    } catch (error) {
      console.error('获取命令历史失败:', error);
      return [];
    }
  }

  async getCommandHistoryFromDb(limit = 50, offset = 0) {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM command_history ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const history = [];
      for (let i = 0; i < result.rows.length; i++) {
        history.push(result.rows.item(i));
      }
      
      return history;
    } catch (error) {
      console.error('从数据库获取命令历史失败:', error);
      return [];
    }
  }

  async clearCommandHistory() {
    try {
      await this.executeQuery('DELETE FROM command_history');
      // 清空缓存
      this.cache.commandHistory = [];
      return true;
    } catch (error) {
      console.error('清除命令历史失败:', error);
      return false;
    }
  }

  // 权限日志相关方法
  async logPermissionUsage(log) {
    try {
      const result = await this.executeQuery(
        'INSERT INTO permission_logs (permission, action, target, timestamp, allowed) VALUES (?, ?, ?, ?, ?)',
        [log.permission, log.action, log.target, log.timestamp, log.allowed ? 1 : 0]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('记录权限使用失败:', error);
      return null;
    }
  }

  async getPermissionLogs(limit = 100, offset = 0) {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM permission_logs ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const logs = [];
      for (let i = 0; i < result.rows.length; i++) {
        logs.push(result.rows.item(i));
      }
      
      return logs;
    } catch (error) {
      console.error('获取权限日志失败:', error);
      return [];
    }
  }

  // 使用统计相关方法
  async updateUsageStats(feature) {
    try {
      const timestamp = new Date().toISOString();
      
      // 更新内存缓存
      const currentStat = this.cache.usageStats.get(feature);
      if (currentStat) {
        currentStat.usage_count += 1;
        currentStat.last_used = timestamp;
      } else {
        this.cache.usageStats.set(feature, {
          feature,
          usage_count: 1,
          last_used: timestamp
        });
      }
      
      // 设置缓存过期时间
      this.cache.cacheExpiry.set(feature, Date.now() + 5 * 60 * 1000);
      
      // 异步更新数据库
      setTimeout(async () => {
        try {
          // 检查是否已存在该功能的统计
          const result = await this.executeQuery(
            'SELECT * FROM usage_stats WHERE feature = ?',
            [feature]
          );
          
          if (result.rows.length > 0) {
            // 更新现有统计
            await this.executeQuery(
              'UPDATE usage_stats SET usage_count = usage_count + 1, last_used = ? WHERE feature = ?',
              [timestamp, feature]
            );
          } else {
            // 创建新统计
            await this.executeQuery(
              'INSERT INTO usage_stats (feature, usage_count, last_used) VALUES (?, ?, ?)',
              [feature, 1, timestamp]
            );
          }
        } catch (error) {
          console.error('更新数据库使用统计失败:', error);
        }
      }, 0);
      
      return true;
    } catch (error) {
      console.error('更新使用统计失败:', error);
      return false;
    }
  }

  async getUsageStats() {
    try {
      // 检查缓存
      if (this.cache.usageStats.size > 0 && this.isCacheValid('usageStats')) {
        return Array.from(this.cache.usageStats.values()).sort((a, b) => b.usage_count - a.usage_count);
      }
      
      // 从数据库获取
      const result = await this.executeQuery(
        'SELECT * FROM usage_stats ORDER BY usage_count DESC'
      );
      
      const stats = [];
      for (let i = 0; i < result.rows.length; i++) {
        stats.push(result.rows.item(i));
        // 更新缓存
        this.cache.usageStats.set(result.rows.item(i).feature, result.rows.item(i));
      }
      
      // 设置缓存过期时间
      this.cache.cacheExpiry.set('usageStats', Date.now() + 5 * 60 * 1000);
      
      return stats;
    } catch (error) {
      console.error('获取使用统计失败:', error);
      return [];
    }
  }

  async getUsageStatsFromDb() {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM usage_stats ORDER BY usage_count DESC'
      );
      
      const stats = [];
      for (let i = 0; i < result.rows.length; i++) {
        stats.push(result.rows.item(i));
      }
      
      return stats;
    } catch (error) {
      console.error('从数据库获取使用统计失败:', error);
      return [];
    }
  }

  // 系统日志相关方法
  async saveSystemLog(log) {
    try {
      const result = await this.executeQuery(
        'INSERT INTO system_logs (level, message, source, timestamp) VALUES (?, ?, ?, ?)',
        [log.level, log.message, log.source, log.timestamp]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('保存系统日志失败:', error);
      return null;
    }
  }

  async getSystemLogs(level = null, limit = 100, offset = 0) {
    try {
      let query = 'SELECT * FROM system_logs';
      const params = [];
      
      if (level) {
        query += ' WHERE level = ?';
        params.push(level);
      }
      
      query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);
      
      const result = await this.executeQuery(query, params);
      
      const logs = [];
      for (let i = 0; i < result.rows.length; i++) {
        logs.push(result.rows.item(i));
      }
      
      return logs;
    } catch (error) {
      console.error('获取系统日志失败:', error);
      return [];
    }
  }

  async clearSystemLogs() {
    try {
      await this.executeQuery('DELETE FROM system_logs');
      return true;
    } catch (error) {
      console.error('清除系统日志失败:', error);
      return false;
    }
  }

  // 聊天历史相关方法
  async getChatHistory(limit = 20) {
    try {
      // 检查缓存
      if (this.cache.chatHistory.length >= limit) {
        return this.cache.chatHistory.slice(-limit);
      }
      
      // 从数据库获取
      const result = await this.executeQuery(
        'SELECT * FROM chat_history ORDER BY timestamp ASC LIMIT ?',
        [limit]
      );
      
      const messages = [];
      for (let i = 0; i < result.rows.length; i++) {
        messages.push(result.rows.item(i));
      }
      
      // 更新缓存
      this.cache.chatHistory = messages;
      
      return messages;
    } catch (error) {
      console.error('获取聊天历史失败:', error);
      return [];
    }
  }

  async getChatHistoryFromDb(limit = 20) {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM chat_history ORDER BY timestamp ASC LIMIT ?',
        [limit]
      );
      
      const messages = [];
      for (let i = 0; i < result.rows.length; i++) {
        messages.push(result.rows.item(i));
      }
      
      return messages;
    } catch (error) {
      console.error('从数据库获取聊天历史失败:', error);
      return [];
    }
  }

  async saveChatMessage(message) {
    try {
      // 添加到批量处理队列
      this.queueForBatch('chatMessages', message);
      
      return true;
    } catch (error) {
      console.error('保存聊天消息失败:', error);
      return null;
    }
  }

  async clearChatHistory() {
    try {
      await this.executeQuery('DELETE FROM chat_history');
      // 清空缓存
      this.cache.chatHistory = [];
      return true;
    } catch (error) {
      console.error('清除聊天历史失败:', error);
      return false;
    }
  }

  // 游戏操作相关方法
  async mergeHistory(history) {
    try {
      if (!history || !Array.isArray(history)) {
        return false;
      }
      
      // 合并对话历史
      for (const item of history) {
        if (item.message && item.response) {
          await this.saveConversation(item.message, item.response, item.is_initiated_by_user === 1);
        }
      }
      
      return true;
    } catch (error) {
      console.error('合并历史记录失败:', error);
      return false;
    }
  }

  // 收藏相关方法
  async saveFavorite(favorite) {
    try {
      const result = await this.executeQuery(
        'INSERT INTO favorites (content, type, timestamp) VALUES (?, ?, ?)',
        [favorite.content, favorite.type, favorite.timestamp]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('保存收藏失败:', error);
      return null;
    }
  }

  async getFavorites(limit = 50, offset = 0) {
    try {
      const result = await this.executeQuery(
        'SELECT * FROM favorites ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limit, offset]
      );
      
      const favorites = [];
      for (let i = 0; i < result.rows.length; i++) {
        favorites.push(result.rows.item(i));
      }
      
      return favorites;
    } catch (error) {
      console.error('获取收藏失败:', error);
      return [];
    }
  }

  async deleteFavorite(id) {
    try {
      await this.executeQuery(
        'DELETE FROM favorites WHERE id = ?',
        [id]
      );
      
      return true;
    } catch (error) {
      console.error('删除收藏失败:', error);
      return false;
    }
  }

  async clearFavorites() {
    try {
      await this.executeQuery('DELETE FROM favorites');
      return true;
    } catch (error) {
      console.error('清除收藏失败:', error);
      return false;
    }
  }

  // 导出数据库数据
  async exportData() {
    try {
      console.log('开始导出数据库数据...');
      
      const tables = [
        'conversation_history',
        'command_history',
        'permission_logs',
        'usage_stats',
        'system_logs',
        'chat_history',
        'favorites'
      ];
      
      const exportData = {};
      
      for (const table of tables) {
        const result = await this.executeQuery(`SELECT * FROM ${table}`);
        const tableData = [];
        
        for (let i = 0; i < result.rows.length; i++) {
          tableData.push(result.rows.item(i));
        }
        
        exportData[table] = tableData;
      }
      
      console.log('数据库数据导出完成');
      return exportData;
    } catch (error) {
      console.error('导出数据库数据失败:', error);
      return {};
    }
  }

  // 导入数据库数据
  async importData(importData) {
    try {
      console.log('开始导入数据库数据...');
      
      const tables = [
        'conversation_history',
        'command_history',
        'permission_logs',
        'usage_stats',
        'system_logs',
        'chat_history',
        'favorites'
      ];
      
      for (const table of tables) {
        if (importData[table] && Array.isArray(importData[table])) {
          // 清空表
          await this.executeQuery(`DELETE FROM ${table}`);
          
          // 批量插入数据
          const tableData = importData[table];
          if (tableData.length > 0) {
            const columns = Object.keys(tableData[0]);
            const placeholders = tableData.map(() => 
              '(' + columns.map(() => '?').join(',') + ')'
            ).join(',');
            
            const values = tableData.flatMap(row => 
              columns.map(col => row[col])
            );
            
            const query = `INSERT INTO ${table} (${columns.join(',')}) VALUES ${placeholders}`;
            await this.executeQuery(query, values);
          }
        }
      }
      
      // 重新初始化缓存
      await this.initializeCache();
      
      console.log('数据库数据导入完成');
      return true;
    } catch (error) {
      console.error('导入数据库数据失败:', error);
      return false;
    }
  }

  // 获取答案（用于超拟人助手）
  async getAnswer(question) {
    try {
      // 从对话历史中查找答案
      const result = await this.executeQuery(
        'SELECT response FROM conversation_history WHERE message LIKE ? ORDER BY timestamp DESC LIMIT 1',
        [`%${question.substring(0, 50)}%`]
      );
      
      if (result.rows.length > 0) {
        return result.rows.item(0).response;
      }
      
      // 从聊天历史中查找相关内容
      const chatResult = await this.executeQuery(
        'SELECT text FROM chat_history WHERE text LIKE ? AND sender = "assistant" ORDER BY timestamp DESC LIMIT 1',
        [`%${question.substring(0, 30)}%`]
      );
      
      if (chatResult.rows.length > 0) {
        return chatResult.rows.item(0).text;
      }
      
      return null;
    } catch (error) {
      console.error('获取答案失败:', error);
      return null;
    }
  }

  // 清理资源
  async cleanup() {
    try {
      // 关闭数据库连接
      if (this.db && this.db.close) {
        this.db.close();
      }
      
      console.log('数据库服务资源已清理');
    } catch (error) {
      console.error('清理数据库服务资源失败:', error);
    }
  }
}
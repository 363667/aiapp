import * as Vision from 'expo-vision';
import * as FileSystem from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
import * as Network from 'expo-network';

class ImageRecognitionService {
  constructor() {
    this.db = SQLite.openDatabase('image_recognition.db');
    this.initDatabase();
  }

  // 初始化数据库
  initDatabase() {
    this.db.transaction(tx => {
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS recognition_results (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT,
          content TEXT,
          confidence REAL,
          timestamp INTEGER,
          image_uri TEXT
        );
        
        CREATE TABLE IF NOT EXISTS answers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          question TEXT,
          answer TEXT,
          timestamp INTEGER,
          context TEXT
        );`
      );
    });
  }

  // 识别图像
  async recognizeImage(imageUri) {
    try {
      // 检查网络连接
      const networkState = await Network.getNetworkStateAsync();
      const isConnected = networkState.isConnected;

      const results = [];

      // 1. 文字识别
      const textResults = await this.recognizeText(imageUri);
      if (textResults.length > 0) {
        results.push(...textResults);
      }

      // 2. 物品识别（如果有网络连接）
      if (isConnected) {
        const objectResults = await this.recognizeObjects(imageUri);
        if (objectResults.length > 0) {
          results.push(...objectResults);
        }
      }

      // 3. 保存识别结果到本地
      await this.saveRecognitionResults(results, imageUri);

      return results;
    } catch (error) {
      console.error('图像识别错误:', error);
      throw error;
    }
  }

  // 文字识别
  async recognizeText(imageUri) {
    try {
      const visionResults = await Vision.recognizeTextAsync(imageUri, {
        language: Vision.TextRecognitionLanguage.Chinese,
        orientation: Vision.Orientation.Auto,
      });

      const textResults = visionResults.textBlocks
        .map(block => block.text)
        .filter(text => text.trim().length > 0)
        .map(text => ({
          type: 'text',
          text: text,
          confidence: 0.9,
        }));

      return textResults;
    } catch (error) {
      console.error('文字识别错误:', error);
      return [];
    }
  }

  // 物品识别
  async recognizeObjects(imageUri) {
    try {
      // 注意：expo-vision 目前可能不直接支持物品识别
      // 这里使用一个模拟实现，实际项目中可能需要使用其他服务
      // 例如 Google Cloud Vision API 或其他第三方服务
      
      // 模拟物品识别结果
      const mockObjects = [
        { label: '手机', confidence: 0.85 },
        { label: '书籍', confidence: 0.75 },
        { label: '杯子', confidence: 0.65 },
      ];

      return mockObjects.map(obj => ({
        type: 'object',
        label: obj.label,
        confidence: obj.confidence,
      }));
    } catch (error) {
      console.error('物品识别错误:', error);
      return [];
    }
  }

  // 翻译文本
  async translateText(text) {
    try {
      // 检查网络连接
      const networkState = await Network.getNetworkStateAsync();
      const isConnected = networkState.isConnected;

      if (isConnected) {
        // 这里使用一个模拟实现，实际项目中可能需要使用其他服务
        // 例如 Google Translate API 或其他第三方服务
        
        // 模拟翻译结果
        const mockTranslation = `翻译: ${text}`;
        return mockTranslation;
      } else {
        // 离线模式：尝试使用本地翻译
        return await this.getOfflineTranslation(text);
      }
    } catch (error) {
      console.error('翻译错误:', error);
      return '翻译失败';
    }
  }

  // 离线翻译（模拟实现）
  async getOfflineTranslation(text) {
    // 实际项目中可以使用本地翻译库或预加载的翻译数据
    return `[离线] 翻译: ${text}`;
  }

  // 回答问题
  async answerQuestion(context) {
    try {
      // 检查网络连接
      const networkState = await Network.getNetworkStateAsync();
      const isConnected = networkState.isConnected;

      if (isConnected) {
        // 这里使用一个模拟实现，实际项目中可能需要使用其他服务
        // 例如 OpenAI API 或其他第三方服务
        
        // 模拟回答结果
        const mockAnswer = `根据识别内容，我可以为您提供以下信息：${context}`;
        
        // 保存回答到本地
        await this.saveAnswer(context, mockAnswer);
        
        return mockAnswer;
      } else {
        // 离线模式：尝试使用本地数据回答
        return await this.getOfflineAnswer(context);
      }
    } catch (error) {
      console.error('回答问题错误:', error);
      return '回答失败';
    }
  }

  // 离线回答（从本地存储获取）
  async getOfflineAnswer(context) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'SELECT answer FROM answers WHERE context LIKE ? ORDER BY timestamp DESC LIMIT 1',
          [`%${context.substring(0, 50)}%`],
          (_, { rows }) => {
            if (rows.length > 0) {
              resolve(rows.item(0).answer);
            } else {
              resolve('离线模式下无法回答此问题');
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 保存识别结果
  async saveRecognitionResults(results, imageUri = null) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        const timestamp = Date.now();
        
        results.forEach(result => {
          if (result.type === 'text') {
            tx.executeSql(
              'INSERT INTO recognition_results (type, content, confidence, timestamp, image_uri) VALUES (?, ?, ?, ?, ?)',
              ['text', result.text, result.confidence, timestamp, imageUri]
            );
          } else if (result.type === 'object') {
            tx.executeSql(
              'INSERT INTO recognition_results (type, content, confidence, timestamp, image_uri) VALUES (?, ?, ?, ?, ?)',
              ['object', result.label, result.confidence, timestamp, imageUri]
            );
          }
        });
      },
      error => {
        reject(error);
      },
      () => {
        resolve();
      });
    });
  }

  // 保存回答
  async saveAnswer(question, answer) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'INSERT INTO answers (question, answer, timestamp, context) VALUES (?, ?, ?, ?)',
          [question, answer, Date.now(), question],
          (_, { rowsAffected }) => {
            if (rowsAffected > 0) {
              resolve();
            } else {
              reject(new Error('保存失败'));
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 获取历史识别结果
  async getHistoryResults(limit = 50) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recognition_results ORDER BY timestamp DESC LIMIT ?',
          [limit],
          (_, { rows }) => {
            const results = [];
            for (let i = 0; i < rows.length; i++) {
              results.push(rows.item(i));
            }
            resolve(results);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 获取历史回答
  async getHistoryAnswers(limit = 50) {
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM answers ORDER BY timestamp DESC LIMIT ?',
          [limit],
          (_, { rows }) => {
            const answers = [];
            for (let i = 0; i < rows.length; i++) {
              answers.push(rows.item(i));
            }
            resolve(answers);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // 清理旧数据
  async cleanupOldData(days = 30) {
    const cutoffTimestamp = Date.now() - (days * 24 * 60 * 60 * 1000);
    
    return new Promise((resolve, reject) => {
      this.db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM recognition_results WHERE timestamp < ?',
          [cutoffTimestamp]
        );
        tx.executeSql(
          'DELETE FROM answers WHERE timestamp < ?',
          [cutoffTimestamp]
        );
      },
      error => {
        reject(error);
      },
      () => {
        resolve();
      });
    });
  }
}

// 导出单例
export default new ImageRecognitionService();
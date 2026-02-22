import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../store';
import { addLog } from '../store/slices/devSlice';

const MODELS_STORAGE_KEY = '@ModelService:models';
const SELECTED_MODEL_KEY = '@ModelService:selectedModel';
const MODELS_DIRECTORY = `${FileSystem.documentDirectory}models/`;

export class ModelService {
  constructor() {
    this.models = [];
    this.selectedModel = null;
  }

  async initialize() {
    try {
      console.log('初始化模型服务...');
      
      // 创建模型目录
      await this.createModelsDirectory();
      
      // 加载模型列表
      await this.loadModels();
      
      // 加载选中的模型
      await this.loadSelectedModel();
      
      this.isInitialized = true;
      console.log('模型服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '模型服务初始化完成',
        source: 'ModelService',
      }));
      
      return true;
    } catch (error) {
      console.error('模型服务初始化失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `模型服务初始化失败: ${error.message}`,
        source: 'ModelService',
      }));
      
      return false;
    }
  }

  // 创建模型目录
  async createModelsDirectory() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(MODELS_DIRECTORY);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(MODELS_DIRECTORY, { intermediates: true });
        console.log('模型目录创建成功:', MODELS_DIRECTORY);
      }
    } catch (error) {
      console.error('创建模型目录失败:', error);
      throw error;
    }
  }

  // 加载模型列表
  async loadModels() {
    try {
      const modelsData = await AsyncStorage.getItem(MODELS_STORAGE_KEY);
      if (modelsData) {
        this.models = JSON.parse(modelsData);
        // 验证模型文件是否存在
        await this.validateModels();
      }
      console.log('模型列表加载完成，共', this.models.length, '个模型');
    } catch (error) {
      console.error('加载模型列表失败:', error);
      this.models = [];
    }
  }

  // 保存模型列表
  async saveModels() {
    try {
      await AsyncStorage.setItem(MODELS_STORAGE_KEY, JSON.stringify(this.models));
      console.log('模型列表保存完成');
    } catch (error) {
      console.error('保存模型列表失败:', error);
    }
  }

  // 加载选中的模型
  async loadSelectedModel() {
    try {
      const selectedModelData = await AsyncStorage.getItem(SELECTED_MODEL_KEY);
      if (selectedModelData) {
        this.selectedModel = JSON.parse(selectedModelData);
        // 验证选中的模型是否存在
        const modelExists = this.models.some(model => model.id === this.selectedModel.id);
        if (!modelExists) {
          this.selectedModel = null;
          await this.saveSelectedModel();
        }
      }
      console.log('选中的模型加载完成:', this.selectedModel?.name || '无');
    } catch (error) {
      console.error('加载选中的模型失败:', error);
      this.selectedModel = null;
    }
  }

  // 保存选中的模型
  async saveSelectedModel() {
    try {
      await AsyncStorage.setItem(SELECTED_MODEL_KEY, JSON.stringify(this.selectedModel));
      console.log('选中的模型保存完成:', this.selectedModel?.name || '无');
    } catch (error) {
      console.error('保存选中的模型失败:', error);
    }
  }

  // 验证模型文件是否存在
  async validateModels() {
    try {
      const validModels = [];
      
      for (const model of this.models) {
        if (model.localPath) {
          const fileInfo = await FileSystem.getInfoAsync(model.localPath);
          if (fileInfo.exists) {
            validModels.push(model);
          } else {
            console.warn('模型文件不存在:', model.localPath);
            // 记录日志
            store.dispatch(addLog({
              level: 'warn',
              message: `模型文件不存在: ${model.name}`,
              source: 'ModelService',
            }));
          }
        } else {
          validModels.push(model);
        }
      }
      
      this.models = validModels;
      await this.saveModels();
      console.log('模型验证完成，有效模型数量:', this.models.length);
    } catch (error) {
      console.error('验证模型失败:', error);
    }
  }

  // 从网络下载模型
  async downloadModel(modelInfo) {
    try {
      console.log('开始下载模型:', modelInfo.name);
      
      // 检查模型是否已存在
      const existingModel = this.models.find(model => model.id === modelInfo.id || model.url === modelInfo.url);
      if (existingModel && existingModel.localPath) {
        const fileInfo = await FileSystem.getInfoAsync(existingModel.localPath);
        if (fileInfo.exists) {
          console.log('模型已存在:', modelInfo.name);
          return existingModel;
        }
      }
      
      // 生成模型文件名
      const fileExtension = modelInfo.url.split('.').pop();
      const fileName = `${modelInfo.id || Date.now()}.${fileExtension}`;
      const localPath = `${MODELS_DIRECTORY}${fileName}`;
      
      // 开始下载
      const downloadResult = await FileSystem.downloadAsync(
        modelInfo.url,
        localPath,
        {
          progress: (downloadProgress) => {
            const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
            console.log(`下载进度: ${(progress * 100).toFixed(1)}%`);
            // 这里可以添加下载进度回调
          },
        }
      );
      
      console.log('模型下载完成:', modelInfo.name);
      
      // 创建模型对象
      const model = {
        id: modelInfo.id || Date.now().toString(),
        name: modelInfo.name,
        description: modelInfo.description,
        url: modelInfo.url,
        localPath: downloadResult.uri,
        size: downloadResult.totalBytesWritten,
        downloadedAt: new Date().toISOString(),
        type: modelInfo.type || 'general',
      };
      
      // 更新模型列表
      if (existingModel) {
        // 替换现有模型
        this.models = this.models.map(m => m.id === model.id || m.url === model.url ? model : m);
      } else {
        // 添加新模型
        this.models.push(model);
      }
      
      // 保存模型列表
      await this.saveModels();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `模型下载完成: ${model.name}`,
        source: 'ModelService',
      }));
      
      return model;
    } catch (error) {
      console.error('下载模型失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `下载模型失败: ${modelInfo.name} - ${error.message}`,
        source: 'ModelService',
      }));
      
      throw error;
    }
  }

  // 从本地导入模型
  async importModel() {
    try {
      console.log('开始导入模型...');
      
      // 打开文件选择器
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        console.log('导入模型取消');
        return null;
      }
      
      const file = result.assets[0];
      console.log('选择的文件:', file.name, file.uri);
      
      // 生成模型文件名
      const fileName = `${Date.now()}_${file.name}`;
      const localPath = `${MODELS_DIRECTORY}${fileName}`;
      
      // 复制文件到模型目录
      await FileSystem.copyAsync({
        from: file.uri,
        to: localPath,
      });
      
      console.log('模型导入完成:', file.name);
      
      // 获取文件大小
      const fileInfo = await FileSystem.getInfoAsync(localPath);
      
      // 创建模型对象
      const model = {
        id: Date.now().toString(),
        name: file.name,
        description: '本地导入的模型',
        localPath: localPath,
        size: fileInfo.size,
        importedAt: new Date().toISOString(),
        type: 'local',
      };
      
      // 添加到模型列表
      this.models.push(model);
      
      // 保存模型列表
      await this.saveModels();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `模型导入完成: ${model.name}`,
        source: 'ModelService',
      }));
      
      return model;
    } catch (error) {
      console.error('导入模型失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `导入模型失败: ${error.message}`,
        source: 'ModelService',
      }));
      
      throw error;
    }
  }

  // 删除模型
  async deleteModel(modelId) {
    try {
      console.log('开始删除模型:', modelId);
      
      // 查找模型
      const model = this.models.find(m => m.id === modelId);
      if (!model) {
        console.warn('模型不存在:', modelId);
        return false;
      }
      
      // 删除本地文件
      if (model.localPath) {
        try {
          const fileInfo = await FileSystem.getInfoAsync(model.localPath);
          if (fileInfo.exists) {
            await FileSystem.deleteAsync(model.localPath);
            console.log('模型文件删除完成:', model.localPath);
          }
        } catch (error) {
          console.error('删除模型文件失败:', error);
        }
      }
      
      // 从模型列表中删除
      this.models = this.models.filter(m => m.id !== modelId);
      
      // 如果删除的是选中的模型，清除选中状态
      if (this.selectedModel && this.selectedModel.id === modelId) {
        this.selectedModel = null;
        await this.saveSelectedModel();
      }
      
      // 保存模型列表
      await this.saveModels();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `模型删除完成: ${model.name}`,
        source: 'ModelService',
      }));
      
      return true;
    } catch (error) {
      console.error('删除模型失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `删除模型失败: ${error.message}`,
        source: 'ModelService',
      }));
      
      return false;
    }
  }

  // 选择模型
  async selectModel(modelId) {
    try {
      console.log('开始选择模型:', modelId);
      
      // 查找模型
      const model = this.models.find(m => m.id === modelId);
      if (!model) {
        console.warn('模型不存在:', modelId);
        return false;
      }
      
      // 验证模型文件是否存在
      if (model.localPath) {
        const fileInfo = await FileSystem.getInfoAsync(model.localPath);
        if (!fileInfo.exists) {
          console.warn('模型文件不存在:', model.localPath);
          return false;
        }
      }
      
      // 设置选中的模型
      this.selectedModel = model;
      
      // 保存选中的模型
      await this.saveSelectedModel();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `模型选择完成: ${model.name}`,
        source: 'ModelService',
      }));
      
      return true;
    } catch (error) {
      console.error('选择模型失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `选择模型失败: ${error.message}`,
        source: 'ModelService',
      }));
      
      return false;
    }
  }

  // 获取模型列表
  getModels() {
    return this.models;
  }

  // 获取选中的模型
  getSelectedModel() {
    return this.selectedModel;
  }

  // 获取模型本地路径
  async getModelLocalPath(modelId) {
    try {
      const model = this.models.find(m => m.id === modelId);
      if (!model || !model.localPath) {
        return null;
      }
      
      // 验证模型文件是否存在
      const fileInfo = await FileSystem.getInfoAsync(model.localPath);
      if (!fileInfo.exists) {
        return null;
      }
      
      return model.localPath;
    } catch (error) {
      console.error('获取模型本地路径失败:', error);
      return null;
    }
  }

  // 清理模型目录
  async cleanupModelsDirectory() {
    try {
      console.log('开始清理模型目录...');
      
      const dirInfo = await FileSystem.getInfoAsync(MODELS_DIRECTORY);
      if (dirInfo.exists) {
        // 遍历模型目录中的文件
        const files = await FileSystem.readDirectoryAsync(MODELS_DIRECTORY);
        
        for (const file of files) {
          const filePath = `${MODELS_DIRECTORY}${file}`;
          
          // 检查文件是否在模型列表中
          const isModelFile = this.models.some(model => 
            model.localPath && model.localPath.includes(file)
          );
          
          if (!isModelFile) {
            // 删除不在模型列表中的文件
            await FileSystem.deleteAsync(filePath);
            console.log('删除未引用的模型文件:', file);
          }
        }
      }
      
      console.log('模型目录清理完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '模型目录清理完成',
        source: 'ModelService',
      }));
    } catch (error) {
      console.error('清理模型目录失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清理模型目录失败: ${error.message}`,
        source: 'ModelService',
      }));
    }
  }

  // 清理资源
  async cleanup() {
    try {
      console.log('模型服务资源已清理');
    } catch (error) {
      console.error('清理模型服务资源失败:', error);
    }
  }
}

// 导出单例
export const modelService = new ModelService();

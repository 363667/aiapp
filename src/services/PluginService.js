import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

class PluginService {
  constructor() {
    this.plugins = new Map();
    this.isInitialized = false;
    this.pluginDirectory = `${FileSystem.documentDirectory}plugins/`;
  }

  async initialize() {
    try {
      // 确保插件目录存在
      const dirInfo = await FileSystem.getInfoAsync(this.pluginDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.pluginDirectory, { intermediates: true });
      }

      // 加载已安装的插件
      await this.loadInstalledPlugins();

      this.isInitialized = true;
      console.log('插件服务初始化完成');
      return true;
    } catch (error) {
      console.error('插件服务初始化失败:', error);
      return false;
    }
  }

  // 加载已安装的插件
  async loadInstalledPlugins() {
    try {
      const pluginList = await AsyncStorage.getItem('installed_plugins');
      if (pluginList) {
        const plugins = JSON.parse(pluginList);
        for (const pluginInfo of plugins) {
          try {
            await this.loadPlugin(pluginInfo);
          } catch (error) {
            console.error(`加载插件 ${pluginInfo.name} 失败:`, error);
          }
        }
      }
    } catch (error) {
      console.error('加载已安装插件失败:', error);
    }
  }

  // 加载插件
  async loadPlugin(pluginInfo) {
    try {
      // 检查插件文件是否存在
      const pluginPath = `${this.pluginDirectory}${pluginInfo.id}/`;
      const pluginFile = `${pluginPath}index.js`;
      const fileInfo = await FileSystem.getInfoAsync(pluginFile);

      if (!fileInfo.exists) {
        throw new Error('插件文件不存在');
      }

      // 在实际应用中，这里需要使用动态加载机制
      // 由于React Native的限制，我们使用预定义的插件列表
      // 这里只是模拟插件加载过程
      const plugin = {
        id: pluginInfo.id,
        name: pluginInfo.name,
        version: pluginInfo.version,
        description: pluginInfo.description,
        author: pluginInfo.author,
        isEnabled: pluginInfo.isEnabled,
        services: pluginInfo.services || [],
        components: pluginInfo.components || {},
        initialize: pluginInfo.initialize || (() => Promise.resolve()),
        uninitialize: pluginInfo.uninitialize || (() => Promise.resolve()),
      };

      // 初始化插件
      if (plugin.isEnabled) {
        await plugin.initialize();
      }

      this.plugins.set(plugin.id, plugin);
      console.log(`插件 ${plugin.name} 加载成功`);
      return plugin;
    } catch (error) {
      console.error('加载插件失败:', error);
      throw error;
    }
  }

  // 注册插件
  async registerPlugin(pluginInfo) {
    try {
      // 检查插件是否已存在
      if (this.plugins.has(pluginInfo.id)) {
        throw new Error('插件已存在');
      }

      // 加载并注册插件
      const plugin = await this.loadPlugin(pluginInfo);

      // 保存插件信息
      await this.savePluginInfo(pluginInfo);

      return plugin;
    } catch (error) {
      console.error('注册插件失败:', error);
      throw error;
    }
  }

  // 注销插件
  async unregisterPlugin(pluginId) {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error('插件不存在');
      }

      // 反初始化插件
      if (plugin.isEnabled) {
        await plugin.uninitialize();
      }

      // 从插件列表中移除
      this.plugins.delete(pluginId);

      // 从存储中移除插件信息
      await this.removePluginInfo(pluginId);

      console.log(`插件 ${plugin.name} 注销成功`);
      return true;
    } catch (error) {
      console.error('注销插件失败:', error);
      throw error;
    }
  }

  // 启用插件
  async enablePlugin(pluginId) {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error('插件不存在');
      }

      if (plugin.isEnabled) {
        return true;
      }

      // 初始化插件
      await plugin.initialize();
      plugin.isEnabled = true;

      // 更新插件信息
      await this.updatePluginInfo(pluginId, { isEnabled: true });

      console.log(`插件 ${plugin.name} 启用成功`);
      return true;
    } catch (error) {
      console.error('启用插件失败:', error);
      throw error;
    }
  }

  // 禁用插件
  async disablePlugin(pluginId) {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error('插件不存在');
      }

      if (!plugin.isEnabled) {
        return true;
      }

      // 反初始化插件
      await plugin.uninitialize();
      plugin.isEnabled = false;

      // 更新插件信息
      await this.updatePluginInfo(pluginId, { isEnabled: false });

      console.log(`插件 ${plugin.name} 禁用成功`);
      return true;
    } catch (error) {
      console.error('禁用插件失败:', error);
      throw error;
    }
  }

  // 下载并安装插件
  async downloadAndInstallPlugin(pluginUrl, pluginInfo) {
    try {
      // 创建插件目录
      const pluginPath = `${this.pluginDirectory}${pluginInfo.id}/`;
      const dirInfo = await FileSystem.getInfoAsync(pluginPath);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(pluginPath, { intermediates: true });
      }

      // 下载插件文件
      const pluginFile = `${pluginPath}index.js`;
      const downloadResult = await FileSystem.downloadAsync(pluginUrl, pluginFile);

      if (downloadResult.status !== 200) {
        throw new Error('插件下载失败');
      }

      // 注册插件
      await this.registerPlugin(pluginInfo);

      console.log(`插件 ${pluginInfo.name} 下载并安装成功`);
      return true;
    } catch (error) {
      console.error('下载并安装插件失败:', error);
      throw error;
    }
  }

  // 卸载插件
  async uninstallPlugin(pluginId) {
    try {
      const plugin = this.plugins.get(pluginId);
      if (!plugin) {
        throw new Error('插件不存在');
      }

      // 注销插件
      await this.unregisterPlugin(pluginId);

      // 删除插件文件
      const pluginPath = `${this.pluginDirectory}${pluginId}/`;
      const dirInfo = await FileSystem.getInfoAsync(pluginPath);
      if (dirInfo.exists) {
        await FileSystem.deleteAsync(pluginPath, { idempotent: true });
      }

      console.log(`插件 ${plugin.name} 卸载成功`);
      return true;
    } catch (error) {
      console.error('卸载插件失败:', error);
      throw error;
    }
  }

  // 获取插件列表
  getPlugins() {
    return Array.from(this.plugins.values());
  }

  // 获取启用的插件
  getEnabledPlugins() {
    return Array.from(this.plugins.values()).filter(plugin => plugin.isEnabled);
  }

  // 获取插件
  getPlugin(pluginId) {
    return this.plugins.get(pluginId);
  }

  // 保存插件信息
  async savePluginInfo(pluginInfo) {
    try {
      const pluginList = await AsyncStorage.getItem('installed_plugins');
      const plugins = pluginList ? JSON.parse(pluginList) : [];
      plugins.push(pluginInfo);
      await AsyncStorage.setItem('installed_plugins', JSON.stringify(plugins));
    } catch (error) {
      console.error('保存插件信息失败:', error);
      throw error;
    }
  }

  // 更新插件信息
  async updatePluginInfo(pluginId, updates) {
    try {
      const pluginList = await AsyncStorage.getItem('installed_plugins');
      const plugins = pluginList ? JSON.parse(pluginList) : [];
      const pluginIndex = plugins.findIndex(p => p.id === pluginId);
      if (pluginIndex !== -1) {
        plugins[pluginIndex] = { ...plugins[pluginIndex], ...updates };
        await AsyncStorage.setItem('installed_plugins', JSON.stringify(plugins));
      }
    } catch (error) {
      console.error('更新插件信息失败:', error);
      throw error;
    }
  }

  // 移除插件信息
  async removePluginInfo(pluginId) {
    try {
      const pluginList = await AsyncStorage.getItem('installed_plugins');
      const plugins = pluginList ? JSON.parse(pluginList) : [];
      const filteredPlugins = plugins.filter(p => p.id !== pluginId);
      await AsyncStorage.setItem('installed_plugins', JSON.stringify(filteredPlugins));
    } catch (error) {
      console.error('移除插件信息失败:', error);
      throw error;
    }
  }

  // 获取插件服务
  getPluginService(pluginId, serviceName) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || !plugin.isEnabled) {
      return null;
    }
    return plugin.services && plugin.services[serviceName] ? plugin.services[serviceName] : null;
  }

  // 获取插件组件
  getPluginComponent(pluginId, componentName) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || !plugin.isEnabled) {
      return null;
    }
    return plugin.components && plugin.components[componentName] ? plugin.components[componentName] : null;
  }
}

// 导出插件服务实例
export const pluginService = new PluginService();

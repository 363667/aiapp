import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

const initialState = {
  isEnabled: false,
  isAuthenticated: false,
  plugins: [],
  activePlugins: [],
  codeModels: [],
  currentCodeModel: null,
  autoFixEnabled: false,
  testResults: null,
  performanceStats: {
    memoryUsage: 0,
    cpuUsage: 0,
    batteryLevel: 100,
    batteryTemperature: 30,
  },
  logLevel: 'info', // 'debug', 'info', 'warn', 'error'
  logs: [],
  logsLoading: false,
  logsError: null,
};

// 加载日志
const LOGS_STORAGE_KEY = '@AITwo:logs';

export const loadLogs = createAsyncThunk(
  'dev/loadLogs',
  async (_, { rejectWithValue }) => {
    try {
      const storedLogs = await AsyncStorage.getItem(LOGS_STORAGE_KEY);
      return storedLogs ? JSON.parse(storedLogs) : [];
    } catch (error) {
      console.error('加载日志失败:', error);
      return rejectWithValue('加载日志失败');
    }
  }
);

// 保存日志
export const saveLogs = createAsyncThunk(
  'dev/saveLogs',
  async (logs, { rejectWithValue }) => {
    try {
      await AsyncStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
      return true;
    } catch (error) {
      console.error('保存日志失败:', error);
      return rejectWithValue('保存日志失败');
    }
  }
);

export const devSlice = createSlice({
  name: 'dev',
  initialState,
  reducers: {
    setIsEnabled: (state, action) => {
      state.isEnabled = action.payload;
    },
    setIsAuthenticated: (state, action) => {
      state.isAuthenticated = action.payload;
    },
    setPlugins: (state, action) => {
      state.plugins = action.payload;
    },
    addPlugin: (state, action) => {
      state.plugins.push(action.payload);
    },
    updatePlugin: (state, action) => {
      const index = state.plugins.findIndex(plugin => plugin.id === action.payload.id);
      if (index !== -1) {
        state.plugins[index] = action.payload;
      }
    },
    removePlugin: (state, action) => {
      state.plugins = state.plugins.filter(plugin => plugin.id !== action.payload);
    },
    setActivePlugins: (state, action) => {
      state.activePlugins = action.payload;
    },
    activatePlugin: (state, action) => {
      if (!state.activePlugins.includes(action.payload)) {
        state.activePlugins.push(action.payload);
      }
    },
    deactivatePlugin: (state, action) => {
      state.activePlugins = state.activePlugins.filter(id => id !== action.payload);
    },
    setCodeModels: (state, action) => {
      state.codeModels = action.payload;
    },
    setCurrentCodeModel: (state, action) => {
      state.currentCodeModel = action.payload;
    },
    setAutoFixEnabled: (state, action) => {
      state.autoFixEnabled = action.payload;
    },
    setTestResults: (state, action) => {
      state.testResults = action.payload;
    },
    updatePerformanceStats: (state, action) => {
      state.performanceStats = { ...state.performanceStats, ...action.payload };
    },
    setLogLevel: (state, action) => {
      state.logLevel = action.payload;
    },
    addLog: (state, action) => {
      state.logs.unshift({
        ...action.payload,
        timestamp: new Date().toISOString(),
      });
      // 保持日志不超过1000条
      if (state.logs.length > 1000) {
        state.logs.pop();
      }
    },
    clearLogs: (state) => {
      state.logs = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // 处理加载日志
      .addCase(loadLogs.pending, (state) => {
        state.logsLoading = true;
        state.logsError = null;
      })
      .addCase(loadLogs.fulfilled, (state, action) => {
        state.logsLoading = false;
        state.logs = action.payload;
      })
      .addCase(loadLogs.rejected, (state, action) => {
        state.logsLoading = false;
        state.logsError = action.payload;
      })
      // 处理保存日志
      .addCase(saveLogs.pending, (state) => {
        // 保存日志时不需要更新UI状态
      })
      .addCase(saveLogs.fulfilled, (state) => {
        // 保存成功，不需要更新状态
      })
      .addCase(saveLogs.rejected, (state, action) => {
        console.error('保存日志失败:', action.payload);
        // 保存失败，记录错误但不影响UI
      });
  },
});

export const {
  setIsEnabled,
  setIsAuthenticated,
  setPlugins,
  addPlugin,
  updatePlugin,
  removePlugin,
  setActivePlugins,
  activatePlugin,
  deactivatePlugin,
  setCodeModels,
  setCurrentCodeModel,
  setAutoFixEnabled,
  setTestResults,
  updatePerformanceStats,
  setLogLevel,
  addLog,
  clearLogs,
} = devSlice.actions;



export default devSlice.reducer;
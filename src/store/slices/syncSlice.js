import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isServer: false,
  isClient: false,
  isSyncing: false,
  availableDevices: [],
  connectedDevices: [],
  syncStatus: 'idle', // 'idle', 'syncing', 'success', 'error'
  lastSyncTime: null,
  syncProgress: 0,
  syncSettings: true,
  syncModels: true,
  syncHistory: true,
  syncGames: true,
  serverAddress: '',
};

export const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    setIsServer: (state, action) => {
      state.isServer = action.payload;
    },
    setIsClient: (state, action) => {
      state.isClient = action.payload;
    },
    setIsSyncing: (state, action) => {
      state.isSyncing = action.payload;
    },
    setAvailableDevices: (state, action) => {
      state.availableDevices = action.payload;
    },
    addAvailableDevice: (state, action) => {
      const exists = state.availableDevices.find(device => device.id === action.payload.id);
      if (!exists) {
        state.availableDevices.push(action.payload);
      }
    },
    removeAvailableDevice: (state, action) => {
      state.availableDevices = state.availableDevices.filter(device => device.id !== action.payload);
    },
    setConnectedDevices: (state, action) => {
      state.connectedDevices = action.payload;
    },
    addConnectedDevice: (state, action) => {
      const exists = state.connectedDevices.find(device => device.id === action.payload.id);
      if (!exists) {
        state.connectedDevices.push(action.payload);
      }
    },
    removeConnectedDevice: (state, action) => {
      state.connectedDevices = state.connectedDevices.filter(device => device.id !== action.payload);
    },
    setSyncStatus: (state, action) => {
      state.syncStatus = action.payload;
    },
    setLastSyncTime: (state, action) => {
      state.lastSyncTime = action.payload;
    },
    setSyncProgress: (state, action) => {
      state.syncProgress = action.payload;
    },
    setSyncSettings: (state, action) => {
      state.syncSettings = action.payload;
    },
    setSyncModels: (state, action) => {
      state.syncModels = action.payload;
    },
    setSyncHistory: (state, action) => {
      state.syncHistory = action.payload;
    },
    setSyncGames: (state, action) => {
      state.syncGames = action.payload;
    },
    setServerAddress: (state, action) => {
      state.serverAddress = action.payload;
    },
    resetSyncState: (state) => {
      state.isSyncing = false;
      state.syncStatus = 'idle';
      state.syncProgress = 0;
    },
  },
});

export const {
  setIsServer,
  setIsClient,
  setIsSyncing,
  setAvailableDevices,
  addAvailableDevice,
  removeAvailableDevice,
  setConnectedDevices,
  addConnectedDevice,
  removeConnectedDevice,
  setSyncStatus,
  setLastSyncTime,
  setSyncProgress,
  setSyncSettings,
  setSyncModels,
  setSyncHistory,
  setSyncGames,
  setServerAddress,
  resetSyncState,
} = syncSlice.actions;

export default syncSlice.reducer;
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isLearning: false,
  isRunning: false,
  currentGame: null,
  savedGames: [],
  operationLog: [],
  operationModel: null,
  loopPlayback: false,
  speedMultiplier: 1.0,
  lastRunTime: 0,
  totalRunTime: 0,
};

export const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setIsLearning: (state, action) => {
      state.isLearning = action.payload;
    },
    setIsRunning: (state, action) => {
      state.isRunning = action.payload;
    },
    setCurrentGame: (state, action) => {
      state.currentGame = action.payload;
    },
    setSavedGames: (state, action) => {
      state.savedGames = action.payload;
    },
    addSavedGame: (state, action) => {
      state.savedGames.push(action.payload);
    },
    updateSavedGame: (state, action) => {
      const index = state.savedGames.findIndex(game => game.id === action.payload.id);
      if (index !== -1) {
        state.savedGames[index] = action.payload;
      }
    },
    removeSavedGame: (state, action) => {
      state.savedGames = state.savedGames.filter(game => game.id !== action.payload);
    },
    setOperationLog: (state, action) => {
      state.operationLog = action.payload;
    },
    addOperation: (state, action) => {
      state.operationLog.push(action.payload);
    },
    clearOperationLog: (state) => {
      state.operationLog = [];
    },
    setOperationModel: (state, action) => {
      state.operationModel = action.payload;
    },
    setLoopPlayback: (state, action) => {
      state.loopPlayback = action.payload;
    },
    setSpeedMultiplier: (state, action) => {
      state.speedMultiplier = Math.max(0.5, Math.min(3.0, action.payload));
    },
    updateRunTime: (state, action) => {
      state.lastRunTime = action.payload;
      state.totalRunTime += action.payload;
    },
    resetRunTime: (state) => {
      state.lastRunTime = 0;
      state.totalRunTime = 0;
    },
  },
});

export const {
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
  updateRunTime,
  resetRunTime,
} = gameSlice.actions;

export default gameSlice.reducer;